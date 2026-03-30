# 🚀 Instruções de Implementação das Otimizações

Guia para aplicar e validar as otimizações (cache, índices, métricas) em ambiente novo, ou para testar e fazer troubleshooting. O código já está no projeto; use este doc ao configurar outro ambiente ou ao investigar performance. Resumo em `RESUMO_OTIMIZACOES.md`.

## ✅ O Que Foi Implementado

1. **✅ Índices compostos no banco de dados** - Melhoram performance de queries complexas
2. **✅ Sistema de cache em memória** - Reduz carga no banco de dados
3. **✅ Função getDashboardMetrics otimizada** - Usa raw SQL e CTEs
4. **✅ Invalidação automática de cache** - Mantém dados atualizados
5. **✅ Logs de performance** - Monitora tempo de execução

## 📦 1. Instalar Dependências

Execute no diretório `backend`:

```bash
npm install node-cache
```

Ou se estiver usando yarn:

```bash
yarn add node-cache
```

## 🗄️ 2. Aplicar Migrations do Banco de Dados

Os novos índices foram adicionados ao schema.prisma. Para aplicá-los:

```bash
cd backend
npx prisma migrate dev --name add_performance_indexes
```

Isso criará uma migration com os seguintes índices:

### PaymentRequest
- `[status, dueDate]` - Para queries de overdue/due soon
- `[status, createdAt]` - Para queries de timeline
- `[requesterId, status, createdAt]` - Para filtros combinados

### PaymentSchedule
- `[requestId, status]` - Para buscar schedules por request
- `[status, scheduledDate]` - Para previsão de caixa
- `[scheduledDate]` - Para queries de data

**⚠️ IMPORTANTE:** Em produção, use:

```bash
npx prisma migrate deploy
```

## 🔧 3. Verificar Instalação

Após instalar as dependências e aplicar as migrations, reinicie o servidor:

```bash
npm run dev
# ou
yarn dev
```

Você deve ver no console:

```
✅ Sistema de cache inicializado
```

## 📊 4. Monitorar Performance

### Logs de Cache

Os logs agora mostrarão quando o cache está sendo usado:

```
📦 Cache hit - Retornando dados do cache
🔍 Cache miss - Executando query no banco
⏱️ Query executada em 350ms
✅ Dashboard metrics otimizado concluído (350ms, 3 queries)
```

### Alertas de Performance

Se uma query ainda estiver lenta (>1s), você verá:

```
⚠️ Dashboard metrics ainda lento { duration: '1200ms' }
```

## 🎯 5. Resultados Esperados

| Endpoint | Antes | Depois | Melhoria |
|----------|-------|--------|----------|
| `/dashboard/metrics` | 4-6s | < 500ms | **88-92%** |
| `/requests` | ~2s | < 300ms | **85%** |
| `/dashboard/timeline` | ~2s | < 400ms | **80%** |

### Primeira Requisição (Cache Miss)
- **Métricas:** ~300-500ms
- **Requests:** ~200-300ms
- **Timeline:** ~300-400ms

### Requisições Subsequentes (Cache Hit)
- **Métricas:** < 50ms
- **Requests:** < 30ms
- **Timeline:** < 50ms

## 🔍 6. Testar as Otimizações

### Teste 1: Dashboard Metrics

```bash
# Primeira requisição (sem cache)
curl -X GET "http://localhost:3001/api/japfinance/dashboard/metrics" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Segunda requisição (com cache - deve ser muito mais rápida)
curl -X GET "http://localhost:3001/api/japfinance/dashboard/metrics" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Observe os logs para ver:
- Primeira: `🔍 Cache miss` → `⏱️ Query executada em XXXms`
- Segunda: `📦 Cache hit`

### Teste 2: Invalidação de Cache

```bash
# 1. Fazer requisição para popular cache
curl -X GET "http://localhost:3001/api/japfinance/dashboard/metrics" \
  -H "Authorization: Bearer YOUR_TOKEN"

# 2. Criar nova payment request (invalida cache)
curl -X POST "http://localhost:3001/api/japfinance/requests" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "requestType": "PAYMENT", ... }'

# 3. Buscar métricas novamente (deve executar query)
curl -X GET "http://localhost:3001/api/japfinance/dashboard/metrics" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Você verá:
```
🗑️ Todos os caches de payment requests invalidados
🔍 Cache miss - executando query
```

### Teste 3: Verificar Índices no PostgreSQL

```sql
-- Conectar ao banco e executar:
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('payment_requests', 'payment_schedules')
ORDER BY tablename, indexname;
```

Você deve ver os novos índices listados.

## 🐛 7. Troubleshooting

### Erro: "Cannot find module 'node-cache'"

```bash
cd backend
npm install node-cache
```

### Erro: "Migration failed"

```bash
# Resetar migrations (apenas em desenvolvimento!)
npx prisma migrate reset

# Recriar migrations
npx prisma migrate dev
```

### Cache não está funcionando

Verifique os logs para:
```
✅ Sistema de cache inicializado
```

Se não aparecer, verifique se o arquivo `backend/src/utils/cache.ts` foi criado corretamente.

### Performance ainda está ruim

1. **Verifique se os índices foram criados:**
   ```sql
   SELECT * FROM pg_indexes WHERE tablename = 'payment_requests';
   ```

2. **Analise a query com EXPLAIN:**
   ```sql
   EXPLAIN ANALYZE 
   SELECT * FROM payment_requests 
   WHERE status = 'SCHEDULED' AND due_date < NOW();
   ```
   
   Deve mostrar "Index Scan" e não "Seq Scan"

3. **Verifique o tamanho do cache:**
   ```typescript
   // Adicionar temporariamente na rota
   console.log(getCacheStats());
   ```

## 📈 8. Monitoramento em Produção

### Estatísticas de Cache

Adicione um endpoint de health check:

```typescript
// backend/src/routes/health.ts
import { getCacheStats } from '../utils/cache';

router.get('/cache-stats', async (req, res) => {
  res.json(getCacheStats());
});
```

### Métricas Esperadas

- **Hit Rate:** > 80% após warmup
- **TTL:** 60s para métricas, 30s para listagens
- **Memória:** < 50MB para cache (monitorar com `process.memoryUsage()`)

## 🔄 9. Ajustes Opcionais

### Aumentar TTL do Cache

Se os dados não precisam ser tão atualizados:

```typescript
// backend/src/utils/cache.ts
export const metricsCache = new NodeCache({
  stdTTL: 120, // 2 minutos ao invés de 60 segundos
  // ...
});
```

### Migrar para Redis (Produção com múltiplas instâncias)

Se você tem múltiplas instâncias do backend, use Redis:

```bash
npm install redis
```

```typescript
// backend/src/utils/redisCache.ts
import { createClient } from 'redis';

const redisClient = createClient({
  url: process.env.REDIS_URL
});

await redisClient.connect();

export async function withRedisCache<T>(
  key: string,
  fn: () => Promise<T>,
  ttl: number = 60
): Promise<T> {
  const cached = await redisClient.get(key);
  if (cached) {
    return JSON.parse(cached);
  }
  
  const result = await fn();
  await redisClient.setEx(key, ttl, JSON.stringify(result));
  
  return result;
}
```

## ✨ 10. Próximos Passos (Opcional)

Para otimizações ainda mais avançadas:

1. **Views Materializadas** - Para métricas históricas
2. **Paginação Cursor-based** - Melhor que offset/limit
3. **GraphQL DataLoader** - Batch queries automaticamente
4. **Database Read Replicas** - Distribuir carga de leitura
5. **CDN para Assets** - Reduzir carga no backend

## 📝 Notas Importantes

- ✅ Cache é **thread-safe** (NodeCache)
- ✅ Cache é **invalidado automaticamente** ao criar/atualizar/deletar
- ✅ TTL garante que dados não ficam desatualizados por muito tempo
- ⚠️ Em produção com múltiplas instâncias, considere Redis
- ⚠️ Monitore uso de memória em produção

## 🆘 Suporte

Se encontrar problemas:

1. Verifique os logs do backend
2. Teste as queries diretamente no PostgreSQL
3. Use EXPLAIN ANALYZE para verificar uso de índices
4. Verifique estatísticas de cache com `getCacheStats()`

---

**Implementado em:** Dezembro 2025  
**Performance esperada:** 85-92% de melhoria  
**Compatível com:** PostgreSQL 12+, Node.js 16+

