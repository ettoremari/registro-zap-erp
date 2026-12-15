import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Env, RegistroZapRecord } from "./env";

const app = new Hono<{ Bindings: Env }>();

app.use("/api/*", async (c, next) => {
  const allowed = (c.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",").map((value) => value.trim()).filter(Boolean);
  const middleware = cors({
    origin: (origin) => allowed.includes(origin) ? origin : "",
    allowMethods: ["GET", "PUT", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    credentials: true,
    maxAge: 86400,
  });
  return middleware(c, next);
});

function parseRecordText(text: string, key: string): RegistroZapRecord {
  const fields = new Map<string, string>();
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  let info = "";
  let inInfo = false;
  let photos: string[] = [];
  let inPhotos = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^Informações da vacinação:/i.test(trimmed)) {
      inInfo = true;
      inPhotos = false;
      const inline = trimmed.replace(/^Informações da vacinação:\s*/i, "");
      if (inline) info += inline;
      continue;
    }
    if (/^Fotos:/i.test(trimmed)) {
      inInfo = false;
      inPhotos = true;
      continue;
    }
    const match = trimmed.match(/^([^:]+):\s*(.*)$/);
    if (match && !inInfo && !inPhotos) {
      fields.set(match[1].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), match[2]);
      continue;
    }
    if (inInfo && trimmed && !/^Nenhuma informação informada\.?$/i.test(trimmed)) {
      info += (info ? "\n" : "") + trimmed;
    }
    if (inPhotos && trimmed && !/^Nenhuma foto anexada\.?$/i.test(trimmed)) photos.push(trimmed);
  }

  const get = (...names: string[]) => {
    for (const name of names) {
      const value = fields.get(name);
      if (value) return value;
    }
    return "";
  };
  const folder = key.split("/").slice(-2, -1)[0] ?? "";
  const date = get("data") || folder.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] || "";
  const quantityRaw = get("numero de vacinas realizadas");
  const stockRaw = get("estoque restante");

  return {
    id: key,
    sourceKey: key,
    folderName: folder,
    date,
    location: get("local") || folder.replace(/^\d{4}-\d{2}-\d{2}\s*-\s*/, ""),
    vaccinationLocation: get("local de vacinacao"),
    responsible: get("responsavel"),
    vaccinatorName: get("nome de quem fez a vacina", "vacinador"),
    vaccinesPerformed: /^\d+$/.test(quantityRaw) ? Number(quantityRaw) : null,
    remainingStock: /^\d+$/.test(stockRaw) ? Number(stockRaw) : null,
    vaccinationInfo: info,
    photos,
    source: "Registro Zap",
  };
}

app.get("/api/health", (c) =>
  c.json({ status: "ok", service: "registro-zap-erp-api", storage: "cloudflare-r2" }),
);

app.get("/api/records", async (c) => {
  if (!c.env.ACCESS_TEAM_DOMAIN || !c.env.ACCESS_AUD) {
    return c.json({ error: "A proteção Cloudflare Access ainda não foi configurada. Consulte docs/registro-zap-r2-integration.md." }, 503);
  }
  const assertion = c.req.header("Cf-Access-Jwt-Assertion");
  if (!assertion || !(await validateAccessJwt(assertion, c.env.ACCESS_TEAM_DOMAIN, c.env.ACCESS_AUD))) {
    return c.json({ error: "Acesso não autorizado. Entre pelo Cloudflare Access." }, 401);
  }

  const cursor = c.req.query("cursor");
  const sinceValue = c.req.query("since");
  const sinceDate = sinceValue ? new Date(sinceValue) : null;
  const validSince = sinceDate && Number.isFinite(sinceDate.getTime()) ? sinceDate : null;
  const listed = await c.env.FILES.list({
    prefix: c.env.REGISTRO_ZAP_PREFIX || "REGISTROS/",
    cursor,
    limit: 1000,
  });
  const txtObjects = listed.objects.filter((object) =>
    object.key.toLowerCase().endsWith("/registro.txt") &&
    (!validSince || object.uploaded > validSince),
  );
  const records: RegistroZapRecord[] = [];
  for (let i = 0; i < txtObjects.length; i += 25) {
    const batch = txtObjects.slice(i, i + 25);
    const parsed = await Promise.all(batch.map(async (object) => {
      const stored = await c.env.FILES.get(object.key);
      if (!stored) return null;
      try {
        return parseRecordText(await stored.text(), object.key);
      } catch {
        return null;
      }
    }));
    records.push(...parsed.filter((record): record is RegistroZapRecord => record !== null));
  }

  records.sort((a, b) => b.date.localeCompare(a.date) || a.folderName.localeCompare(b.folderName));
  return c.json({
    records,
    nextCursor: listed.truncated ? listed.cursor : null,
    hasMore: listed.truncated,
    source: "cloudflare-r2",
  }, 200, { "Cache-Control": "private, no-store" });
});


async function requireAccess(c: { req: { header(name: string): string | undefined }; env: Env }): Promise<boolean> {
  const assertion = c.req.header("Cf-Access-Jwt-Assertion");
  return Boolean(c.env.ACCESS_TEAM_DOMAIN && c.env.ACCESS_AUD && assertion &&
    await validateAccessJwt(assertion, c.env.ACCESS_TEAM_DOMAIN, c.env.ACCESS_AUD));
}

app.get("/api/photos", async (c) => {
  if (!(await requireAccess(c))) return c.json({ error: "Acesso não autorizado." }, 401);
  const key = c.req.query("key") || "";
  const prefix = c.env.REGISTRO_ZAP_PREFIX || "REGISTROS/";
  if (!key.startsWith(prefix) || !/\/[^/]+\.(jpg|jpeg|png|webp)$/i.test(key) || key.includes("..")) {
    return c.json({ error: "Foto inválida." }, 400);
  }
  const object = await c.env.FILES.get(key);
  if (!object) return c.json({ error: "Foto não encontrada." }, 404);
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("Content-Disposition", 'inline; filename="' + key.split("/").pop()!.replace(/["\\\\]/g, "") + '"');
  return new Response(object.body, { headers });
});

type StockItem = { id: string; location: string; responsible: string; balance: number; updatedAt: string; notes?: string };
const STOCK_KEY = "ERP/estoque-responsaveis.json";

app.get("/api/stock", async (c) => {
  if (!(await requireAccess(c))) return c.json({ error: "Acesso não autorizado." }, 401);
  const savedObject = await c.env.FILES.get(STOCK_KEY);
  let saved: StockItem[] = [];
  if (savedObject) {
    try { saved = JSON.parse(await savedObject.text()) as StockItem[]; } catch { saved = []; }
  }
  const byId = new Map(saved.map(item => [item.id, item]));
  const listed = await c.env.FILES.list({ prefix: c.env.REGISTRO_ZAP_PREFIX || "REGISTROS/", limit: 1000 });
  const txts = listed.objects.filter(o => o.key.toLowerCase().endsWith("/registro.txt"));
  for (const object of txts) {
    const stored = await c.env.FILES.get(object.key);
    if (!stored) continue;
    const record = parseRecordText(await stored.text(), object.key);
    if (record.remainingStock === null) continue;
    const responsible = record.responsible || record.vaccinatorName || "Responsável não informado";
    const location = record.location || "Local não informado";
    const id = [location, responsible].join("::").toLocaleLowerCase("pt-BR");
    const previous = byId.get(id);
    if (!previous || record.date > previous.updatedAt.slice(0, 10)) {
      byId.set(id, { id, location, responsible, balance: record.remainingStock, updatedAt: record.date, notes: "Importado do registro de vacinação" });
    }
  }
  return c.json({ items: [...byId.values()].sort((a,b) => a.location.localeCompare(b.location) || a.responsible.localeCompare(b.responsible)) }, 200, { "Cache-Control": "private, no-store" });
});

app.put("/api/stock", async (c) => {
  if (!(await requireAccess(c))) return c.json({ error: "Acesso não autorizado." }, 401);
  let body: { items?: StockItem[] };
  try { body = await c.req.json(); } catch { return c.json({ error: "JSON inválido." }, 400); }
  if (!Array.isArray(body.items) || body.items.length > 2000 || body.items.some(i =>
    !i || typeof i.id !== "string" || typeof i.location !== "string" || typeof i.responsible !== "string" ||
    !Number.isSafeInteger(i.balance) || i.balance < 0)) return c.json({ error: "Itens de estoque inválidos." }, 400);
  await c.env.FILES.put(STOCK_KEY, JSON.stringify(body.items), { httpMetadata: { contentType: "application/json; charset=utf-8" } });
  return c.json({ ok: true, count: body.items.length });
});

app.all("/api/*", (c) => c.json({ error: "Endpoint não encontrado." }, 404));

async function validateAccessJwt(token: string, teamDomain: string, audience: string): Promise<boolean> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const decode = (value: string) => JSON.parse(atob(value.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;
    const header = decode(parts[0]);
    const payload = decode(parts[1]);
    const issuer = teamDomain.startsWith("https://") ? teamDomain : `https://${teamDomain}`;
    if (header.alg !== "RS256" || payload.iss !== issuer) return false;
    const aud = payload.aud;
    if (!(Array.isArray(aud) ? aud : [aud]).includes(audience)) return false;
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) return false;
    if (typeof payload.nbf === "number" && payload.nbf > now) return false;

    const jwksUrl = `${issuer}/cdn-cgi/access/certs`;
    const response = await fetch(jwksUrl, { cf: { cacheTtl: 300, cacheEverything: true } } as RequestInit);
    if (!response.ok) return false;
    const jwks = await response.json() as { keys?: JsonWebKey[] };
    const kid = header.kid;
    const jwk = jwks.keys?.find((key) => (key as JsonWebKey & { kid?: string }).kid === kid);
    if (!jwk) return false;
    const publicKey = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = Uint8Array.from(atob(parts[2].replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, signature, data);
  } catch {
    return false;
  }
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return app.fetch(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
