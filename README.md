# Registro Zap ERP

ERP de gestão de vacinação, separado do repositório `registro-zap` e hospedado na mesma conta Cloudflare.

## Stack
- React + TypeScript + Vite
- Hono API no Cloudflare Workers
- Cloudflare D1 para dados relacionais
- Cloudflare R2 para fotografias e documentos
- Wrangler para desenvolvimento, migrações e deploy

## Estado desta base
Esta é a fundação inicial do projeto, não um ERP pronto para produção. Inclui aplicação React inicial, API Worker com health check, endpoint de integração autenticada e idempotente, migração D1 inicial, documentação e workflow básico de CI.

Ainda precisam ser implementados antes de produção: autenticação completa, gestão de usuários/perfis, telas CRUD, relatórios, políticas de acesso por unidade, testes de integração e integração de saída do Registro Zap.

## Requisitos
- Node.js 22 ou superior
- Conta Cloudflare com Workers, D1 e R2
- Conta GitHub

## Desenvolvimento local
```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```
Nunca versione segredos.

## Criar o banco D1
```bash
npx wrangler login
npx wrangler d1 create registro-zap-erp-db
``
Copie o `database_id` retornado para `wrangler.jsonc`.
```bash
npm run db:migrate:local
``

## Publicação
```bash
npm run build
npx wrangler deploy
npx wrangler secret put REGISTRO_ZAP_WEBHOOK_SECRET
``
O segredo deve ser o mesmo configurado no backend do Registro Zap.

## Endpoints iniciais
- `GET /api/health`
- `POST /api/integrations/registro-zap/records`

## Segurança e dados pessoais
Antes de uso real, implementar autenticação, autorização por unidade, trilha de auditoria, retenção, backups, gestão de incidentes e revisão LGPD. Não utilizar dados reais de pacientes nesta versão inicial.
