# Registro Zap ERP

ERP independente para gestão operacional de vacinação.

## Demonstração funcional (sem integração)

A interface já permite navegar pelos módulos e operar com dados demonstrativos:
- Painel com indicadores, atividade recente e visão resumida do estoque.
- Registros de vacinação: cadastrar, pesquisar, filtrar por unidade e exportar CSV.
- Catálogo de vacinas: cadastrar imunizantes e apresentações.
- Estoque: registrar entradas, aplicações e perdas; consultar saldos por unidade e vacina.
- Unidades: cadastrar locais de vacinação.
- Profissionais: cadastrar profissionais e vinculá-los às unidades.
- Relatórios: produção por unidade e indicadores consolidados.

Os dados iniciais são fictícios. Alterações ficam salvas no armazenamento local do navegador utilizado, e podem ser restauradas pelo botão de seta circular no canto inferior direito. Não há login nesta demonstração. Os dados não são compartilhados entre computadores ou usuários, não são gravados no D1 e não são enviados ao R2.

**Não insira dados pessoais, dados de pacientes ou informações reais de saúde.** Esta demonstração serve para validar fluxos e interface, não para operação assistencial.

## Integração futura

A integração com o Registro Zap não é necessária para utilizar a demonstração. Quando implementada, os registros recebidos pelo webhook deverão ser persistidos no banco D1, com autenticação, auditoria, validação e controle de acesso.

## Stack planejada
- React + TypeScript + Vite
- Hono API no Cloudflare Workers
- Cloudflare D1 para dados relacionais
- Cloudflare R2 privado para fotografias e documentos
- Wrangler para desenvolvimento, migrações e deploy

## Desenvolvimento local
Requisitos: Node.js 22 ou superior.

```bash
npm install
npm run dev
```

O modo de demonstração funciona sem configurar Cloudflare, D1, R2 ou o webhook. O endpoint de saúde da API e a integração são recursos separados.

## Cloudflare
Para configurar o backend, criar o banco D1, preencher o `database_id` em `wrangler.jsonc`, aplicar as migrações e configurar os secrets conforme `docs/deployment-cloudflare.md`.

## Segurança e dados pessoais
Antes de uso real, implementar e testar autenticação, autorização por organização/unidade, trilha de auditoria, retenção, backups, gestão de incidentes e revisão LGPD. A demonstração atual usa exclusivamente dados fictícios no navegador.
