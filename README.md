# Registro Zap ERP

ERP de consulta e consolidação dos registros de vacinação enviados pelo Registro Zap, utilizando o Cloudflare Worker e o bucket R2 já existente. Esta versão não depende de D1.

## Integração atual com R2

- Consulta os registros históricos existentes em `REGISTROS/*/registro.txt`.
- Lê os arquivos diretamente do bucket privado por meio de um binding R2 no Worker.
- Converte os campos do TXT em registros exibidos no ERP.
- A primeira consulta importa o histórico; depois, a API busca incrementalmente os novos TXT a cada 2 minutos e também permite sincronização manual.
- Não copia, modifica ou exclui os arquivos originais.
- Não utiliza dados demonstrativos nem `localStorage` como fonte dos módulos integrados.

### Módulos

- **Visão geral:** totais reais de registros, doses informadas, locais e profissionais.
- **Registros:** consulta, pesquisa, filtro por local e exportação CSV.
- **Unidades:** locais identificados nos arquivos TXT.
- **Profissionais:** nomes identificados nos campos de responsável/vacinador.
- **Relatórios:** consolidação da produção informada.
- **Vacinas e estoque:** exibem os limites dos dados atuais. O TXT não discrimina imunizantes, lotes ou movimentações; o estoque restante é apenas o valor reportado em cada envio, não um saldo consolidado.

## Desenvolvimento local

Requisitos: Node.js 22 ou superior.

```powershell
npm.cmd install
npm.cmd run dev
```

Para a interface local consultar o Worker publicado, crie `.env.local` com:

```dotenv
VITE_API_BASE_URL=https://SEU-HOSTNAME-DO-ERP
```

A API precisa estar publicada, com o binding R2 configurado e protegida por Cloudflare Access. Sem API, o ERP mostra o erro de conexão; não substitui dados reais por simulações.

## Publicação e configuração

Consulte [docs/registro-zap-r2-integration.md](docs/registro-zap-r2-integration.md) para:
- conferir o nome do bucket R2;
- configurar Cloudflare Access e seus secrets;
- publicar o Worker;
- executar a interface local apontando para a API;
- entender os limites do formato TXT.

## Segurança

O bucket deve permanecer privado. A API valida o JWT emitido pelo Cloudflare Access e falha de forma fechada quando Access não está configurado. Restrinja a política Access aos e-mails autorizados. Não coloque credenciais em variáveis `VITE_*`.

Esta primeira integração é somente leitura e não substitui uma revisão de segurança, privacidade, LGPD e autorização por organização/unidade antes do uso operacional.
