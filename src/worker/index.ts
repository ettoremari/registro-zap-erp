import { Hono } from "hono";
import type { Env } from "./env";

const app = new Hono<{ Bindings: Env }>();

app.get("/api/health", (c) =>
  c.json({ status: "ok", service: "registro-zap-erp-api" }),
);

app.post("/api/integrations/registro-zap/records", async (c) => {
  const expected = c.env.REGISTRO_ZAP_WEBHOOK_SECRET;
  const authorization = c.req.header("Authorization") ?? "";
  if (!expected || authorization !== `Bearer ${expected}`) {
    return c.json({ error: "Não autorizado." }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "JSON inválido." }, 400);
  }

  const externalId = body.external_id;
  const date = body.date;
  const folderName = body.folder_name;
  if (
    typeof externalId !== "string" || externalId.length < 1 || externalId.length > 120 ||
    typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    typeof folderName !== "string" || folderName.length < 1 || folderName.length > 250
  ) {
    return c.json({ error: "Campos obrigatórios inválidos: external_id, date e folder_name." }, 400);
  }

  const result = await c.env.DB.prepare(`
    INSERT OR IGNORE INTO vaccination_records
      (id, source_system, external_id, vaccination_date, source_folder, status, created_at, updated_at)
    VALUES (?, 'registro-zap', ?, ?, ?, 'received', datetime('now'), datetime('now'))
  `).bind(crypto.randomUUID(), externalId, date, folderName).run();

  return c.json({
    received: true,
    duplicate: result.meta.changes === 0,
    external_id: externalId,
  }, result.meta.changes === 0 ? 200 : 201);
});

app.all("/api/*", (c) => c.json({ error: "Endpoint não encontrado." }, 404));

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return app.fetch(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
