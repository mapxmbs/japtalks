# JAPReceive / Teste — integração com N8N

Pasta para endpoints e fluxos de **teste** do módulo JAPReceive, pensados para uso com **N8N** (queries, webhooks e dados reais de títulos).

## Endpoint disponível

### GET `/api/japreceive/teste/titulos`

Retorna títulos da base local (tabela `jap_receive_titulos`) com cliente e contato, para usar como **dados reais** em fluxos N8N.

**Autenticação:** Bearer token (mesmo do JAPFinance/JAPReceive).

**Query params (opcionais):**

| Parâmetro | Tipo   | Descrição                                      |
|-----------|--------|------------------------------------------------|
| `limit`   | number | Máximo de registros (default: 100, max: 500)  |
| `status`  | string | Filtrar por status (ex.: `ABERTO`)             |
| `diasMin` | number | Títulos com pelo menos X dias de atraso       |
| `diasMax` | number | Títulos com no máximo X dias de atraso        |

**Exemplo de uso no N8N:**

1. Nó **HTTP Request**:
   - Method: `GET`
   - URL: `https://seu-backend/api/japreceive/teste/titulos?limit=50&status=ABERTO`
   - Authentication: Header Auth → `Authorization: Bearer {{ $credentials.token }}`
2. O corpo da resposta vem em `data` (array de títulos com `cliente` e `contato`).

**Resposta (exemplo):**

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "valor": 15000,
      "vencimento": "2025-02-01T00:00:00.000Z",
      "status": "ABERTO",
      "saldo": 15000,
      "diasAtraso": 5,
      "cliente": { "nome": "...", "doc": "..." },
      "contato": { "email": "...", "whatsapp": "...", "telefone": "..." }
    }
  ],
  "total": 1
}
```

Se a tabela ainda estiver vazia (sem sync SISPRO), o endpoint retorna `data: []`. Você pode popular via N8N (POST) ou pela rotina de sync quando a API SISPRO estiver disponível.
