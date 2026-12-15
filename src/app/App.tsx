import { useEffect, useMemo, useState } from "react";

type Section = "Visão geral" | "Registros" | "Vacinas" | "Estoque" | "Unidades" | "Profissionais" | "Relatórios";
type IntegratedRecord = {
  id: string;
  sourceKey: string;
  folderName: string;
  date: string;
  location: string;
  vaccineType: string;
  responsible: string;
  vaccinatorName: string;
  vaccinesPerformed: number | null;
  remainingStock: number | null;
  vaccinationInfo: string;
  photos: string[];
  source: string;
};
type UnitSummary = { name: string; count: number; doses: number; latest: string };
type StockItem = { id: string; location: string; responsible: string; balance: number; updatedAt: string; notes?: string };
const nav: { name: Section; icon: string }[] = [
  { name: "Visão geral", icon: "⌂" }, { name: "Registros", icon: "▤" }, { name: "Vacinas", icon: "✚" },
  { name: "Estoque", icon: "▦" }, { name: "Unidades", icon: "⌖" }, { name: "Profissionais", icon: "♙" }, { name: "Relatórios", icon: "▥" },
];
const money = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const apiBase = (import.meta as ImportMeta & { env: { VITE_API_BASE_URL?: string } }).env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "/api/erp";
const apiUrl = (path: string) => `${apiBase}${path}`;

export default function App() {
  const [section, setSection] = useState<Section>("Visão geral");
  const [records, setRecords] = useState<IntegratedRecord[]>([]);
  const [query, setQuery] = useState("");
  const [filterUnit, setFilterUnit] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [stockSaving, setStockSaving] = useState(false);
  const [photoViewer, setPhotoViewer] = useState<IntegratedRecord | null>(null);
  const [stockMessage, setStockMessage] = useState("");

  async function syncRecords() {
    setLoading(true);
    setError("");
    try {
      const all: IntegratedRecord[] = [];
      const incremental = lastSync !== null;
      let cursor: string | null = null;
      let pages = 0;
      do {
        const url = new URL(apiUrl("/api/records"), window.location.origin);
        if (cursor) url.searchParams.set("cursor", cursor);
        if (incremental && lastSync) url.searchParams.set("since", lastSync.toISOString());
        const response = await fetch(url.toString(), { method: "GET", credentials: "include", headers: { Accept: "application/json" } });
        const payload = await response.json() as { records?: IntegratedRecord[]; nextCursor?: string | null; error?: string };
        if (!response.ok) throw new Error(payload.error || `Falha ao consultar R2 (HTTP ${response.status}).`);
        all.push(...(payload.records ?? []));
        cursor = payload.nextCursor ?? null;
        pages += 1;
        if (pages >= 100) throw new Error("A consulta ultrapassou o limite de segurança de 100 páginas. Refinaremos a importação para esse volume.");
      } while (cursor);
      all.sort((a, b) => b.date.localeCompare(a.date) || a.folderName.localeCompare(b.folderName));
      setRecords(current => {
        if (!incremental) return all;
        const merged = new Map(current.map(record => [record.id, record]));
        for (const record of all) merged.set(record.id, record);
        return [...merged.values()].sort((a, b) => b.date.localeCompare(a.date) || a.folderName.localeCompare(b.folderName));
      });
      setLastSync(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível conectar à API do ERP.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void syncRecords(); }, []);
  async function loadStock() {
    setStockLoading(true); setStockMessage("");
    try { const response = await fetch(apiUrl("/api/stock"), { credentials: "include" }); const data = await response.json() as { items?: StockItem[]; error?: string }; if (!response.ok) throw new Error(data.error || "Falha ao carregar estoque."); setStockItems(data.items ?? []); }
    catch (err) { setStockMessage(err instanceof Error ? err.message : "Falha ao carregar estoque."); } finally { setStockLoading(false); }
  }
  async function saveStock() {
    setStockSaving(true); setStockMessage("");
    try { const response = await fetch(apiUrl("/api/stock"), { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: stockItems }) }); const data = await response.json() as { error?: string }; if (!response.ok) throw new Error(data.error || "Falha ao salvar estoque."); setStockMessage("Estoque atualizado com sucesso."); }
    catch (err) { setStockMessage(err instanceof Error ? err.message : "Falha ao salvar estoque."); } finally { setStockSaving(false); }
  }
  useEffect(() => { if (section === "Estoque") void loadStock(); }, [section]);
  const updateStock = (id: string, balance: number) => setStockItems(items => items.map(item => item.id === id ? { ...item, balance, updatedAt: new Date().toISOString() } : item));
  const photoHref = (record: IntegratedRecord, photo: string) => apiUrl("/api/photos") + "?key=" + encodeURIComponent(record.sourceKey.replace(/registro\.txt$/i, photo));
  useEffect(() => {
    const timer = window.setInterval(() => { void syncRecords(); }, 120000);
    return () => window.clearInterval(timer);
  }, [lastSync]);

  const units = useMemo(() => {
    const map = new Map<string, UnitSummary>();
    for (const record of records) {
      const name = record.location || "Local não identificado";
      const current = map.get(name) ?? { name, count: 0, doses: 0, latest: "" };
      current.count += 1;
      current.doses += record.vaccinesPerformed ?? 0;
      if (record.date > current.latest) current.latest = record.date;
      map.set(name, current);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [records]);

  const professionals = useMemo(() => {
    const map = new Map<string, number>();
    for (const record of records) {
      const name = record.vaccinatorName || record.responsible;
      if (name && name !== "Não informado") map.set(name, (map.get(name) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [records]);

  const vaccineSummaries = useMemo(() => {
    const map = new Map<string, { name: string; records: number; doses: number; latest: string; locations: Set<string> }>();
    for (const record of records) {
      const name = (record.vaccineType || "").trim();
      if (!name) continue;
      const key = name.toLocaleLowerCase("pt-BR");
      const item = map.get(key) ?? { name, records: 0, doses: 0, latest: "", locations: new Set<string>() };
      item.records += 1;
      item.doses += record.vaccinesPerformed ?? 0;
      if (record.date > item.latest) item.latest = record.date;
      if (record.location) item.locations.add(record.location);
      map.set(key, item);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [records]);

  const totalDoses = records.reduce((sum, record) => sum + (record.vaccinesPerformed ?? 0), 0);
  const filtered = records.filter((record) => {
    const text = [record.location, record.vaccineType, record.responsible, record.vaccinatorName, record.folderName, record.vaccinationInfo].join(" ").toLowerCase();
    return (filterUnit === "all" || record.location === filterUnit) && text.includes(query.toLowerCase());
  });
  const exportCsv = () => {
    const rows = [["Data", "Local", "Tipo de Vacina", "Responsável", "Vacinador", "Vacinas realizadas", "Estoque restante", "Pasta R2"],
      ...filtered.map(r => [r.date, r.location, r.vaccineType, r.responsible, r.vaccinatorName, String(r.vaccinesPerformed ?? ""), String(r.remainingStock ?? ""), r.folderName])];
    const csv = rows.map(row => row.map(v => '"' + v.replaceAll('"', '""') + '"').join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "registros-registro-zap.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const title = section === "Visão geral" ? "Painel administrativo" : section;

  return <div className="erp-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">RZ</span><div><b>Registro Zap</b><small>ERP de vacinação</small></div></div>
      <div className="section-label">GESTÃO</div>
      <nav>{nav.map(item => <button key={item.name} className={section === item.name ? "nav-item active" : "nav-item"} onClick={() => { setSection(item.name); setQuery(""); }}><span>{item.icon}</span>{item.name}</button>)}</nav>
      <div className="sidebar-foot"><span className="demo-dot" style={{ background: error ? "#d66b63" : "#20a88a" }}/>{error ? "Integração indisponível" : "Fonte: Cloudflare R2"}<br/><small>Registros lidos diretamente do bucket</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="crumb">{title}</span><h1>{section}</h1></div><div className="top-actions"><span className="demo-badge" style={{ background: error ? "#fde8e6" : "#e5f5ee", color: error ? "#a33d35" : "#187553" }}>{error ? "SEM CONEXÃO" : "R2 INTEGRADO"}</span><button className="btn secondary" onClick={() => void syncRecords()} disabled={loading}>{loading ? "Sincronizando..." : "↻ Sincronizar"}</button></div></header>
      {error && <div className="panel" style={{ borderColor: "#f0c7c2", marginBottom: 18 }}><b>Não foi possível carregar os registros.</b><p style={{ fontSize: 12, lineHeight: 1.6 }}>{error}</p><p style={{ fontSize: 11, color: "#8292a1" }}>Verifique a URL da API, o binding R2 e a proteção Cloudflare Access. Nenhum dado demonstrativo será exibido como se fosse real.</p></div>}
      {loading && records.length === 0 && <div className="panel"><p>Conectando ao Registro Zap e consultando os arquivos históricos no R2...</p></div>}
      {!loading && !error && <p style={{ color: "#8292a1", fontSize: 10, margin: "-12px 0 18px" }}>{records.length} registros encontrados · Última sincronização: {lastSync?.toLocaleString("pt-BR")} · atualização automática a cada 2 minutos</p>}
      {section === "Visão geral" && <section>
        <div className="welcome"><div><p className="eyebrow">INTEGRAÇÃO REGISTRO ZAP</p><h2>Dados operacionais do bucket R2</h2><p>O painel consolida os arquivos registro.txt armazenados no bucket existente.</p></div><div className="welcome-icon">✚</div></div>
        <div className="kpi-grid"><Kpi label="Registros importados" value={money(records.length)} hint="Arquivos históricos e novos envios"/><Kpi label="Vacinas realizadas" value={money(totalDoses)} hint="Total informado nos TXT"/><Kpi label="Locais identificados" value={money(units.length)} hint="Extraídos dos registros"/><Kpi label="Profissionais identificados" value={money(professionals.length)} hint="Responsável ou vacinador informado"/></div>
        <div className="dashboard-grid"><section className="panel"><div className="panel-title"><div><h3>Atividade recente</h3><p>Últimos arquivos recebidos do Registro Zap</p></div><button className="text-button" onClick={() => setSection("Registros")}>Ver todos →</button></div>{records.slice(0, 6).map(r => <div className="activity" key={r.id}><span className="activity-icon">✚</span><div><b>{r.location || "Local não informado"}</b><small>{formatDate(r.date)} · {r.vaccineType || "Tipo de vacina não informado"}</small></div><strong>{r.vaccinesPerformed ?? "—"} doses</strong></div>)}{records.length === 0 && <Empty text="Nenhum arquivo registro.txt encontrado no prefixo REGISTROS/."/>}</section>
        <section className="panel"><div className="panel-title"><div><h3>Produção por local</h3><p>Quantidade informada nos registros</p></div><button className="text-button" onClick={() => setSection("Relatórios")}>Relatórios →</button></div>{units.slice(0, 8).map(unit => <div className="stock-line" key={unit.name}><span>{unit.name}</span><b>{money(unit.doses)} doses</b></div>)}{units.length === 0 && <Empty text="Aguardando dados do R2."/>}</section></div>
      </section>}
      {section === "Registros" && <section><div className="toolbar"><div><h2>Registros de vacinação</h2><p>Consulta direta aos arquivos TXT do Registro Zap.</p></div><div className="toolbar-actions"><button className="btn secondary" onClick={exportCsv}>Exportar CSV</button></div></div><div className="filters"><input placeholder="Buscar local, responsável ou informação..." value={query} onChange={e => setQuery(e.target.value)}/><select value={filterUnit} onChange={e => setFilterUnit(e.target.value)}><option value="all">Todos os locais</option>{units.map(u => <option key={u.name} value={u.name}>{u.name}</option>)}</select></div><div className="table-wrap"><table><thead><tr><th>Data</th><th>Local</th><th>Tipo de Vacina</th><th>Vacinador</th><th>Vacinas realizadas</th><th>Estoque informado</th><th>Fotos</th></tr></thead><tbody>{filtered.map(r => <tr key={r.id}><td>{formatDate(r.date)}</td><td><b>{r.location || "—"}</b></td><td>{r.vaccineType || "—"}</td><td>{r.vaccinatorName || r.responsible || "—"}</td><td>{r.vaccinesPerformed ?? "—"}</td><td>{r.remainingStock ?? "—"}</td><td>{r.photos.length ? <button className="text-button" onClick={() => setPhotoViewer(r)}>Ver {r.photos.length} foto(s)</button> : "—"}</td></tr>)}</tbody></table>{filtered.length === 0 && <Empty text="Nenhum registro encontrado."/>}</div></section>}
      {section === "Vacinas" && <section><div className="toolbar"><div><h2>Vacinas registradas</h2><p>Consolidação dos tipos informados nos registros recebidos do aplicativo.</p></div></div><div className="kpi-grid"><Kpi label="Tipos identificados" value={money(vaccineSummaries.length)} hint="Descrições distintas no campo Tipo de Vacina"/><Kpi label="Registros com vacina" value={money(vaccineSummaries.reduce((sum, item) => sum + item.records, 0))} hint="Registros que informaram o tipo"/><Kpi label="Doses informadas" value={money(vaccineSummaries.reduce((sum, item) => sum + item.doses, 0))} hint="Soma das vacinas realizadas"/></div><div className="table-wrap"><table><thead><tr><th>Tipo de vacina</th><th>Registros</th><th>Doses realizadas</th><th>Locais</th><th>Último registro</th></tr></thead><tbody>{vaccineSummaries.map(item => <tr key={item.name}><td><b>{item.name}</b></td><td>{money(item.records)}</td><td>{money(item.doses)}</td><td>{money(item.locations.size)}</td><td>{formatDate(item.latest)}</td></tr>)}</tbody></table>{vaccineSummaries.length === 0 && <Empty text={records.length ? "Os registros carregados não possuem o campo Tipo de Vacina preenchido. Registros antigos podem não conter esse campo; novos envios devem informar o tipo no formulário." : "Nenhum registro foi carregado do R2."}/>}</div></section>}
      {section === "Estoque" && <section><div className="toolbar"><div><h2>Estoque por responsável</h2><p>Saldos iniciais importados dos registros enviados; os valores podem ser ajustados e salvos no ERP.</p></div><button className="btn primary" onClick={() => void saveStock()} disabled={stockSaving || stockLoading}>{stockSaving ? "Salvando..." : "Salvar alterações"}</button></div>{stockMessage && <div className="panel" style={{ marginBottom: 12, fontSize: 12 }}>{stockMessage}</div>}{stockLoading ? <div className="panel">Carregando estoque...</div> : <div className="table-wrap"><table><thead><tr><th>Unidade / local</th><th>Responsável</th><th>Saldo atual (editável)</th><th>Última atualização</th></tr></thead><tbody>{stockItems.map(item => <tr key={item.id}><td><b>{item.location}</b></td><td>{item.responsible}</td><td><input aria-label={`Estoque ${item.responsible}`} type="number" min="0" step="1" value={item.balance} onChange={e => updateStock(item.id, Math.max(0, Math.floor(Number(e.target.value) || 0)))} style={{ width: 110, padding: 7, border: "1px solid #dce5eb", borderRadius: 6 }}/></td><td>{formatDate(item.updatedAt)}</td></tr>)}</tbody></table>{stockItems.length === 0 && <Empty text="Nenhum estoque foi informado nos registros recebidos."/>}</div>}<p style={{ fontSize: 11, color: "#8292a1", marginTop: 12 }}>O ERP agrupa o saldo por local e responsável, usando o estoque restante informado no registro mais recente como ponto de partida. Ajustes manuais são persistidos no R2.</p></section>}
      {section === "Unidades" && <section><div className="toolbar"><div><h2>Locais identificados</h2><p>Unidades extraídas do campo Local dos registros recebidos.</p></div></div><div className="table-wrap"><table><thead><tr><th>Local</th><th>Registros</th><th>Doses informadas</th><th>Último registro</th></tr></thead><tbody>{units.map(u => <tr key={u.name}><td><b>{u.name}</b></td><td>{u.count}</td><td>{money(u.doses)}</td><td>{formatDate(u.latest)}</td></tr>)}</tbody></table>{units.length === 0 && <Empty text="Nenhum local identificado."/>}</div></section>}
      {section === "Profissionais" && <section><div className="toolbar"><div><h2>Profissionais identificados</h2><p>Nomes extraídos dos campos Responsável e Nome de quem fez a vacina.</p></div></div><div className="table-wrap"><table><thead><tr><th>Nome</th><th>Registros associados</th></tr></thead><tbody>{professionals.map(([name, count]) => <tr key={name}><td><b>{name}</b></td><td>{count}</td></tr>)}</tbody></table>{professionals.length === 0 && <Empty text="Os registros ainda não identificam profissionais."/>}</div></section>}
      {section === "Relatórios" && <section><div className="toolbar"><div><h2>Relatórios de produção</h2><p>Consolidação dos dados efetivamente presentes nos arquivos TXT.</p></div><button className="btn secondary" onClick={exportCsv}>Exportar CSV</button></div><div className="kpi-grid"><Kpi label="Registros" value={money(records.length)} hint="Arquivos TXT encontrados"/><Kpi label="Doses informadas" value={money(totalDoses)} hint="Soma dos campos de produção"/><Kpi label="Locais" value={money(units.length)} hint="Identificados nos registros"/><Kpi label="Profissionais" value={money(professionals.length)} hint="Nomes identificados"/></div><div className="panel"><h3>Produção por local</h3>{units.map(u => { const pct = totalDoses ? u.doses / totalDoses * 100 : 0; return <div className="bar-row" key={u.name}><div><span>{u.name}</span><b>{money(u.doses)} doses · {u.count} registros</b></div><div className="bar-track"><i style={{ width: pct + "%" }}/></div></div>; })}{units.length === 0 && <Empty text="Sem dados para consolidar."/>}</div></section>}
      {photoViewer && <div className="modal-backdrop" onClick={() => setPhotoViewer(null)}><div className="modal" style={{ width: "min(900px, 100%)" }} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow-dark">REGISTRO DE VACINAÇÃO</span><h2>{`Fotos · ${photoViewer.location} · ${formatDate(photoViewer.date)}`}</h2></div><button className="close" onClick={() => setPhotoViewer(null)}>×</button></div><div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>{[photoViewer].flatMap(r => r.photos.map(photo => ({ r, photo }))).map(({r,photo}) => <a key={photo} href={photoHref(r,photo)} target="_blank" rel="noreferrer"><img src={photoHref(r,photo)} alt={photo} style={{ maxWidth: 250, maxHeight: 260, objectFit: "contain", borderRadius: 8, border: "1px solid #e7edf2" }}/></a>)}</div></div></div>}
      <footer>Registro Zap ERP · Fonte de dados: Cloudflare R2 · Leitura dos arquivos REGISTROS/*/registro.txt</footer>
    </main>
  </div>;
}

function formatDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value || "—";
  return new Date(value + "T12:00:00").toLocaleDateString("pt-BR");
}
function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) { return <article className="kpi"><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>; }
function Empty({ text }: { text: string }) { return <div className="empty">{text}</div>; }
