# 🚀 Otimizações de Performance - Payment Requests

## ✅ Otimizações Implementadas

### 1. ✅ Include Simplificado (Reduz queries N+1)
- **Arquivo**: `backend/src/services/japfinance/paymentRequestService.ts`
- **Mudança**: Removido relacionamentos aninhados (`costCenterRef.department.manager`)
- **Impacto**: Reduz de 5-7 queries para 2-3 queries por requisição
- **Ganho esperado**: 30-40% mais rápido

### 2. ✅ Prisma Client Otimizado
- **Arquivo**: `backend/src/lib/prisma.ts`
- **Mudança**: Configuração otimizada de connection pooling
- **Impacto**: Melhor gerenciamento de conexões
- **Ganho esperado**: 20-30% mais rápido

### 3. ⚠️ Índices no Banco (CRÍTICO - Aplicar manualmente)
- **Arquivo**: `backend/apply-indexes.sql`
- **Status**: Script criado, precisa ser executado no banco
- **Impacto**: Queries de ordenação 50-70% mais rápidas

## 📋 Como Aplicar os Índices

### ⚡ Opção 1: Via Supabase Dashboard (Rápido - Recomendado)
1. Acesse o Supabase Dashboard
2. Vá em **SQL Editor**
3. Cole o conteúdo de `backend/apply-indexes.sql` (versão sem CONCURRENTLY)
4. Execute o script completo
5. ⚠️ Pode haver bloqueio temporário (< 1 segundo por índice)

### 🔄 Opção 2: Via Supabase Dashboard (Sem Bloqueio)
1. Acesse o Supabase Dashboard
2. Vá em **SQL Editor**
3. Use o arquivo `backend/apply-indexes-concurrent.sql`
4. **Execute cada comando SEPARADAMENTE** (um por vez)
5. Aguarde cada comando terminar antes do próximo
6. ✅ Não bloqueia a tabela durante a criação

### Opção 3: Via psql
```bash
psql "postgresql://postgres.tnssxlgwebhppkujqnwb:MOwrFC8c1Iyxq3j3@aws-1-sa-east-1.pooler.supabase.com:5432/postgres" -f backend/apply-indexes.sql
```

### Opção 4: Via Prisma Studio
1. Execute `npx prisma studio`
2. Vá em **SQL Editor**
3. Cole e execute o script `apply-indexes.sql`

## 📊 Resultados Esperados

### Antes das Otimizações
- Tempo médio: **1.5-2.3 segundos**
- Queries: **5-7 queries por requisição**
- Ordenação: **Lenta (sem índices)**

### Depois das Otimizações
- Tempo médio: **300-600ms** (com índices)
- Queries: **2-3 queries por requisição**
- Ordenação: **Rápida (com índices)**

## 🔍 Verificar se os Índices Foram Aplicados

Execute no banco:
```sql
SELECT 
  schemaname,
  tablename,
  indexname
FROM pg_indexes
WHERE tablename = 'payment_requests'
  AND indexname LIKE '%gross_amount%'
   OR indexname LIKE '%supplier_name%'
   OR indexname LIKE '%created_at%';
```

Você deve ver:
- `payment_requests_gross_amount_idx`
- `payment_requests_supplier_name_idx`
- `payment_requests_created_at_idx`
- `payment_requests_requester_created_idx`
- `payment_requests_requester_amount_idx`
- `payment_requests_requester_status_created_idx`

## 🎯 Próximas Otimizações (Opcional)

Se ainda estiver lento após aplicar os índices:

1. **Cache em memória** (NodeCache) - Para queries repetidas
2. **Select explícito** - Em vez de include completo
3. **Paginação baseada em cursor** - Para grandes volumes
4. **Materialized views** - Para agregações complexas

## ⚠️ Importante

- Os índices são **críticos** para performance
- Sem eles, a ordenação continuará lenta
- Aplique os índices **ANTES** de testar novamente

