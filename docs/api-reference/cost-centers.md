# Cost Centers API Reference

Endpoints REST para gestão de departamentos e centros de custo. Todos exigem autenticação JWT (`Authorization: Bearer <token>`). Os exemplos consideram `API_BASE_URL = http://localhost:3001/api`.

## Entidades Principais

### Department

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | string | Identificador UUID |
| `name` | string | Nome do departamento |
| `code` | string | Código único do departamento |
| `managerId` | string? | ID do gestor do departamento |
| `costCenters[]` | CostCenter[] | Centros de custo associados |

### CostCenter

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | string | Identificador UUID |
| `code` | string | Código descritivo (ex: `TI-INFRA`, `MKT-CAMPANHAS`) |
| `description` | string | Descrição do centro de custo |
| `departmentId` | string | ID do departamento |
| `department` | Department | Departamento associado |
| `balances[]` | CostCenterBalance[] | Saldos orçamentários por ano |

### CostCenterBalance

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | string | Identificador UUID |
| `costCenterId` | string | ID do centro de custo |
| `budgetYear` | number | Ano orçamentário |
| `budgetTotal` | number | Orçamento total |
| `budgetCommitted` | number | Orçamento comprometido |
| `budgetSpent` | number | Orçamento gasto |
| `budgetAvailable` | number | Orçamento disponível |

---

## Listar Departamentos

`GET /api/cost-centers/departments`

Retorna lista de departamentos com seus centros de custo associados. Usuários `manager` veem apenas seus departamentos.

### Resposta
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Tecnologia da Informação",
      "code": "TI",
      "managerId": "uuid",
      "manager": {
        "id": "uuid",
        "name": "João Silva",
        "email": "joao@japura.com.br"
      },
      "costCenters": [
        {
          "id": "uuid",
          "code": "TI-INFRA",
          "description": "Infraestrutura de TI",
          "budgetAvailable": 50000.00
        }
      ]
    }
  ]
}
```

---

## Buscar Departamento

`GET /api/cost-centers/departments/:id`

Retorna departamento específico com relacionamentos completos.

### Parâmetros
- `id` (path): UUID do departamento

### Resposta
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Tecnologia da Informação",
    "code": "TI",
    "manager": { /* dados do gestor */ },
    "costCenters": [ /* centros de custo */ ]
  }
}
```

### Códigos de Erro
- `400`: ID não fornecido
- `404`: Departamento não encontrado
- `403`: Sem permissão para acessar este departamento (manager)

---

## Listar Centros de Custo

`GET /api/cost-centers/cost-centers?departmentId=uuid&budgetYear=2025`

Lista todos os centros de custo, opcionalmente filtrados por departamento e ano orçamentário.

### Query Params
| Param | Tipo | Descrição |
|-------|------|-----------|
| `departmentId` | string (opcional) | Filtrar por departamento |
| `budgetYear` | number (opcional) | Ano orçamentário (padrão: ano atual) |

### Resposta
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "code": "TI-INFRA",
      "description": "Infraestrutura de TI",
      "departmentId": "uuid",
      "department": {
        "id": "uuid",
        "name": "Tecnologia da Informação",
        "code": "TI"
      },
      "budgetTotal": 100000.00,
      "budgetCommitted": 30000.00,
      "budgetSpent": 20000.00,
      "budgetAvailable": 50000.00
    }
  ]
}
```

---

## Buscar Centro de Custo por ID

`GET /api/cost-centers/cost-centers/:id`

Retorna centro de custo específico com todos os relacionamentos.

### Parâmetros
- `id` (path): UUID do centro de custo

### Resposta
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "code": "TI-INFRA",
    "description": "Infraestrutura de TI",
    "department": { /* dados do departamento */ },
    "balances": [
      {
        "id": "uuid",
        "budgetYear": 2025,
        "budgetTotal": 100000.00,
        "budgetAvailable": 50000.00
      }
    ]
  }
}
```

---

## Buscar Centro de Custo por Código

`GET /api/cost-centers/cost-centers/code/:code?budgetYear=2025`

Busca centro de custo pelo código descritivo (ex: `TI-INFRA`).

### Parâmetros
- `code` (path): Código do centro de custo
- `budgetYear` (query, opcional): Ano orçamentário (padrão: ano atual)

### Resposta
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "code": "TI-INFRA",
    "description": "Infraestrutura de TI",
    "department": { /* dados do departamento */ },
    "budgetTotal": 100000.00,
    "budgetAvailable": 50000.00
  }
}
```

---

## Obter Saldo do Centro de Custo

`GET /api/cost-centers/balances/:costCenterId?budgetYear=2025`

Retorna o saldo orçamentário atual de um centro de custo.

### Parâmetros
- `costCenterId` (path): UUID do centro de custo
- `budgetYear` (query, opcional): Ano orçamentário (padrão: ano atual)

### Resposta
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

### Códigos de Erro
- `400`: ID do centro de custo não fornecido
- `404`: Saldo não encontrado para o ano especificado

---

## Validar Orçamento

`POST /api/cost-centers/validate-budget`

> Requer role `admin` ou `manager`.

Valida se um valor pode ser aprovado para um centro de custo, considerando saldo disponível e thresholds.

### Body
```json
{
  "costCenterId": "uuid",
  "requestedAmount": 15000.00,
  "budgetYear": 2025
}
```

### Campos
- `costCenterId` (obrigatório): UUID do centro de custo
- `requestedAmount` (obrigatório): Valor solicitado (deve ser positivo)
- `budgetYear` (opcional): Ano orçamentário (padrão: ano atual)

### Resposta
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
    "canApprove": true,
    "message": "Orçamento suficiente para aprovação"
  }
}
```

### Status de Validação
- `APPROVED`: Saldo suficiente para aprovação
- `WARNING`: Saldo abaixo do threshold (padrão: 85%)
- `REJECTED`: Saldo insuficiente

### Códigos de Erro
- `400`: Dados inválidos
- `404`: Centro de custo não encontrado
- `500`: Erro interno

---

## Códigos de Erro

| Código | Situação |
|--------|----------|
| 400 | Payload inválido ou campos obrigatórios ausentes |
| 401 | Token ausente ou expirado |
| 403 | Permissão insuficiente (apenas para managers acessando outros departamentos) |
| 404 | Recurso não encontrado |
| 500 | Erro interno |

---

## Considerações de Segurança

- Todas as rotas utilizam middleware `authenticateToken`.
- Endpoint de validação de orçamento exige `requireRole(['admin','manager'])`.
- Managers só podem acessar departamentos aos quais estão associados.
- Logs são registrados no backend com `logger`.

---

## Notas de Implementação

### Códigos Descritivos

Os centros de custo utilizam códigos descritivos em vez de numéricos:
- Exemplos: `TI-INFRA`, `MKT-CAMPANHAS`, `RH-TREINAMENTO`
- Facilita identificação e manutenção

### Saldos Orçamentários

- Cada centro de custo possui saldos por ano (`CostCenterBalance`)
- O saldo disponível é calculado como: `budgetTotal - budgetCommitted - budgetSpent`
- Saldos são atualizados automaticamente quando solicitações são aprovadas/rejeitadas

### Validação de Orçamento

A validação considera:
- Saldo disponível atual
- Threshold configurável (padrão: 85%)
- Valores comprometidos e pendentes

---

> **Referências complementares:** [JAPFinance API Reference](./japfinance.md) • Código-fonte em `backend/src/services/japfinance/costCenterService.ts` e `backend/src/routes/costCenters.ts`.

