# Roadmap de implementação

## Fase 0 — Fundação
- [x] Estrutura React + Vite + Worker Hono
- [x] Migração D1 inicial
- [x] Health check
- [x] Endpoint inicial de webhook com segredo e idempotência
- [x] Documentação de arquitetura e implantação
- [ ] Provisionar recursos Cloudflare e executar CI

## Fase 1 — Segurança e identidade
- [ ] Login e logout com sessões seguras
- [ ] Bootstrap seguro do primeiro administrador
- [ ] RBAC e escopo por organização/unidade
- [ ] Gestão de usuários e convite
- [ ] Auditoria de autenticação e ações

## Fase 2 — Operação
- [ ] CRUD de unidades e profissionais
- [ ] Cadastro de vacinas, fabricantes e apresentações
- [ ] Estoque por lote e validade
- [ ] Livro de movimentações e transferências
- [ ] Consulta, revisão e filtros de registros

## Fase 3 — Integração
- [ ] Identificador estável e outbox no Registro Zap
- [ ] Webhook com HMAC, timestamp e retry
- [ ] Persistir campos completos e anexos
- [ ] Visualização segura de fotos R2
- [ ] Tela de falhas e reconciliação

## Fase 4 — Gestão
- [ ] Dashboard com indicadores
- [ ] Relatórios CSV/XLSX/PDF
- [ ] Exportações por unidade e período
- [ ] Testes E2E e carga
