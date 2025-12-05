-- Script SQL para aplicar índices CONCURRENTLY (sem bloquear tabela)
-- Execute cada comando SEPARADAMENTE no Supabase SQL Editor
-- Não execute tudo de uma vez - cada CREATE INDEX CONCURRENTLY deve ser executado individualmente
--
-- IMPORTANTE: 
-- - Execute um comando por vez
-- - Aguarde cada comando terminar antes de executar o próximo
-- - Isso evita bloqueio da tabela durante a criação dos índices

-- 1. Índice para ordenação por valor
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_gross_amount_idx 
  ON payment_requests(gross_amount);

-- 2. Índice para ordenação por fornecedor
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_supplier_name_idx 
  ON payment_requests(supplier_name);

-- 3. Índice para ordenação por data de criação
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_created_at_idx 
  ON payment_requests(created_at);

-- 4. Índice composto: requester + data de criação
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_requester_created_idx 
  ON payment_requests(requester_id, created_at DESC);

-- 5. Índice composto: requester + valor
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_requester_amount_idx 
  ON payment_requests(requester_id, gross_amount);

-- 6. Índice composto: requester + status + data de criação
CREATE INDEX CONCURRENTLY IF NOT EXISTS payment_requests_requester_status_created_idx 
  ON payment_requests(requester_id, status, created_at DESC);

-- Verificar índices criados (execute após criar todos)
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'payment_requests'
  AND (indexname LIKE '%gross_amount%' 
    OR indexname LIKE '%supplier_name%'
    OR indexname LIKE '%created_at%'
    OR indexname LIKE '%requester%')
ORDER BY indexname;



