# Análise de Performance e Otimizações Recomendadas

Análise detalhada dos problemas de performance (23 queries, endpoints lentos) e das soluções recomendadas. As otimizações foram implementadas; ver `RESUMO_OTIMIZACOES.md` para o que está em uso e `INSTRUCOES_OTIMIZACAO.md` para aplicar/validar em novo ambiente.

## 📊 Problemas Identificados

### 1. **Endpoint `/dashboard/metrics` - CRÍTICO** ⚠️
**Tempo atual:** 4-6 segundos (6219ms, 4581ms, 4635ms, 4438ms)  
**Tempo esperado:** < 500ms

#### Problema Principal:
A função `getDashboardMetrics()` executa uma **transação massiva com 20 queries sequenciais**:

```typescript
// Linha 1899-2169 do paymentRequestService.ts
const [...20 resultados] = await prisma.$transaction([
  prisma.paymentRequest.count({ where }),              // 1
  prisma.paymentRequest.groupBy({ by: ['requestType'] }), // 2
  prisma.paymentRequest.groupBy({ by: ['status'] }),   // 3
  prisma.paymentRequest.count({ /* overdue */ }),      // 4
  prisma.paymentRequest.count({ /* due soon */ }),     // 5
  prisma.paymentRequest.aggregate({ _sum }),           // 6
  prisma.paymentRequest.aggregate({ /* paid */ }),     // 7
  prisma.paymentRequest.aggregate({ /* pending */ }),  // 8
  prisma.paymentRequest.aggregate({ /* in approval */ }), // 9
  prisma.paymentRequest.aggregate({ /* submitted */ }), // 10
  prisma.paymentRequest.aggregate({ /* rejected */ }), // 11
  prisma.paymentRequest.aggregate({ _avg }),           // 12
  prisma.paymentRequest.count({ /* paid count */ }),   // 13
  prisma.paymentRequest.findMany({ /* 100 records */ }), // 14 ⚠️
  prisma.paymentRequest.groupBy({ /* top suppliers */ }), // 15
  prisma.paymentRequest.aggregate({ /* next 7 days */ }), // 16
  prisma.paymentRequest.aggregate({ /* next 30 days */ }), // 17
  prisma.paymentRequest.aggregate({ /* overdue amount */ }), // 18
  prisma.paymentRequest.aggregate({ /* due soon amount */ }), // 19
  prisma.paymentRequest.findMany({ select: { id: true } }), // 20 ⚠️
  prisma.paymentRequest.count({ /* budget warnings */ }) // 21
]);

// Depois ainda faz mais 2 queries fora da transação:
await prisma.paymentSchedule.findMany({ ... })  // +1
await prisma.costCenterBalance.findMany({ ... }) // +2
```

**Total:** 23 queries para uma única requisição!

### 2. **Endpoint `/requests` - Moderado**
**Tempo atual:** ~2 segundos nas primeiras chamadas  
**Tempo esperado:** < 300ms

### 3. **Múltiplas Requisições Duplicadas**
```
- 3x GET /requests com filtros idênticos
- 4x GET /dashboard/metrics
- 2x GET /dashboard/timeline
```

## 🎯 Otimizações Recomendadas

### PRIORIDADE 1: Otimizar getDashboardMetrics

#### Solução 1: Usar Views Materializadas (PostgreSQL)
Criar uma view materializada que é atualizada periodicamente:

```sql
CREATE MATERIALIZED VIEW payment_request_metrics AS
SELECT 
  COUNT(*) as total_requests,
  COUNT(*) FILTER (WHERE status IN ('PAID', 'CLOSED')) as paid_count,
  SUM(gross_amount) as total_amount,
  SUM(gross_amount) FILTER (WHERE status IN ('PAID', 'CLOSED')) as paid_amount,
  AVG(gross_amount) as avg_amount,
  COUNT(*) FILTER (WHERE status = 'BUDGET_WARNING') as budget_warnings,
  -- Métricas por status
  jsonb_object_agg(
    status, 
    jsonb_build_object('count', COUNT(*), 'amount', SUM(gross_amount))
  ) FILTER (WHERE status IS NOT NULL) as by_status,
  -- Métricas por tipo
  jsonb_object_agg(
    request_type, 
    COUNT(*)
  ) FILTER (WHERE request_type IS NOT NULL) as by_type
FROM payment_requests
WHERE deleted_at IS NULL;

-- Índice para refresh rápido
CREATE UNIQUE INDEX ON payment_request_metrics (1);

-- Refresh automático a cada 1 minuto
CREATE OR REPLACE FUNCTION refresh_payment_metrics()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY payment_request_metrics;
END;
$$ LANGUAGE plpgsql;

-- Trigger ou cron job para refresh
```

#### Solução 2: Consolidar Queries com Raw SQL
Substituir múltiplos aggregates por uma única raw query:

```typescript
static async getDashboardMetrics(filters: DashboardFiltersInput, userId?: string, canViewAllRequests?: boolean) {
  const where = buildBaseWhere(filters);
  
  // Query única otimizada com CTE
  const result = await prisma.$queryRaw<any>`
    WITH base_requests AS (
      SELECT 
        id, status, request_type, gross_amount, due_date, created_at, supplier_name
      FROM payment_requests
      WHERE ${Prisma.sql`/* condições do where */`}
    ),
    aggregated AS (
      SELECT
        COUNT(*) as total_requests,
        COUNT(*) FILTER (WHERE status IN ('PAID', 'CLOSED')) as paid_count,
        SUM(gross_amount) as total_amount,
        SUM(gross_amount) FILTER (WHERE status IN ('PAID', 'CLOSED')) as paid_amount,
        SUM(gross_amount) FILTER (WHERE status IN ('AWAITING_SCHEDULING', 'SCHEDULED')) as pending_amount,
        AVG(gross_amount) as avg_amount,
        COUNT(*) FILTER (WHERE status IN ('SUBMITTED', ...) AND due_date < NOW()) as overdue_count,
        SUM(gross_amount) FILTER (WHERE status IN (...) AND due_date < NOW()) as overdue_amount
      FROM base_requests
    ),
    by_status AS (
      SELECT 
        jsonb_object_agg(status, row_to_json(s)) as status_data
      FROM (
        SELECT status, COUNT(*) as count, SUM(gross_amount) as amount
        FROM base_requests
        GROUP BY status
      ) s
    ),
    by_type AS (
      SELECT 
        jsonb_object_agg(request_type, count) as type_data
      FROM (
        SELECT request_type, COUNT(*) as count
        FROM base_requests
        GROUP BY request_type
      ) t
    ),
    top_suppliers AS (
      SELECT json_agg(row_to_json(s)) as supplier_data
      FROM (
        SELECT supplier_name, COUNT(*) as count, SUM(gross_amount) as total_amount
        FROM base_requests
        WHERE supplier_name IS NOT NULL
        GROUP BY supplier_name
        ORDER BY total_amount DESC
        LIMIT 10
      ) s
    )
    SELECT 
      a.*, 
      bs.status_data,
      bt.type_data,
      ts.supplier_data
    FROM aggregated a
    CROSS JOIN by_status bs
    CROSS JOIN by_type bt
    CROSS JOIN top_suppliers ts;
  `;
  
  // Queries separadas apenas para dados específicos (schedules, budget)
  const [paymentMethodData, budgetData] = await Promise.all([
    // Buscar payment methods apenas se necessário
    canViewAllRequests ? prisma.paymentSchedule.groupBy({...}) : Promise.resolve([]),
    // Buscar dados de orçamento
    canViewAllRequests ? this.getBudgetMetrics() : Promise.resolve(null)
  ]);
  
  return this.formatMetricsResponse(result[0], paymentMethodData, budgetData);
}
```

#### Solução 3: Cache com Redis/Memory
```typescript
import NodeCache from 'node-cache';

const metricsCache = new NodeCache({ 
  stdTTL: 60, // 60 segundos
  checkperiod: 120 
});

static async getDashboardMetrics(filters: DashboardFiltersInput, userId?: string, canViewAllRequests?: boolean) {
  const cacheKey = `metrics:${JSON.stringify({ filters, userId, canViewAllRequests })}`;
  
  // Tentar buscar do cache
  const cached = metricsCache.get(cacheKey);
  if (cached) {
    logger.info('📦 Métricas retornadas do cache');
    return cached;
  }
  
  // Buscar do banco
  const metrics = await this.computeDashboardMetrics(filters, userId, canViewAllRequests);
  
  // Salvar no cache
  metricsCache.set(cacheKey, metrics);
  
  return metrics;
}
```

### PRIORIDADE 2: Adicionar Índices Compostos Críticos

```prisma
model PaymentRequest {
  // ... campos existentes

  @@index([status, dueDate])  // Para queries de overdue/due soon
  @@index([status, createdAt]) // Para queries de timeline
  @@index([requesterId, status, createdAt]) // Para filtros combinados
}

model PaymentSchedule {
  // ... campos existentes

  @@index([requestId, status]) // Para buscar schedules por request
  @@index([status, scheduledDate]) // Para previsão de caixa
  @@index([scheduledDate, status]) // Alternativa (testar qual é mais eficiente)
}
```

**Aplicar migration:**
```bash
npx prisma migrate dev --name add_performance_indexes
```

### PRIORIDADE 3: Otimizar listPaymentRequests

#### Problema: Cache não está funcionando corretamente
O código já tem lógica de cache (linhas 465-480), mas ainda vejo requisições duplicadas nos logs.

#### Solução:
```typescript
// Implementar cache adequado
import { LRUCache } from 'lru-cache';

const requestsCache = new LRUCache<string, any>({
  max: 100, // 100 combinações de filtros
  ttl: 30000, // 30 segundos
  updateAgeOnGet: true
});

static async listPaymentRequests(filters: ListPaymentRequestsInput, userId?: string, canViewAllRequests?: boolean) {
  const cacheKey = JSON.stringify({ filters, userId, canViewAllRequests });
  
  // Buscar do cache
  const cached = requestsCache.get(cacheKey);
  if (cached) {
    logger.info('📦 Requests retornadas do cache', { page: filters.page });
    return cached;
  }
  
  // ... resto da lógica
  
  const result = { data: mappedRequests, pagination };
  requestsCache.set(cacheKey, result);
  
  return result;
}
```

### PRIORIDADE 4: Otimizar Queries de Previsão de Caixa

As queries de next7Days e next30Days fazem join complexo:

```typescript
// ANTES (lento):
prisma.paymentRequest.aggregate({
  where: {
    schedules: {
      some: {
        scheduledDate: { gte: now, lte: next7Days }
      }
    }
  },
  _sum: { grossAmount: true }
})

// DEPOIS (rápido):
const cashFlowData = await prisma.$queryRaw<any>`
  SELECT 
    SUM(CASE WHEN ps.scheduled_date BETWEEN NOW() AND NOW() + INTERVAL '7 days' 
        THEN pr.gross_amount ELSE 0 END) as next_7_days,
    SUM(CASE WHEN ps.scheduled_date BETWEEN NOW() AND NOW() + INTERVAL '30 days' 
        THEN pr.gross_amount ELSE 0 END) as next_30_days,
    SUM(CASE WHEN pr.due_date < NOW() AND pr.status IN (...) 
        THEN pr.gross_amount ELSE 0 END) as overdue,
    SUM(CASE WHEN pr.due_date BETWEEN NOW() AND NOW() + INTERVAL '7 days' 
        THEN pr.gross_amount ELSE 0 END) as due_soon
  FROM payment_requests pr
  LEFT JOIN payment_schedules ps ON ps.request_id = pr.id
  WHERE pr.status IN ('SCHEDULED', 'AWAITING_SCHEDULING')
`;
```

### PRIORIDADE 5: Implementar Debounce no Frontend

Se múltiplas requisições idênticas estão sendo feitas, adicionar debounce:

```typescript
// frontend - DashboardPage.tsx
import { useMemo } from 'react';
import debounce from 'lodash/debounce';

const debouncedFetchMetrics = useMemo(
  () => debounce(async (filters) => {
    const response = await api.get('/japfinance/dashboard/metrics', { params: filters });
    setMetrics(response.data);
  }, 300),
  []
);

useEffect(() => {
  debouncedFetchMetrics(filters);
}, [filters]);
```

## 📈 Resultados Esperados

| Endpoint | Antes | Depois | Melhoria |
|----------|-------|--------|----------|
| `/dashboard/metrics` | 4-6s | < 500ms | **88-92%** |
| `/requests` | ~2s | < 300ms | **85%** |
| `/dashboard/timeline` | ~2s | < 400ms | **80%** |

## 🚀 Plano de Implementação

### Fase 1 (Quick Wins - 1-2 horas)
1. ✅ Adicionar índices compostos no schema
2. ✅ Implementar cache em memória (NodeCache)
3. ✅ Adicionar debounce no frontend

### Fase 2 (Otimizações Médias - 3-4 horas)
4. ✅ Consolidar queries em getDashboardMetrics usando raw SQL
5. ✅ Otimizar queries de previsão de caixa
6. ✅ Separar busca de processingTimeData

### Fase 3 (Soluções Avançadas - 1 dia)
7. ✅ Implementar views materializadas
8. ✅ Configurar refresh automático
9. ✅ Migrar cache para Redis (produção)

## 🔍 Monitoramento

Adicionar logs de performance:

```typescript
const startTime = Date.now();
const metrics = await JAPFinanceService.getDashboardMetrics(filters, userId, canViewAllRequests);
const duration = Date.now() - startTime;

logger.info('⏱️ Dashboard metrics performance', {
  duration: `${duration}ms`,
  cached: duration < 100,
  filtersCount: Object.keys(filters).length
});

if (duration > 1000) {
  logger.warn('⚠️ Slow dashboard metrics query', { duration, filters });
}
```

## 📝 Notas Técnicas

### Por que a transação está lenta?
- Transações no PostgreSQL bloqueiam recursos
- 20+ queries sequenciais = 20x overhead de comunicação
- Prisma serializa/deserializa cada resultado
- Sem possibilidade de paralelização

### Por que Raw SQL é mais rápido?
- Uma única viagem ao banco de dados
- PostgreSQL otimiza a query inteira
- Uso de CTEs (Common Table Expressions) é eficiente
- Menos overhead de serialização

### Cache Strategy
- **TTL 60s**: Métricas podem ter pequeno atraso
- **LRU Cache**: Mantém queries mais usadas
- **Invalidação**: Ao criar/atualizar payment request
- **Redis**: Para ambiente com múltiplas instâncias

## ⚠️ Avisos

1. **Teste as migrations** em desenvolvimento primeiro
2. **Monitore o uso de memória** com cache ativo
3. **Ajuste TTL** conforme necessidade do negócio
4. **Use EXPLAIN ANALYZE** para validar índices:
```sql
EXPLAIN ANALYZE 
SELECT * FROM payment_requests 
WHERE status = 'SCHEDULED' AND due_date < NOW();
```

