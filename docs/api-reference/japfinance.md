# JAPFinance API Reference

Endpoints REST do módulo de Contas a Pagar. Todos exigem autenticação JWT (`Authorization: Bearer <token>`). Os exemplos consideram `API_BASE_URL = http://localhost:3001/api`.

## Entidades Principais

### PaymentRequest

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | string | Identificador UUID |
| `requestType` | `"INTERNAL" | "SUPPLIER"` | Tipo de pagamento |
| `expenseType` | string | Descrição resumida |
| `costCenter` | string | Centro de custo solicitado |
| `supplierName` | string? | Obrigatório para fornecedores |
| `supplierCnpj` | string? | Sanitizado (somente dígitos) |
| `documentNumber` | string? | NF/contrato/recibo |
| `amount` | number | Valor da solicitação (mapeado de `grossAmount`) |
| `grossAmount` | number | Valor bruto (compatibilidade) |
| `netAmount` | number? | Valor líquido (sempre `null` - não utilizado) |
| `dueDate` | ISO date | Data limite do pagamento |
| `status` | enum | Vide seção Status |
| `budgetChecks[]` | PaymentBudgetCheck | Histórico de validações de orçamento |
| `complianceReviews[]` | PaymentComplianceReview | Histórico de compliance |
| `schedules[]` | PaymentSchedule | Programações de pagamento |
| `attachments[]` | File | Arquivos associados |
| `statusHistory[]` | StatusHistory | Trilhas de mudança |

#### Status

```
SUBMITTED, BUDGET_APPROVED, BUDGET_WARNING, BUDGET_REJECTED,
COMPLIANCE_PENDING, COMPLIANCE_APPROVED, COMPLIANCE_REJECTED,
AWAITING_SCHEDULING, SCHEDULED, PAID, CLOSED, CANCELED
```

#### Budget Status
`APPROVED`, `WARNING`, `REJECTED`

#### Compliance Status
`PENDING`, `APPROVED`, `REJECTED`

#### Payment Schedule Status
`PENDING`, `SCHEDULED`, `PAID`, `CANCELED`

---

## Listar Solicitações

`GET /api/japfinance/requests`

### Query params
| Param | Tipo | Descrição |
|-------|------|-----------|
| `page` | number (default 1) | Página |
| `limit` | number (default 10) | Itens por página |
| `status` | string ou lista | Filtra por status (separação por vírgula) |
| `requestType` | string ou lista | `"INTERNAL"` ou `"SUPPLIER"` |
| `search` | string | Busca por fornecedor, documento, descrição, centro de custo |
| `costCenter` | string | Filtro direto |
| `dueStart` / `dueEnd` | ISO date | Intervalo de vencimento |

### Resposta
```json
{
  "success": true,
  "data": [PaymentRequest],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 34,
    "pages": 4
  }
}
```

---

## Obter Solicitação

`GET /api/japfinance/requests/:id`

Retorna objeto `PaymentRequest` completo ou 404.

---

## Criar Solicitação

`POST /api/japfinance/requests`

> **Nota:** A criação de solicitação inclui validação orçamentária automática. A programação de pagamento é criada manualmente na página de Programação de Pagamentos.

### Body
```json
{
  "requestType": "SUPPLIER",
  "expenseType": "Serviços de manutenção cloud",
  "costCenter": "TI-INFRA",
  "supplierName": "Tech Serviços LTDA",
  "supplierCnpj": "45.123.678/0001-55",
  "documentNumber": "NF-892134",
  "amount": 12500.50,
  "dueDate": "2025-11-20T00:00:00.000Z",
  "description": "Contrato mensal de infraestrutura",
  "budgetRequired": false,
  "attachmentIds": ["uuid-arquivo-opcional"]
}
```

### Campos Obrigatórios
- `requestType`: `"INTERNAL"` ou `"SUPPLIER"`
- `expenseType`: Descrição do gasto (3-150 caracteres)
- `costCenter`: Código do centro de custo (deve existir no sistema)
- `amount`: Valor positivo
- `dueDate`: Data limite de pagamento

### Campos Condicionais
- **Para `requestType = "SUPPLIER"`:** `supplierName`, `supplierCnpj`, `documentNumber` são obrigatórios

### Fluxo Automático
1. **Validação de Duplicidade:** Verifica se já existe solicitação com mesmo documento/CNPJ + valor + data
2. **Validação Orçamentária Automática:**
   - Calcula saldo disponível do centro de custo
   - Classifica como `BUDGET_APPROVED`, `BUDGET_WARNING` ou `BUDGET_REJECTED`
   - Registra histórico em `budgetChecks`
3. **Transição de Status:**
   - Se `BUDGET_APPROVED` ou `BUDGET_WARNING` → `COMPLIANCE_PENDING`
   - Se `BUDGET_REJECTED` → `BUDGET_REJECTED`

> **Nota:** A programação de pagamento (`PaymentSchedule`) não é criada automaticamente na criação da solicitação. Ela deve ser criada na página de Programação de Pagamentos após a aprovação de compliance.

### Respostas
- `201 Created` + objeto `PaymentRequest` completo com relacionamentos
- `400` se dados inválidos ou validações falharem
- `409` se encontrado possível duplicado (documento ou CNPJ + valor + data)

---

## Registrar Validação Orçamentária

`POST /api/japfinance/requests/:id/budget`

> **Nota:** A validação orçamentária é executada automaticamente na criação da solicitação. Este endpoint permite registro manual adicional ou reavaliação.

### Body
```json
{
  "availableBudget": 50000.00,
  "committedBudget": 25000.00,
  "pendingBudget": 15000.00,
  "requestedAmount": 12500.50,
  "thresholdPercentage": 0.85,
  "notes": "Fornecedor com contrato vigente."
}
```

### Resposta
Retorna objeto `PaymentRequest` atualizado e registro `budget`.

### Comportamento
- Se `status` calculado = `REJECTED` → `PaymentRequest.status = BUDGET_REJECTED`
- Se `status` calculado = `WARNING` → `PaymentRequest.status = BUDGET_WARNING`
- Se `status` calculado = `APPROVED` → `PaymentRequest.status = BUDGET_APPROVED`
- Se status for `APPROVED` ou `WARNING` → transição para `COMPLIANCE_PENDING`

---

## Registrar Checklist de Compliance

`POST /api/japfinance/requests/:id/compliance`

> **Nota:** Após aprovação de compliance, se existir um `PaymentSchedule` com status `PENDING`, ele será automaticamente ativado para `SCHEDULED`.

### Body
```json
{
  "status": "APPROVED",
  "notes": "NF válida, contrato anexado",
  "invoiceValid": true,
  "cnpjValid": true,
  "contractAttached": true,
  "documentsComplete": true,
  "policyCompliant": true,
  "bankDataVerified": true
}
```

### Comportamento
- `status = APPROVED`:
  - Se existe `PaymentSchedule` com status `PENDING` → ativa para `SCHEDULED` e `PaymentRequest.status = SCHEDULED`
  - Caso contrário → `PaymentRequest.status = AWAITING_SCHEDULING`
- `status = REJECTED` → `PaymentRequest.status = COMPLIANCE_REJECTED`
- `status = PENDING` → `PaymentRequest.status = COMPLIANCE_PENDING`

---

## Programar Pagamento

`POST /api/japfinance/requests/:id/schedule`

### Body
```json
{
  "paymentMethod": "PIX",
  "bankName": "Banco Inter",
  "agency": "0001",
  "account": "123456-7",
  "pixKey": "financeiro@techservicos.com",
  "scheduledDate": "2025-11-22T00:00:00.000Z",
  "notes": "Pagamento automatizado.",
  "status": "SCHEDULED",
  "attachmentIds": ["uuid-comprovante-opcional"]
}
```

- `status = PAID` → `PaymentRequest.status = PAID`
- `status = CANCELED` → `PaymentRequest.status = CANCELED`
- Default → `PaymentRequest.status = SCHEDULED`

---

## Executar Pagamento

`POST /api/japfinance/schedules/:scheduleId/execute`

### Body
```json
{
  "executedDate": "2025-11-22T16:30:00.000Z",
  "status": "PAID",
  "notes": "PIX confirmado às 16h30",
  "attachmentIds": ["uuid-comprovante"]
}
```

- `status = PAID` → `PaymentRequest.status = PAID`
- `status = CANCELED` → `PaymentRequest.status = CANCELED`

---

## Atualização Manual de Status

`PATCH /api/japfinance/requests/:id/status`

> Restrito a usuários `admin`.

### Body
```json
{
  "status": "CANCELED",
  "notes": "Cancelado pelo gestor financeiro"
}
```

---

## Dashboard Metrics

`GET /api/japfinance/dashboard/metrics`

### Query (opcional)
- `requestType`, `status`, `startDate`, `endDate`

### Resposta
```json
{
  "success": true,
  "data": {
    "totalRequests": 42,
    "totalsByType": [
      { "requestType": "INTERNAL", "count": 18 },
      { "requestType": "SUPPLIER", "count": 24 }
    ],
    "totalsByStatus": [
      { "status": "AWAITING_SCHEDULING", "count": 6 },
      { "status": "PAID", "count": 21 },
      { "status": "COMPLIANCE_PENDING", "count": 9 }
    ],
    "overdueCount": 3,
    "dueSoonCount": 5,
    "amounts": {
      "gross": 185000.42
    }
  }
}
```

---

## Endpoints de Centros de Custo

### Listar Departamentos

`GET /api/cost-centers/departments`

Retorna lista de departamentos com seus centros de custo associados.

### Buscar Departamento

`GET /api/cost-centers/departments/:id`

Retorna departamento específico com relacionamentos.

### Listar Centros de Custo

`GET /api/cost-centers/cost-centers?departmentId=uuid&budgetYear=2025`

#### Query Params
- `departmentId` (opcional): Filtrar por departamento
- `budgetYear` (opcional): Ano orçamentário (padrão: ano atual)

### Buscar Centro de Custo por ID

`GET /api/cost-centers/cost-centers/:id`

### Buscar Centro de Custo por Código

`GET /api/cost-centers/cost-centers/code/:code?budgetYear=2025`

#### Query Params
- `budgetYear` (opcional): Ano orçamentário (padrão: ano atual)

### Obter Saldo do Centro de Custo

`GET /api/cost-centers/balances/:costCenterId?budgetYear=2025`

#### Resposta
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "costCenterId": "uuid",
    "budgetYear": 2025,
    "budgetTotal": 100000.00,
    "budgetCommitted": 30000.00,
    "budgetSpent": 20000.00,
    "budgetAvailable": 50000.00,
    "updatedAt": "2025-01-30T10:00:00Z"
  }
}
```

### Validar Orçamento

`POST /api/cost-centers/validate-budget`

> Requer role `admin` ou `manager`.

#### Body
```json
{
  "costCenterId": "uuid",
  "requestedAmount": 15000.00,
  "budgetYear": 2025
}
```

#### Resposta
```json
{
  "success": true,
  "data": {
    "availableBudget": 50000.00,
    "committedBudget": 30000.00,
    "pendingBudget": 10000.00,
    "requestedAmount": 15000.00,
    "status": "APPROVED",
    "thresholdPercentage": 0.85,
    "canApprove": true
  }
}
```

---

## Códigos de Erro

| Código | Situação |
|--------|----------|
| 400 | Payload inválido ou campos obrigatórios ausentes |
| 401 | Token ausente ou expirado |
| 403 | Permissão insuficiente |
| 404 | Solicitação ou schedule não encontrado |
| 409 | Solicitação duplicada (documento / CNPJ) |
| 500 | Erro interno |

---

## Considerações de Segurança

- Todas as rotas utilizam middleware `authenticateToken`. Endpoints críticos exigem `requireRole(['admin','manager'])`.
- Logs são registrados no backend com `logger`.
- Valores monetários armazenados como `Decimal(14,2)` (Postgres).
- Funções de compliance e programação sempre adicionam entradas em `payment_status_history` para auditoria.

---

---

## Notas de Implementação

### Validação Orçamentária Automática

A validação orçamentária é executada automaticamente na criação de solicitações de pagamento. O sistema:

1. Consulta o saldo disponível do centro de custo informado
2. Calcula o status baseado em thresholds configuráveis:
   - **APPROVED**: Saldo suficiente
   - **WARNING**: Saldo abaixo do threshold (padrão: 85%)
   - **REJECTED**: Saldo insuficiente
3. Registra o histórico em `budgetChecks` para auditoria

### Programação de Pagamentos

A programação de pagamento (`PaymentSchedule`) é criada manualmente na página de Programação de Pagamentos após a aprovação de compliance. O sistema não cria programações automaticamente na criação da solicitação.

### Centros de Custo

Os centros de custo utilizam códigos descritivos (ex: `TI-INFRA`, `MKT-CAMPANHAS`, `RH-TREINAMENTO`) em vez de códigos numéricos. Cada centro de custo possui:

- Relacionamento com um `Department`
- Saldos orçamentários por ano (`CostCenterBalance`)
- Histórico de transações (`BudgetTransaction`)

---

> **Referências complementares:** [Visão Funcional](../japfinance/visao-funcional.md) • [Guia de UX](../japfinance/ux-guidelines.md) • Código-fonte em `backend/src/services/japfinance` e `backend/src/routes/japFinance.ts`.

