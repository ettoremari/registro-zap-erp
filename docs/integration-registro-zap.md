# Integração direta com Registro Zap

## Fluxo desejado
1. O formulário do Registro Zap recebe os dados e fotografias.
2. O backend grava os objetos no R2 e confirma que a operação foi concluída.
3. O backend envia `POST /api/integrations/registro-zap/records` para o ERP.
4. O ERP valida o segredo, grava o evento e o registro usando `external_id` como chave idempotente.
5. Se o ERP estiver indisponível, o Registro Zap deve manter o evento pendente e tentar novamente com backoff. Não perder o registro original por falha na integração.

## Autenticação
Enviar `Authorization: Bearer <REGISTRO_ZAP_WEBHOOK_SECRET>` por HTTPS. O segredo deve ser criado independentemente nos dois Workers. Para produção, recomenda-se evoluir para assinatura HMAC com timestamp e proteção contra replay, além de rotação de segredo.

## Payload inicial
```json
{
  "external_id": "uuid-estavel-do-registro-no-registro-zap",
  "date": "2026-12-15",
  "location": "UBS Central",
  "vaccination_location": "Sala 2",
  "responsible": "Responsável pelo envio",
  "vaccinator_name": "Profissional",
  "vaccines_performed": 12,
  "remaining_stock": 35,
  "vaccination_info": "Ação realizada pela manhã",
  "folder_name": "2026-12-15 - UBS Central",
  "photos": [
    {
      "file_name": "foto-01.jpg",
      "object_key": "REGISTROS/2026-12-15 - UBS Central/foto-01.jpg",
      "content_type": "image/jpeg"
    }
  ]
}
```

O endpoint desta base inicial persiste os campos essenciais de idempotência, data e pasta. A próxima implementação deve ampliar a persistência para os demais campos, anexos, unidade e profissional, além de validar estritamente cada campo.

## Alteração necessária no Registro Zap
O código atual do Registro Zap grava TXT e fotos no R2, mas não envia webhook ao ERP e não possui uma fila durável de tentativas. Portanto, a integração automática ainda não está ativa. Será necessário adicionar um identificador estável ao registro, envio pós-gravação e uma outbox/retry durável no backend de origem.

Não enviar nomes de pacientes, CPF, CNS ou dados identificáveis de usuários atendidos nesse webhook. Se futuramente houver necessidade legítima, definir base legal, minimização, acesso e retenção antes de transportar esses dados.
