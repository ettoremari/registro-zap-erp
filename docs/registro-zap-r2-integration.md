# Integração com os registros do Registro Zap via Cloudflare R2

## O que esta integração faz

O ERP lê diretamente o bucket R2 já utilizado pelo Registro Zap. Não cria, move, renomeia ou exclui objetos no bucket.

- Prefixo consultado: `REGISTROS/`.
- Arquivo de dados: `registro.txt` dentro de cada pasta de registro.
- Fotos permanecem armazenadas no R2; esta primeira versão importa a lista dos nomes, não publica URLs públicas.
- A consulta inicial importa todo o histórico. Depois, a API usa a data de envio dos objetos para buscar somente arquivos TXT novos ou atualizados.
- O ERP consulta automaticamente a cada 2 minutos e também oferece o botão **Sincronizar**.
- Novos envios aparecem em até aproximadamente 2 minutos, sem webhook e sem duplicar registros. Não há cópia duplicada nem necessidade de webhook para esta leitura: o ERP consulta o próprio bucket.

## 1. Conferir o bucket

O arquivo `wrangler.jsonc` usa o binding `FILES` para o bucket `registro-documentos`. Confirme no painel Cloudflare > R2 que esse é exatamente o nome do bucket usado pelo Registro Zap. Se o nome for diferente, altere somente `bucket_name` no arquivo.

O Worker do ERP precisa ter permissão de leitura no bucket. O binding R2 configurado no Wrangler concede acesso ao bucket selecionado sem expor chaves S3 no navegador.

## 2. Proteger o ERP com Cloudflare Access

Os registros podem conter informações operacionais e dados relacionados à saúde. Por isso, a API falha de forma fechada: sem Cloudflare Access configurado, `GET /api/records` retorna HTTP 503; sem uma sessão Access válida, retorna HTTP 401.

1. No Cloudflare Zero Trust, crie uma aplicação Access do tipo Self-hosted para o hostname público usado pelo ERP.
2. Crie uma política **Allow** limitada aos e-mails que podem consultar o ERP. Não use uma política pública.
3. Anote o Team domain (por exemplo, `minha-equipe.cloudflareaccess.com`) e o Application Audience (AUD) da aplicação.
4. Configure os dois valores como secrets do Worker:

```powershell
npx wrangler secret put ACCESS_TEAM_DOMAIN
npx wrangler secret put ACCESS_AUD
```

Informe os valores solicitados pelo terminal. O Team domain pode ser informado com ou sem `https://`.

O Cloudflare Access deve proteger o hostname do ERP/API. A validação JWT no Worker também confere emissor, audience, expiração e assinatura usando as chaves públicas do Access.

## 3. Publicar

Na raiz do projeto:

```powershell
npm.cmd install
npm.cmd run build
npx wrangler deploy
```

O deploy requer autenticação no Wrangler (`npx wrangler login`) e configuração do bucket correto no `wrangler.jsonc`. O Worker publica os arquivos estáticos e a API no mesmo hostname.

## 4. Executar a interface localmente

Para testar a interface local apontando para o Worker publicado, crie `.env.local` na raiz:

```dotenv
VITE_API_BASE_URL=https://SEU-HOSTNAME-DO-ERP
```

Use o hostname protegido pelo Cloudflare Access. Em seguida:

```powershell
npm.cmd run dev
```

Abra `http://localhost:5173`. O navegador poderá redirecionar para o login do Access. O hostname de produção deve permitir a origem `http://localhost:5173`; essa origem já está indicada em `CORS_ORIGIN` no Wrangler. Não adicione origens desconhecidas.

Para a publicação no mesmo hostname do Worker, deixe `VITE_API_BASE_URL` vazio: a interface chama `/api/records` na mesma origem.

## 5. Como ocorre a importação histórica e contínua

A API lista os objetos com prefixo `REGISTROS/`, seleciona os que terminam em `/registro.txt`, lê o conteúdo e converte os campos conhecidos em registros estruturados. A paginação do R2 é percorrida pela interface até carregar todas as páginas (limite de segurança de 100 páginas por sincronização).

Não é necessário executar uma migração única. Todos os arquivos existentes são encontrados na primeira consulta e novos arquivos aparecem nas sincronizações seguintes. O ERP não grava de volta no Registro Zap.

## 6. Limites do TXT atual

O formato atual informa data, local, local de vacinação, responsável, vacinador, quantidade total de vacinas realizadas, estoque restante, texto livre e nomes das fotos.

Ele não informa doses discriminadas por vacina, fabricante, apresentação, lote ou movimentos de estoque. Por isso:
- o relatório soma somente o total informado em cada TXT;
- o estoque é exibido como valor reportado em cada envio, não como saldo consolidado;
- o módulo Vacinas explica a ausência de dados detalhados, em vez de inventar um catálogo;
- locais e profissionais são agrupados pelos nomes encontrados nos TXT, não são cadastros mestres.

## Segurança e operação

- Não torne o bucket público.
- Não coloque Access secrets, chaves S3 ou credenciais em arquivos `.env` com prefixo `VITE_`.
- Não envie dados reais antes de restringir a política Access aos usuários autorizados e validar as regras de privacidade e LGPD da organização.
- Esta integração é somente leitura. O ERP não altera os TXT nem as fotografias originais.
