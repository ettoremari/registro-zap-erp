# Implantação na Cloudflare

1. Crie um banco D1 chamado `registro-zap-erp-db`.
2. Copie o identificador para `wrangler.jsonc`.
3. Aplique as migrações com `npm run db:migrate:remote`.
4. Configure o segredo com `npx wrangler secret put REGISTRO_ZAP_WEBHOOK_SECRET`.
5. Execute `npm run deploy`.
6. Valide `/api/health`.

Mantenha o bucket R2 privado. A aplicação deve acessar arquivos por endpoints autenticados; não exponha o bucket diretamente. Separe recursos e segredos de desenvolvimento e produção.
