# 🔐 Governança Financeira - API Reference

Documentação completa da API de Governança Financeira do JAPHub.

## 📋 Índice

- [Visão Geral](#visão-geral)
- [Autenticação e Permissões](#autenticação-e-permissões)
- [Logs de Auditoria](#logs-de-auditoria)
- [Alertas de Orçamento](#alertas-de-orçamento)
- [Políticas de Liquidez](#políticas-de-liquidez)
- [Solicitações de Governança](#solicitações-de-governança)

---

## 🎯 Visão Geral

A API de Governança Financeira fornece endpoints para:
- **Auditoria**: Rastreamento completo de mudanças em orçamentos e políticas
- **Alertas**: Sistema automático de alertas de orçamento
- **Políticas**: Configuração de políticas de liquidez e regras de aprovação
- **Solicitações**: Workflow de aprovação para mudanças críticas

**Base URL**: `/api/governance`

---

## 🔐 Autenticação e Permissões

Todas as rotas exigem autenticação via JWT token no header:

```
Authorization: Bearer <token>
```

### Roles Necessárias

- **`admin`**: Acesso total
- **`controller`**: Acesso total (CFO/Controller)
- **`manager`**: Acesso limitado (pode criar solicitações)

---

## 📝 Logs de Auditoria

Registra todas as alterações significativas no sistema financeiro.

### GET /api/governance/audit

Lista logs de auditoria com filtros.

**Permissões**: `admin`, `controller`

**Query Parameters**:
- `userId` (string, opcional): Filtrar por usuário
- `resourceType` (string, opcional): Tipo de recurso (ex: `liquidity_policy`, `cost_center`)
- `resourceId` (string, opcional): ID do recurso
- `action` (string, opcional): Tipo de ação
- `startDate` (ISO date, opcional): Data inicial
- `endDate` (ISO date, opcional): Data final
- `page` (number, opcional): Página (padrão: 1)
- `limit` (number, opcional): Itens por página (padrão: 50)

**Resposta**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "action": "liquidity_policy_created",
      "resourceType": "liquidity_policy",
      "resourceId": "uuid",
      "justification": "Política criada para proteger caixa",
      "before": null,
      "after": { "name": "Política Conservadora", ... },
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "createdAt": "2025-01-15T10:00:00Z",
      "user": {
        "id": "uuid",
        "name": "João Silva",
        "email": "joao@japura.com.br"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 100,
    "pages": 2
  }
}
```

### POST /api/governance/audit

Cria um novo log de auditoria.

**Permissões**: `admin`, `controller`

**Body**:
```json
{
  "action": "liquidity_policy_created",
  "resourceType": "liquidity_policy",
  "resourceId": "uuid",
  "justification": "Política criada para proteger caixa",
  "before": null,
  "after": { "name": "Política Conservadora" }
}
```

**Resposta**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "action": "liquidity_policy_created",
    ...
  }
}
```

---

## ⚠️ Alertas de Orçamento

Sistema automático de alertas para condições de orçamento.

### GET /api/governance/alerts

Lista alertas de orçamento.

**Permissões**: `admin`, `controller`, `manager`

**Query Parameters**:
- `costCenterId` (string, opcional): Filtrar por centro de custo
- `departmentId` (string, opcional): Filtrar por departamento
- `alertType` (string, opcional): Tipo de alerta
- `severity` (string, opcional): Severidade (`info`, `warning`, `critical`)
- `isResolved` (boolean, opcional): Filtrar por resolvidos
- `page` (number, opcional): Página
- `limit` (number, opcional): Itens por página

**Resposta**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "costCenterId": "uuid",
      "alertType": "threshold_exceeded",
      "severity": "warning",
      "message": "Saldo do centro de custo CC001 ultrapassou 80% da tolerância",
      "isResolved": false,
      "createdAt": "2025-01-15T10:00:00Z",
      "costCenter": {
        "id": "uuid",
        "code": "CC001",
        "description": "Centro de Custos 1"
      }
    }
  ],
  "pagination": { ... }
}
```

### POST /api/governance/alerts/check

Verifica condições de orçamento e cria alertas automaticamente.

**Permissões**: `admin`, `controller`

**Body**: (vazio)

**Resposta**:
```json
{
  "success": true,
  "data": {
    "checked": 25,
    "newAlerts": 3
  }
}
```

### PATCH /api/governance/alerts/:id/resolve

Marca um alerta como resolvido.

**Permissões**: `admin`, `controller`

**Resposta**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "isResolved": true,
    ...
  }
}
```

---

## 💰 Políticas de Liquidez

Configuração de políticas para gestão de caixa e pagamentos.

### GET /api/governance/liquidity-policies

Lista todas as políticas de liquidez.

**Permissões**: `admin`, `controller`, `manager`

**Query Parameters**:
- Nenhum (retorna apenas políticas ativas por padrão)

**Resposta**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Política Conservadora",
      "description": "Protege caixa com reserva mínima de R$ 1.000.000",
      "minCashReserve": "1000000.00",
      "maxPaymentDelay": 15,
      "priorityRules": {
        "criteria": "discount_percentage",
        "minDiscount": 5,
        "priority": "high"
      },
      "autoApprovalRules": {
        "maxAmount": 10000,
        "requiresBudgetCheck": true
      },
      "isActive": true,
      "createdAt": "2025-01-15T10:00:00Z",
      "creator": {
        "id": "uuid",
        "name": "João Silva",
        "email": "joao@japura.com.br"
      }
    }
  ]
}
```

### POST /api/governance/liquidity-policies

Cria uma nova política de liquidez.

**Permissões**: `admin`, `controller`

**Body**:
```json
{
  "name": "Política Conservadora",
  "description": "Protege caixa com reserva mínima",
  "minCashReserve": 1000000.00,
  "maxPaymentDelay": 15,
  "priorityRules": {
    "criteria": "discount_percentage",
    "minDiscount": 5
  },
  "autoApprovalRules": {
    "maxAmount": 10000,
    "requiresBudgetCheck": true
  }
}
```

**Campos**:
- `name` (string, obrigatório): Nome da política
- `description` (string, opcional): Descrição
- `minCashReserve` (number, opcional): Reserva mínima de caixa em R$
- `maxPaymentDelay` (number, opcional): Atraso máximo de pagamento em dias
- `priorityRules` (object, opcional): Regras de priorização (JSON)
- `autoApprovalRules` (object, opcional): Regras de aprovação automática (JSON)

**Resposta**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Política Conservadora",
    ...
  }
}
```

### PUT /api/governance/liquidity-policies/:id

Atualiza uma política de liquidez existente.

**Permissões**: `admin`, `controller`

**Body**: (mesmos campos do POST, todos opcionais)
```json
{
  "name": "Política Atualizada",
  "minCashReserve": 1500000.00,
  "isActive": true
}
```

**Resposta**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Política Atualizada",
    ...
  }
}
```

---

## 📋 Solicitações de Governança

Workflow de aprovação para mudanças críticas.

### GET /api/governance/requests

Lista solicitações de governança.

**Permissões**: `admin`, `controller`

**Query Parameters**:
- `status` (string, opcional): Status (`PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`)
- `requestType` (string, opcional): Tipo (`budget_adjustment`, `tolerance_change`, `policy_change`)
- `requestedBy` (string, opcional): ID do solicitante
- `page` (number, opcional): Página
- `limit` (number, opcional): Itens por página

**Resposta**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "requestType": "budget_adjustment",
      "resourceType": "cost_center",
      "resourceId": "uuid",
      "status": "PENDING",
      "justification": "Aumento necessário devido a projeto especial",
      "requestedData": {
        "costCenterId": "uuid",
        "newBudgetTotal": 500000.00,
        "budgetYear": 2025
      },
      "createdAt": "2025-01-15T10:00:00Z",
      "requester": {
        "id": "uuid",
        "name": "Maria Santos",
        "email": "maria@japura.com.br"
      }
    }
  ],
  "pagination": { ... }
}
```

### POST /api/governance/requests

Cria uma nova solicitação de governança.

**Permissões**: `admin`, `controller`, `manager`

**Body**:
```json
{
  "requestType": "budget_adjustment",
  "resourceType": "cost_center",
  "resourceId": "uuid",
  "requestedData": {
    "costCenterId": "uuid",
    "newBudgetTotal": 500000.00,
    "budgetYear": 2025
  },
  "justification": "Aumento necessário devido a projeto especial"
}
```

**Resposta**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "PENDING",
    ...
  }
}
```

### POST /api/governance/requests/:id/approve

Aprova uma solicitação de governança.

**Permissões**: `admin`, `controller`

**Body**: (vazio)

**Resposta**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "APPROVED",
    "approvedBy": "uuid",
    "approvedAt": "2025-01-15T11:00:00Z",
    ...
  }
}
```

**Nota**: A aprovação aplica automaticamente as mudanças solicitadas (ex: ajuste de orçamento).

### POST /api/governance/requests/:id/reject

Rejeita uma solicitação de governança.

**Permissões**: `admin`, `controller`

**Body**:
```json
{
  "rejectionReason": "Orçamento insuficiente no momento"
}
```

**Resposta**:
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "REJECTED",
    "rejectionReason": "Orçamento insuficiente no momento",
    ...
  }
}
```

---

## 📊 Tipos de Dados

### Tipos de Alerta (`alertType`)
- `threshold_exceeded`: Saldo ultrapassou tolerância configurada
- `low_balance`: Saldo negativo ou muito baixo

### Severidades (`severity`)
- `info`: Informativo
- `warning`: Aviso
- `critical`: Crítico

### Tipos de Solicitação (`requestType`)
- `budget_adjustment`: Ajuste de orçamento
- `tolerance_change`: Mudança de tolerância
- `policy_change`: Mudança de política

### Status de Solicitação
- `PENDING`: Aguardando aprovação
- `APPROVED`: Aprovada
- `REJECTED`: Rejeitada
- `CANCELLED`: Cancelada

---

## 🔧 Exemplos de Uso

### Criar Política de Liquidez

```typescript
const response = await fetch('/api/governance/liquidity-policies', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'Política Conservadora',
    description: 'Protege caixa com reserva mínima',
    minCashReserve: 1000000.00,
    maxPaymentDelay: 15,
    priorityRules: {
      criteria: 'discount_percentage',
      minDiscount: 5,
      priority: 'high'
    },
    autoApprovalRules: {
      maxAmount: 10000,
      requiresBudgetCheck: true
    }
  })
});

const { data } = await response.json();
```

### Verificar Alertas Automaticamente

```typescript
const response = await fetch('/api/governance/alerts/check', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { data } = await response.json();
console.log(`Verificados ${data.checked} centros, ${data.newAlerts} novos alertas`);
```

### Aprovar Solicitação

```typescript
const response = await fetch(`/api/governance/requests/${requestId}/approve`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const { data } = await response.json();
```

---

## ⚠️ Erros Comuns

### 409 Conflict
Política com nome duplicado:
```json
{
  "success": false,
  "message": "Unique constraint failed on the fields: (`name`)"
}
```

### 400 Bad Request
Dados inválidos:
```json
{
  "success": false,
  "message": "Dados inválidos",
  "errors": [...]
}
```

### 404 Not Found
Recurso não encontrado:
```json
{
  "success": false,
  "message": "Política de liquidez não encontrada"
}
```

---

## 📝 Notas Importantes

1. **Logs de Auditoria**: Criados automaticamente em todas as operações críticas
2. **Alertas**: Podem ser verificados manualmente ou via cron job
3. **Políticas**: Apenas políticas ativas são aplicadas pelo sistema
4. **Solicitações**: Aprovação aplica mudanças automaticamente no banco de dados
5. **Validação**: Todos os campos JSON (priorityRules, autoApprovalRules) devem ser objetos válidos

---

Para mais informações, consulte a [documentação de implementação](../FASE2_FASE3_IMPLEMENTACAO.md).






