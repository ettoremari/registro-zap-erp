import { useEffect, useMemo, useState } from "react";

type Section = "Visão geral" | "Registros" | "Vacinas" | "Estoque" | "Unidades" | "Profissionais" | "Relatórios";
type Unit = { id: string; name: string; code: string; address: string };
type Vaccine = { id: string; name: string; manufacturer: string; presentation: string };
type Professional = { id: string; name: string; role: string; unitId: string };
type RecordItem = { id: string; date: string; unitId: string; professionalId: string; vaccineId: string; quantity: number; batch: string; notes: string; status: string; source: string };
type Movement = { id: string; date: string; unitId: string; vaccineId: string; type: "Entrada" | "Aplicação" | "Perda"; quantity: number; batch: string; note: string };
type Store = { units: Unit[]; vaccines: Vaccine[]; professionals: Professional[]; records: RecordItem[]; movements: Movement[] };

const today = new Date().toISOString().slice(0, 10);
const initial: Store = {
  units: [
    { id: "u1", name: "UBS Centro", code: "UBS-001", address: "Centro" },
    { id: "u2", name: "UBS Jardim das Flores", code: "UBS-002", address: "Jardim das Flores" },
    { id: "u3", name: "Unidade Móvel", code: "MOV-001", address: "Atendimento externo" },
  ],
  vaccines: [
    { id: "v1", name: "Influenza", manufacturer: "Instituto Butantan", presentation: "Multidose 10 doses" },
    { id: "v2", name: "Hepatite B", manufacturer: "Bio-Manguinhos", presentation: "Frasco 10 doses" },
    { id: "v3", name: "dT (Dupla adulto)", manufacturer: "Instituto Butantan", presentation: "Seringa 1 dose" },
    { id: "v4", name: "Febre amarela", manufacturer: "Bio-Manguinhos", presentation: "Multidose 5 doses" },
  ],
  professionals: [
    { id: "p1", name: "Ana Paula Martins", role: "Enfermeira", unitId: "u1" },
    { id: "p2", name: "Carlos Henrique Souza", role: "Técnico de enfermagem", unitId: "u2" },
    { id: "p3", name: "Mariana Costa", role: "Enfermeira", unitId: "u3" },
  ],
  records: [
    { id: "r1", date: today, unitId: "u1", professionalId: "p1", vaccineId: "v1", quantity: 42, batch: "INF-2026-A12", notes: "Ação de rotina", status: "Conferido", source: "Lançamento manual" },
    { id: "r2", date: today, unitId: "u2", professionalId: "p2", vaccineId: "v2", quantity: 18, batch: "HEP-26-B04", notes: "", status: "Pendente", source: "Lançamento manual" },
    { id: "r3", date: today, unitId: "u1", professionalId: "p1", vaccineId: "v3", quantity: 12, batch: "DT-26-C08", notes: "Busca ativa", status: "Conferido", source: "Lançamento manual" },
    { id: "r4", date: today, unitId: "u3", professionalId: "p3", vaccineId: "v4", quantity: 25, batch: "FA-26-D11", notes: "Ação extramuros", status: "Pendente", source: "Lançamento manual" },
  ],
  movements: [
    { id: "m1", date: today, unitId: "u1", vaccineId: "v1", type: "Entrada", quantity: 200, batch: "INF-2026-A12", note: "Distribuição inicial" },
    { id: "m2", date: today, unitId: "u1", vaccineId: "v1", type: "Aplicação", quantity: 42, batch: "INF-2026-A12", note: "Registros de vacinação" },
    { id: "m3", date: today, unitId: "u2", vaccineId: "v2", type: "Entrada", quantity: 120, batch: "HEP-26-B04", note: "Distribuição inicial" },
    { id: "m4", date: today, unitId: "u2", vaccineId: "v2", type: "Aplicação", quantity: 18, batch: "HEP-26-B04", note: "Registros de vacinação" },
    { id: "m5", date: today, unitId: "u1", vaccineId: "v3", type: "Entrada", quantity: 90, batch: "DT-26-C08", note: "Distribuição inicial" },
    { id: "m6", date: today, unitId: "u1", vaccineId: "v3", type: "Aplicação", quantity: 12, batch: "DT-26-C08", note: "Registros de vacinação" },
    { id: "m7", date: today, unitId: "u3", vaccineId: "v4", type: "Entrada", quantity: 100, batch: "FA-26-D11", note: "Distribuição inicial" },
    { id: "m8", date: today, unitId: "u3", vaccineId: "v4", type: "Aplicação", quantity: 25, batch: "FA-26-D11", note: "Registros de vacinação" },
  ],
};

const nav: { name: Section; icon: string }[] = [
  { name: "Visão geral", icon: "⌂" }, { name: "Registros", icon: "▤" }, { name: "Vacinas", icon: "✚" },
  { name: "Estoque", icon: "▦" }, { name: "Unidades", icon: "⌖" }, { name: "Profissionais", icon: "♙" }, { name: "Relatórios", icon: "▥" },
];
const money = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const uid = () => crypto.randomUUID();
const loadStore = (): Store => {
  try { const raw = localStorage.getItem("rz-erp-demo-v1"); if (raw) return JSON.parse(raw) as Store; } catch { /* use demo seed */ }
  return initial;
};

export default function App() {
  const [data, setData] = useState<Store>(loadStore);
  const [section, setSection] = useState<Section>("Visão geral");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  const [filterUnit, setFilterUnit] = useState("all");
  const [form, setForm] = useState<Record<string, string>>({});
  useEffect(() => { localStorage.setItem("rz-erp-demo-v1", JSON.stringify(data)); }, [data]);
  useEffect(() => { if (!notice) return; const t = window.setTimeout(() => setNotice(""), 3200); return () => clearTimeout(t); }, [notice]);

  const unitName = (id: string) => data.units.find(x => x.id === id)?.name ?? "Unidade removida";
  const vaccineName = (id: string) => data.vaccines.find(x => x.id === id)?.name ?? "Vacina removida";
  const professionalName = (id: string) => data.professionals.find(x => x.id === id)?.name ?? "Não informado";
  const balance = (unitId: string, vaccineId: string) => data.movements.filter(m => m.unitId === unitId && m.vaccineId === vaccineId).reduce((sum, m) => sum + (m.type === "Entrada" ? m.quantity : -m.quantity), 0);
  const totalDoses = data.records.reduce((s, r) => s + r.quantity, 0);
  const filteredRecords = useMemo(() => data.records.filter(r => (filterUnit === "all" || r.unitId === filterUnit) && [vaccineName(r.vaccineId), unitName(r.unitId), professionalName(r.professionalId), r.batch, r.status].join(" ").toLowerCase().includes(query.toLowerCase())), [data, filterUnit, query]);

  const openModal = (kind: string) => { setForm({ date: today, quantity: "1", status: "Pendente" }); setModal(kind); };
  const save = () => {
    const f = form;
    if (modal === "record") {
      if (!f.unitId || !f.professionalId || !f.vaccineId || !f.quantity || Number(f.quantity) < 1) { setNotice("Preencha unidade, profissional, vacina e quantidade."); return; }
      if (balance(f.unitId, f.vaccineId) < Number(f.quantity)) { setNotice("Saldo insuficiente. Registre uma entrada antes de lançar essa aplicação."); return; }
      const r: RecordItem = { id: uid(), date: f.date || today, unitId: f.unitId, professionalId: f.professionalId, vaccineId: f.vaccineId, quantity: Number(f.quantity), batch: f.batch || "Não informado", notes: f.notes || "", status: f.status || "Pendente", source: "Lançamento manual" };
      setData(d => ({ ...d, records: [r, ...d.records], movements: [...d.movements, { id: uid(), date: r.date, unitId: r.unitId, vaccineId: r.vaccineId, type: "Aplicação", quantity: r.quantity, batch: r.batch, note: "Baixa automática do registro" }] }));
      setNotice("Registro salvo e estoque atualizado.");
    } else if (modal === "vaccine") {
      if (!f.name?.trim()) { setNotice("Informe o nome da vacina."); return; }
      setData(d => ({ ...d, vaccines: [...d.vaccines, { id: uid(), name: f.name, manufacturer: f.manufacturer || "", presentation: f.presentation || "" }] })); setNotice("Vacina cadastrada.");
    } else if (modal === "unit") {
      if (!f.name?.trim()) { setNotice("Informe o nome da unidade."); return; }
      setData(d => ({ ...d, units: [...d.units, { id: uid(), name: f.name, code: f.code || "", address: f.address || "" }] })); setNotice("Unidade cadastrada.");
    } else if (modal === "professional") {
      if (!f.name?.trim() || !f.unitId) { setNotice("Informe nome e unidade do profissional."); return; }
      setData(d => ({ ...d, professionals: [...d.professionals, { id: uid(), name: f.name, role: f.role || "Profissional", unitId: f.unitId }] })); setNotice("Profissional cadastrado.");
    } else if (modal === "movement") {
      if (!f.unitId || !f.vaccineId || !f.quantity || Number(f.quantity) < 1) { setNotice("Informe unidade, vacina e quantidade."); return; }
      const type = (f.type || "Entrada") as Movement["type"];
      if (type !== "Entrada" && balance(f.unitId, f.vaccineId) < Number(f.quantity)) { setNotice("Saldo insuficiente para essa saída."); return; }
      setData(d => ({ ...d, movements: [{ id: uid(), date: f.date || today, unitId: f.unitId, vaccineId: f.vaccineId, type, quantity: Number(f.quantity), batch: f.batch || "Não informado", note: f.note || "" }, ...d.movements] }));
      setNotice("Movimentação registrada.");
    }
    setModal("");
  };
  const exportCsv = () => {
    const rows = [["Data", "Unidade", "Profissional", "Vacina", "Doses", "Lote", "Status"], ...filteredRecords.map(r => [r.date, unitName(r.unitId), professionalName(r.professionalId), vaccineName(r.vaccineId), String(r.quantity), r.batch, r.status])];
    const csv = rows.map(row => row.map(v => '"' + v.replaceAll('"', '""') + '"').join(";")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" })); a.download = "registros-vacinacao.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  const resetDemo = () => { if (confirm("Restaurar os dados demonstrativos? Isso apagará os lançamentos feitos neste navegador.")) { setData(initial); setNotice("Dados demonstrativos restaurados."); } };
  const title = section === "Visão geral" ? "Painel administrativo" : section;

  return <div className="erp-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">RZ</span><div><b>Registro Zap</b><small>ERP de vacinação</small></div></div>
      <div className="section-label">GESTÃO</div>
      <nav>{nav.map(item => <button key={item.name} className={section === item.name ? "nav-item active" : "nav-item"} onClick={() => { setSection(item.name); setQuery(""); }}><span>{item.icon}</span>{item.name}</button>)}</nav>
      <div className="sidebar-foot"><span className="demo-dot"/> Modo demonstração<br/><small>Dados salvos neste navegador</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="crumb">{title}</span><h1>{section}</h1></div><div className="top-actions"><span className="demo-badge">AMBIENTE DEMO</span><div className="user-chip"><span className="avatar">A</span><span>Administrador<small>Dados locais</small></span></div></div></header>
      {notice && <div className="toast">{notice}</div>}
      {section === "Visão geral" && <Dashboard data={data} totalDoses={totalDoses} unitName={unitName} vaccineName={vaccineName} onNavigate={setSection} />}
      {section === "Registros" && <section>
        <div className="toolbar"><div><h2>Registros de vacinação</h2><p>Consulte e lance aplicações realizadas nas unidades.</p></div><div className="toolbar-actions"><button className="btn secondary" onClick={exportCsv}>Exportar CSV</button><button className="btn primary" onClick={() => openModal("record")}>＋ Novo registro</button></div></div>
        <div className="filters"><input placeholder="Buscar vacina, unidade, profissional ou lote..." value={query} onChange={e => setQuery(e.target.value)}/><select value={filterUnit} onChange={e => setFilterUnit(e.target.value)}><option value="all">Todas as unidades</option>{data.units.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        <div className="table-wrap"><table><thead><tr><th>Data</th><th>Unidade</th><th>Vacina</th><th>Profissional</th><th>Doses</th><th>Lote</th><th>Status</th></tr></thead><tbody>{filteredRecords.map(r => <tr key={r.id}><td>{new Date(r.date + "T12:00:00").toLocaleDateString("pt-BR")}</td><td>{unitName(r.unitId)}</td><td><b>{vaccineName(r.vaccineId)}</b></td><td>{professionalName(r.professionalId)}</td><td>{r.quantity}</td><td>{r.batch}</td><td><span className={r.status === "Conferido" ? "pill green" : "pill amber"}>{r.status}</span></td></tr>)}</tbody></table>{filteredRecords.length === 0 && <Empty text="Nenhum registro encontrado."/>}</div>
      </section>}
      {section === "Vacinas" && <section><div className="toolbar"><div><h2>Catálogo de vacinas</h2><p>Gerencie os imunizantes utilizados pela rede.</p></div><button className="btn primary" onClick={() => openModal("vaccine")}>＋ Nova vacina</button></div><div className="card-grid">{data.vaccines.map(v => <article className="info-card" key={v.id}><span className="tile-icon">✚</span><h3>{v.name}</h3><p>{v.manufacturer || "Fabricante não informado"}</p><small>{v.presentation || "Apresentação não informada"}</small><div className="card-foot">Saldo total: <b>{money(data.units.reduce((s, u) => s + balance(u.id, v.id), 0))} doses</b></div></article>)}</div></section>}
      {section === "Estoque" && <section><div className="toolbar"><div><h2>Controle de estoque</h2><p>Saldo calculado a partir das entradas, aplicações e perdas.</p></div><button className="btn primary" onClick={() => openModal("movement")}>＋ Movimentar estoque</button></div><div className="table-wrap"><table><thead><tr><th>Unidade</th><th>Vacina</th><th>Saldo</th><th>Situação</th></tr></thead><tbody>{data.units.flatMap(u => data.vaccines.map(v => ({ u, v, qty: balance(u.id, v.id) }))).filter(x => x.qty !== 0).map(x => <tr key={x.u.id + x.v.id}><td>{x.u.name}</td><td><b>{x.v.name}</b></td><td><strong>{money(x.qty)}</strong> doses</td><td><span className={x.qty < 20 ? "pill amber" : "pill green"}>{x.qty < 20 ? "Estoque baixo" : "Disponível"}</span></td></tr>)}</tbody></table></div><div className="section-heading subheading"><div><h3>Movimentações recentes</h3><p>Histórico de entradas, aplicações e perdas.</p></div></div><div className="table-wrap"><table><thead><tr><th>Data</th><th>Tipo</th><th>Unidade</th><th>Vacina</th><th>Lote</th><th>Quantidade</th></tr></thead><tbody>{data.movements.slice().reverse().slice(0, 12).map(m => <tr key={m.id}><td>{new Date(m.date + "T12:00:00").toLocaleDateString("pt-BR")}</td><td>{m.type}</td><td>{unitName(m.unitId)}</td><td>{vaccineName(m.vaccineId)}</td><td>{m.batch}</td><td>{m.type === "Entrada" ? "+" : "−"}{m.quantity}</td></tr>)}</tbody></table></div></section>}
      {section === "Unidades" && <section><div className="toolbar"><div><h2>Unidades de vacinação</h2><p>Locais de atendimento vinculados à organização.</p></div><button className="btn primary" onClick={() => openModal("unit")}>＋ Nova unidade</button></div><div className="table-wrap"><table><thead><tr><th>Unidade</th><th>Código</th><th>Localização</th><th>Profissionais</th><th>Registros</th></tr></thead><tbody>{data.units.map(u => <tr key={u.id}><td><b>{u.name}</b></td><td>{u.code || "—"}</td><td>{u.address || "—"}</td><td>{data.professionals.filter(p => p.unitId === u.id).length}</td><td>{data.records.filter(r => r.unitId === u.id).length}</td></tr>)}</tbody></table></div></section>}
      {section === "Profissionais" && <section><div className="toolbar"><div><h2>Equipe e profissionais</h2><p>Cadastro dos responsáveis pelos lançamentos.</p></div><button className="btn primary" onClick={() => openModal("professional")}>＋ Novo profissional</button></div><div className="table-wrap"><table><thead><tr><th>Nome</th><th>Função</th><th>Unidade</th><th>Registros lançados</th></tr></thead><tbody>{data.professionals.map(p => <tr key={p.id}><td><b>{p.name}</b></td><td>{p.role}</td><td>{unitName(p.unitId)}</td><td>{data.records.filter(r => r.professionalId === p.id).length}</td></tr>)}</tbody></table></div></section>}
      {section === "Relatórios" && <section><div className="toolbar"><div><h2>Relatórios de produção</h2><p>Indicadores calculados a partir dos registros demonstrativos.</p></div><button className="btn secondary" onClick={exportCsv}>Exportar registros CSV</button></div><div className="kpi-grid"><Kpi label="Doses registradas" value={money(totalDoses)} hint="Total acumulado"/><Kpi label="Registros" value={money(data.records.length)} hint="Lançamentos cadastrados"/><Kpi label="Unidades ativas" value={money(data.units.length)} hint="No ambiente de demonstração"/><Kpi label="Vacinas no catálogo" value={money(data.vaccines.length)} hint="Imunizantes cadastrados"/></div><div className="panel"><h3>Produção por unidade</h3>{data.units.map(u => { const n = data.records.filter(r => r.unitId === u.id).reduce((s, r) => s + r.quantity, 0); const pct = totalDoses ? n / totalDoses * 100 : 0; return <div className="bar-row" key={u.id}><div><span>{u.name}</span><b>{money(n)} doses</b></div><div className="bar-track"><i style={{ width: pct + "%" }}/></div></div>; })}</div></section>}
      <footer>Registro Zap ERP · Demonstração funcional · Não utiliza dados reais</footer>
    </main>
    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(""); }}><form className="modal" onSubmit={e => { e.preventDefault(); save(); }}><div className="modal-head"><div><span className="eyebrow-dark">CADASTRO</span><h2>{({ record: "Novo registro de vacinação", vaccine: "Cadastrar vacina", unit: "Cadastrar unidade", professional: "Cadastrar profissional", movement: "Movimentar estoque" } as Record<string, string>)[modal]}</h2></div><button type="button" className="close" onClick={() => setModal("")}>×</button></div>
      {modal === "record" && <><Field label="Data" name="date" type="date" form={form} setForm={setForm}/><Field label="Unidade" name="unitId" form={form} setForm={setForm} select={data.units.map(u => [u.id, u.name])}/><Field label="Profissional" name="professionalId" form={form} setForm={setForm} select={data.professionals.map(p => [p.id, p.name])}/><Field label="Vacina" name="vaccineId" form={form} setForm={setForm} select={data.vaccines.map(v => [v.id, v.name])}/><div className="form-row"><Field label="Quantidade de doses" name="quantity" type="number" form={form} setForm={setForm}/><Field label="Lote" name="batch" form={form} setForm={setForm}/></div><Field label="Situação" name="status" form={form} setForm={setForm} select={[["Pendente","Pendente"],["Conferido","Conferido"]]}/><Field label="Observações" name="notes" form={form} setForm={setForm}/></>}
      {modal === "vaccine" && <><Field label="Nome da vacina" name="name" form={form} setForm={setForm}/><Field label="Fabricante" name="manufacturer" form={form} setForm={setForm}/><Field label="Apresentação" name="presentation" form={form} setForm={setForm}/></>}
      {modal === "unit" && <><Field label="Nome da unidade" name="name" form={form} setForm={setForm}/><Field label="Código" name="code" form={form} setForm={setForm}/><Field label="Endereço ou região" name="address" form={form} setForm={setForm}/></>}
      {modal === "professional" && <><Field label="Nome completo" name="name" form={form} setForm={setForm}/><Field label="Função" name="role" form={form} setForm={setForm}/><Field label="Unidade" name="unitId" form={form} setForm={setForm} select={data.units.map(u => [u.id, u.name])}/></>}
      {modal === "movement" && <><Field label="Data" name="date" type="date" form={form} setForm={setForm}/><Field label="Tipo de movimentação" name="type" form={form} setForm={setForm} select={[["Entrada","Entrada"],["Aplicação","Aplicação"],["Perda","Perda"]]}/><Field label="Unidade" name="unitId" form={form} setForm={setForm} select={data.units.map(u => [u.id, u.name])}/><Field label="Vacina" name="vaccineId" form={form} setForm={setForm} select={data.vaccines.map(v => [v.id, v.name])}/><div className="form-row"><Field label="Quantidade" name="quantity" type="number" form={form} setForm={setForm}/><Field label="Lote" name="batch" form={form} setForm={setForm}/></div><Field label="Observação" name="note" form={form} setForm={setForm}/></>}
      <div className="modal-actions"><button type="button" className="btn secondary" onClick={() => setModal("")}>Cancelar</button><button className="btn primary" type="submit">Salvar</button></div></form></div>}
    <button className="reset-demo" onClick={resetDemo} title="Restaurar dados demonstrativos">↺</button>
  </div>;
}

function Field({ label, name, form, setForm, type = "text", select }: { label: string; name: string; form: Record<string, string>; setForm: (v: (old: Record<string, string>) => Record<string, string>) => void; type?: string; select?: string[][] }) {
  return <label className="field"><span>{label}</span>{select ? <select required value={form[name] || select[0]?.[0] || ""} onChange={e => setForm(old => ({ ...old, [name]: e.target.value }))}>{select.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select> : <input required={["name","date","quantity","unitId","professionalId","vaccineId"].includes(name)} type={type} min={type === "number" ? "1" : undefined} value={form[name] ?? ""} onChange={e => setForm(old => ({ ...old, [name]: e.target.value }))}/>}</label>;
}
function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) { return <article className="kpi"><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>; }
function Empty({ text }: { text: string }) { return <div className="empty">{text}</div>; }
function Dashboard({ data, totalDoses, unitName, vaccineName, onNavigate }: { data: Store; totalDoses: number; unitName: (id: string) => string; vaccineName: (id: string) => string; onNavigate: (s: Section) => void }) {
  const pending = data.records.filter(r => r.status === "Pendente").length;
  const low = data.units.flatMap(u => data.vaccines.map(v => ({ u, v, qty: data.movements.filter(m => m.unitId === u.id && m.vaccineId === v.id).reduce((s, m) => s + (m.type === "Entrada" ? m.quantity : -m.quantity), 0) }))).filter(x => x.qty > 0 && x.qty < 20).length;
  return <><section className="welcome"><div><p className="eyebrow">GESTÃO DE VACINAÇÃO</p><h2>Bem-vindo ao Registro Zap ERP</h2><p>Visão operacional da rede de vacinação. Os dados abaixo são demonstrativos e editáveis.</p></div><div className="welcome-icon">✚</div></section>
    <div className="kpi-grid"><Kpi label="Doses aplicadas" value={money(totalDoses)} hint="Total nos registros"/><Kpi label="Registros cadastrados" value={money(data.records.length)} hint="Manuais e demonstrativos"/><Kpi label="Unidades" value={money(data.units.length)} hint="Locais de vacinação"/><Kpi label="Pendências" value={money(pending)} hint="Registros aguardando conferência"/></div>
    <div className="dashboard-grid"><section className="panel"><div className="panel-title"><div><h3>Atividade recente</h3><p>Últimos lançamentos de vacinação</p></div><button className="text-button" onClick={() => onNavigate("Registros")}>Ver todos →</button></div>{data.records.slice(0, 5).map(r => <div className="activity" key={r.id}><span className="activity-icon">✚</span><div><b>{vaccineName(r.vaccineId)}</b><small>{unitName(r.unitId)} · {new Date(r.date + "T12:00:00").toLocaleDateString("pt-BR")}</small></div><strong>{r.quantity} doses</strong></div>)}</section>
    <section className="panel"><div className="panel-title"><div><h3>Visão do estoque</h3><p>Resumo por imunizante</p></div><button className="text-button" onClick={() => onNavigate("Estoque")}>Abrir estoque →</button></div>{data.vaccines.map(v => { const qty = data.units.reduce((s, u) => s + data.movements.filter(m => m.unitId === u.id && m.vaccineId === v.id).reduce((a, m) => a + (m.type === "Entrada" ? m.quantity : -m.quantity), 0), 0); return <div className="stock-line" key={v.id}><span>{v.name}</span><b>{money(qty)} doses</b></div>; })}{low > 0 && <div className="warning-note">{low} combinação(ões) unidade/vacina com saldo baixo.</div>}</section></div>
    <div className="quick-actions"><button onClick={() => onNavigate("Registros")}>＋ Novo registro <span>Registrar aplicação</span></button><button onClick={() => onNavigate("Estoque")}>▦ Estoque <span>Consultar saldos</span></button><button onClick={() => onNavigate("Relatórios")}>▥ Relatórios <span>Acompanhar produção</span></button></div>
  </>;
}