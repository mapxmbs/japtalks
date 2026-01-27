-- Índices adicionais para otimização do JAPPAY
-- Execute CONCURRENTLY em produção (um por vez) ou sem CONCURRENTLY em dev/manutenção
-- 
-- IMPORTANTE: Se usar CONCURRENTLY, execute cada comando SEPARADAMENTE
-- Aguarde cada comando terminar antes de executar o próximo

-- Índices compostos para filtros mais comuns do JAPPAY

-- 1. Status + Due Date (usado em Contas a Pagar/Programação)
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_status_due_date_idx 
  ON payment_requests(status, due_date);

-- 2. Status + Created At (usado em listagens com filtro de status)
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_status_created_idx 
  ON payment_requests(status, created_at DESC);

-- 3. Department + Created At (usado em filtros por departamento)
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_department_created_idx 
  ON payment_requests(department_id, created_at DESC);

-- 4. Department + Status (usado em dashboards e filtros combinados)
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_department_status_idx 
  ON payment_requests(department_id, status);

-- 5. Payment Method (usado para excluir CARD das listagens)
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_payment_method_idx 
  ON payment_requests(payment_method);

-- 6. Cost Center ID (usado em análises de centro de custo)
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_cost_center_id_idx 
  ON payment_requests(cost_center_id);

-- 7. Índice para parcelas pagas (usado em filtros de "em andamento")
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_installments_paid_at_idx 
  ON payment_installments(payment_request_id, paid_at);

-- 8. Índice para schedules por request (usado em modais de detalhes)
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_schedules_request_id_idx 
  ON payment_schedules(payment_request_id, created_at DESC);

-- Verificar índices criados
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename IN ('payment_requests', 'payment_installments', 'payment_schedules')
  AND (indexname LIKE '%status%' 
    OR indexname LIKE '%due_date%'
    OR indexname LIKE '%department%'
    OR indexname LIKE '%payment_method%'
    OR indexname LIKE '%cost_center%'
    OR indexname LIKE '%paid_at%')
ORDER BY tablename, indexname;
