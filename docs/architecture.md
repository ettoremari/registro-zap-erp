# Arquitetura

## Decisão
Monólito modular no Cloudflare Workers: React SPA + API Hono no mesmo Worker. D1 é a fonte relacional de verdade; R2 guarda objetos binários. O Registro Zap permanece em outro repositório e envia eventos para uma API de integração autenticada.

## Domínios
- Identidade e acesso: usuários, sessões, papéis e escopo organizacional/unidade.
- Cadastros: organização, unidades, profissionais e vacinas.
- Operação: registros de vacinação e itens por vacina/lote.
- Estoque: livro de movimentações; saldo calculado por unidade, vacina e lote.
- Arquivos: metadados em D1 e objetos privados no R2.
- Integração: recebimento idempotente, rastreio de eventos e reconciliação.
- Auditoria: ações administrativas e operacionais.

## Papéis iniciais
- `org_admin`: administração da organização.
- `unit_manager`: gestão da unidade vinculada.
- `operator`: lançamento e revisão operacional conforme escopo.
- `viewer`: consulta sem alteração.

O backend deve validar o papel e o escopo da unidade em toda operação. Ocultar botões no frontend não é controle de segurança.

## Integração
O ERP não deve listar ou varrer o bucket para descobrir registros. O Registro Zap envia um evento por registro concluído, com identificador externo estável e metadados. O ERP armazena o evento e o registro com chave idempotente. O acesso às fotografias deve ocorrer por endpoint autenticado que emita URL temporária ou faça proxy do objeto privado.

## Estoque
Não manter apenas um campo de saldo editável. Registrar entradas, aplicações, perdas, ajustes e transferências como movimentos imutáveis. O saldo é a soma algébrica dos movimentos, por unidade, vacina e lote. Exigir justificativa e auditoria para ajustes.

## Ambientes
Separar recursos de desenvolvimento, homologação e produção: banco D1, bucket R2, secrets e Worker. Não usar dados pessoais reais no ambiente local.
