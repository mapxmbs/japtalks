# Otimizações de Performance do JAPPAY

**Primeira leva** de otimizações (endpoint `/summary`, modo modal, índices). Para a segunda leva (limites de relatório, paginação), ver `OTIMIZACOES_JAPPAY_V2.md`.

## Resumo
Implementadas otimizações focadas em reduzir tempo de carregamento de listagens e modais do JAPPAY, eliminando requisições redundantes e aplicando cache estratégico.

## Mudanças Implementadas

### 1. Backend: Endpoint de Resumo (`/api/japfinance/requests/summary`)
**Arquivo**: `backend/src/routes/japFinance.ts` e `backend/src/services/japfinance/paymentRequestService.ts`

- ✅ Criado novo endpoint que retorna contagens agregadas por status/aba
- ✅ Usa `groupBy` e `aggregate` do Prisma para performance
- ✅ Cache TTL de 30s via `requestsCache` (reutiliza infraestrutura existente)
- ✅ Mesma lógica de permissões/filtros do `listPaymentRequests`

**Benefício**: Frontend não precisa mais fazer loops paginados para calcular totais das abas.

### 2. Backend: Modo "Modal" para Detalhes
**Arquivo**: `backend/src/services/japfinance/paymentRequestService.ts` e `backend/src/routes/japFinance.ts`

- ✅ `getPaymentRequestById` agora aceita parâmetro `viewMode: 'full' | 'modal'`
- ✅ Modo `modal` usa `PAYMENT_REQUEST_LIST_INCLUDE` (mais leve)
- ✅ Modo `full` mantém `PAYMENT_REQUEST_INCLUDE` completo (para casos avançados)
- ✅ Rota aceita query param `?view=modal`

**Benefício**: Modais abrem mais rápido com payload menor (ainda inclui dados essenciais como attachments, schedules, installments).

### 3. Frontend: Remoção de Loops Paginados
**Arquivos**: 
- `japfinance-app/src/modules/jappay/pages/AccountsPayablePage.tsx`
- `japfinance-app/src/modules/jappay/pages/AccountsPaidPage.tsx`

- ✅ Removido `while(hasMore)` que buscava até 10k registros a cada mudança de filtro
- ✅ Agora usa `getRequestsSummary()` em paralelo com `listRequests()`
- ✅ Loop paginado mantido apenas em `fetchAllDataForReport()` (on-demand)

**Benefício**: Redução de ~10-100 requisições para 2 requisições (lista + resumo) por navegação.

### 4. Frontend: API Client Atualizada
**Arquivo**: `japfinance-app/src/services/japFinanceApi.ts`

- ✅ `getRequest()` agora aceita `viewMode` opcional
- ✅ Novo método `getRequestsSummary()` para buscar totais/contagens
- ✅ Tipagem completa para resposta do summary

### 5. Frontend: Modais Otimizados
**Arquivos**:
- `japfinance-app/src/components/requests/PaymentRequestDetailsModal.tsx`
- `japfinance-app/src/components/requests/PaymentRequestHistoryModal.tsx`

- ✅ Modais usam `viewMode: 'modal'` por padrão
- ✅ Anexos carregados de forma "lazy" (usa attachments do request, só busca API se necessário)
- ✅ Criado utilitário de cache em `japfinance-app/src/utils/requestCache.ts` (preparado para uso futuro)

**Benefício**: 
- Modal abre mais rápido (payload menor)
- Redução de 2 chamadas (getRequest + getFiles) para 1 chamada na maioria dos casos

### 6. Banco de Dados: Índices Adicionais
**Arquivos**:
- `backend/apply-indexes-jappay-optimized.sql` (CONCURRENTLY - produção)
- `backend/apply-indexes-jappay-dev.sql` (sem CONCURRENTLY - dev)

Índices criados para otimizar queries mais comuns:
- ✅ `status + due_date` (Contas a Pagar/Programação)
- ✅ `status + created_at` (Listagens com filtro de status)
- ✅ `department_id + created_at` (Filtros por departamento)
- ✅ `department_id + status` (Dashboards)
- ✅ `payment_method` (Exclusão de CARD)
- ✅ `cost_center_id` (Análises de centro de custo)
- ✅ `payment_installments(payment_request_id, paid_at)` (Filtros "em andamento")
- ✅ `payment_schedules(payment_request_id, created_at)` (Modais de detalhes)

**Execução**: Manual via painel do banco (Supabase SQL Editor ou equivalente)

## Impacto Esperado

### Antes
- **Contas a Pagar**: 10-100+ requisições por navegação (loop paginado)
- **Modal de Detalhes**: 2-3 requisições (getRequest + getFiles + possível duplicação)
- **Tempo de carregamento**: 2-5s em ambiente normal, 5-10s em picos

### Depois
- **Contas a Pagar**: 2 requisições (lista + resumo)
- **Modal de Detalhes**: 1 requisição (modo modal com attachments inclusos)
- **Tempo de carregamento esperado**: < 1s consistente

## Como Testar

### 1. Backend
```bash
cd backend
npm run dev
```

### 2. Frontend
```bash
cd japfinance-app
npm run dev
```

### 3. Testar Fluxos
1. **Contas a Pagar**:
   - Abrir página
   - Trocar entre abas (Pendente/Concluído)
   - Aplicar filtros
   - Verificar no Network tab: deve ter apenas 2 chamadas principais

2. **Modal de Detalhes**:
   - Clicar em qualquer solicitação
   - Modal deve abrir rapidamente
   - Verificar no Network tab: apenas 1 chamada `/api/japfinance/requests/:id?view=modal`

3. **Relatórios**:
   - Clicar em "Gerar Relatório"
   - Agora sim deve fazer loop paginado (comportamento esperado)

### 4. Aplicar Índices (Manual)
1. Acesse o painel do banco (Supabase SQL Editor)
2. **Produção**: Use `backend/apply-indexes-jappay-optimized.sql` (execute um comando por vez)
3. **Dev**: Use `backend/apply-indexes-jappay-dev.sql` (pode executar tudo de uma vez)

## Compatibilidade
- ✅ Mantém retrocompatibilidade total
- ✅ Modo `full` ainda disponível para casos que precisam
- ✅ Fallbacks implementados para erros
- ✅ Cache com TTL curto (30s) evita dados desatualizados

## Próximos Passos (Opcional)
1. Implementar cache no frontend usando `requestCache.ts` para evitar requisições duplicadas entre modais
2. Migrar geração de relatórios para backend (endpoint dedicado)
3. Implementar paginação server-side no ReportGenerator
4. Adicionar métricas de performance (tempo de resposta) no backend

## Rollback
Se necessário reverter:
```bash
git checkout main
git branch -D feature/otimizar-performance-jappay
```

Os índices podem ser removidos com:
```sql
DROP INDEX IF EXISTS payment_requests_status_due_date_idx;
DROP INDEX IF EXISTS payment_requests_status_created_idx;
-- ... etc
```
