import { useEffect, useState } from "react";

type Health = { status: string; service: string };

const modules = [
  ["⌂", "Visão geral", "Indicadores e atividade recente"],
  ["▦", "Registros", "Ações recebidas do Registro Zap"],
  ["✚", "Vacinas", "Catálogo, lotes e apresentações"],
  ["▤", "Estoque", "Entradas, saídas e saldo por unidade"],
  ["⌂", "Unidades", "Unidades e locais de vacinação"],
  ["♙", "Profissionais", "Equipes e responsáveis"],
  ["⚙", "Usuários", "Acessos e permissões"],
  ["▥", "Relatórios", "Produção e indicadores"],
];

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/health")
      .then((r) => {
        if (!r.ok) throw new Error("API indisponível");
        return r.json() as Promise<Health>;
      })
      .then(setHealth)
      .catch(() => setError("Não foi possível verificar a API."));
  }, []);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">RZ</span><div><b>Registro Zap</b><small>ERP de vacinação</small></div></div>
        <div className="section-label">GESTÃO</div>
        <nav>{modules.map(([icon, name, desc], i) => <a className={i === 0 ? "active" : ""} href="#" key={name} title={desc}><span>{icon}</span>{name}</a>)}</nav>
        <div className="sidebar-foot">Base inicial · v0.1.0</div>
      </aside>
      <main className="main">
        <header className="topbar"><div><span className="crumb">Painel administrativo</span><h1>Visão geral</h1></div><div className="user-chip"><span className="avatar">A</span><span>Administrador<small>Conta inicial</small></span></div></header>
        <section className="welcome"><div><p className="eyebrow">GESTÃO DE VACINAÇÃO</p><h2>Bem-vindo ao Registro Zap ERP</h2><p>A base administrativa está preparada para receber os módulos de operação.</p></div><div className="welcome-icon">✚</div></section>
        <section className="status-row">
          <div className="status-card"><span>API</span><strong>{health ? "Online" : error ? "Indisponível" : "Verificando…"}</strong><small>{health?.service ?? error ?? "Conectando ao Worker"}</small></div>
          <div className="status-card"><span>Banco de dados</span><strong>Configuração necessária</strong><small>Vincular D1 e aplicar migrações</small></div>
          <div className="status-card"><span>Integração</span><strong>Preparada</strong><small>Webhook autenticado pendente de configuração</small></div>
        </section>
        <div className="section-heading"><div><h3>Módulos do ERP</h3><p>Estrutura planejada para a primeira versão funcional</p></div><span className="tag">Em desenvolvimento</span></div>
        <section className="module-grid">{modules.map(([icon, name, desc]) => <article className="module-card" key={name}><span className="module-icon">{icon}</span><div><h4>{name}</h4><p>{desc}</p></div><span className="arrow">↗</span></article>)}</section>
        <footer>Registro Zap ERP · Aplicação independente do Registro Zap</footer>
      </main>
    </div>
  );
}
