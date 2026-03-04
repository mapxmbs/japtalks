# Índices do Banco de Dados - JAPHub

Este documento descreve os **scripts de índices** versionados no repositório, que são a **fonte de verdade** para índices de performance do sistema.

> **IMPORTANTE**: Índices criados manualmente no banco **não são** automaticamente versionados. Todo índice deve existir em um dos arquivos abaixo para ser considerado "oficial".

## Arquivos de Índices

| Arquivo | Uso | Descrição |
|---------|-----|-----------|
| `apply-indexes.sql` | Dev/Geral | Índices básicos do sistema (tabelas principais) |
| `apply-indexes-concurrent.sql` | **Produção** | Índices com `CONCURRENTLY` (não bloqueia tabela) |
| `apply-indexes-jappay-search.sql` | JAPPay | Busca textual com `pg_trgm` (trigram) |
| `apply-indexes-jappay-optimized.sql` | JAPPay | Índices otimizados para filtros do JAPPay |
| `apply-indexes-jappay-all-at-once.sql` | Dev | Todos índices JAPPay de uma vez (pode bloquear ~30s) |
| `apply-indexes-jappay-dev.sql` | Dev | Índices JAPPay sem `CONCURRENTLY` |

## Quando Usar Cada Arquivo

### Ambiente de Desenvolvimento

```sql
-- 1. Índices básicos
-- Abra: backend/apply-indexes.sql
-- Cole no Supabase SQL Editor e execute

-- 2. Índices do JAPPay (todos de uma vez)
-- Abra: backend/apply-indexes-jappay-dev.sql ou apply-indexes-jappay-all-at-once.sql
-- Cole no Supabase SQL Editor e execute
```

### Ambiente de Produção (CUIDADO)

Em produção, use **sempre** os scripts com `CONCURRENTLY` e execute **um comando por vez** para evitar bloqueios:

```sql
-- 1. Abra: backend/apply-indexes-concurrent.sql
-- 2. Execute UM comando por vez no Supabase SQL Editor
-- 3. Aguarde cada índice ser criado antes de executar o próximo
```

### Busca Textual (pg_trgm)

Se precisar de busca "fuzzy" por nome de fornecedor/descrição:

```sql
-- 1. Primeiro, habilite a extensão (uma vez):
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Abra: backend/apply-indexes-jappay-search.sql
-- 3. Execute no Supabase SQL Editor
```

## Resumo dos Índices por Tabela

### `payment_requests`

| Índice | Colunas | Uso Principal |
|--------|---------|---------------|
| `idx_payment_requests_status` | `status` | Filtros por status |
| `idx_payment_requests_requester` | `requester_id` | Minhas solicitações |
| `idx_payment_requests_due_date` | `due_date` | Ordenação por vencimento |
| `idx_payment_requests_cost_center` | `cost_center_id` | Filtro por centro de custo |
| `payment_requests_status_due_date_idx` | `(status, due_date)` | Contas a Pagar |
| `payment_requests_status_created_idx` | `(status, created_at)` | Listagens com status |
| `payment_requests_department_status_idx` | `(department_id, status)` | Dashboards |
| `payment_requests_payment_method_idx` | `payment_method` | Excluir CARD |

### `payment_schedules`

| Índice | Colunas | Uso Principal |
|--------|---------|---------------|
| `idx_payment_schedules_status` | `status` | Filtros de agendamento |
| `payment_schedules_request_id_idx` | `(request_id, created_at)` | Detalhes de solicitação |

### `payment_installments`

| Índice | Colunas | Uso Principal |
|--------|---------|---------------|
| `payment_installments_paid_at_idx` | `(payment_request_id, paid_at)` | Parcelas pagas/pendentes |

### `cost_centers` / `expense_items`

| Índice | Colunas | Uso Principal |
|--------|---------|---------------|
| `idx_cost_centers_department` | `department_id` | Lookup por departamento |
| `idx_expense_items_cost_center` | `cost_center_id` | Itens por centro de custo |

## Verificar Índices Existentes

Execute no Supabase SQL Editor para ver índices criados:

```sql
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```

## Fluxo de Criação de Novo Índice

1. **Identifique** a query lenta (EXPLAIN ANALYZE)
2. **Crie** o índice no arquivo `.sql` apropriado (dev ou concurrent)
3. **Teste** em dev primeiro
4. **Aplique** em produção usando `CONCURRENTLY` (um por vez)
5. **Documente** neste arquivo

---

**Última atualização**: Janeiro 2026
