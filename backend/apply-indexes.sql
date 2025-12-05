-- Script SQL para aplicar índices de performance
-- Execute este script no seu banco de dados Supabase
-- 
-- IMPORTANTE: Este script usa CREATE INDEX (não CONCURRENTLY) para funcionar em transações
-- Se a tabela estiver em uso, pode haver bloqueio temporário (normalmente < 1 segundo por índice)
-- Para produção com tabelas grandes, use apply-indexes-concurrent.sql

-- Índices para ordenação (melhoram queries ORDER BY)
CREATE INDEX IF NOT EXISTS payment_requests_gross_amount_idx 
  ON payment_requests(gross_amount);

CREATE INDEX IF NOT EXISTS payment_requests_supplier_name_idx 
  ON payment_requests(supplier_name);

CREATE INDEX IF NOT EXISTS payment_requests_created_at_idx 
  ON payment_requests(created_at);

-- Índices compostos para queries mais comuns (requester + ordenação)
CREATE INDEX IF NOT EXISTS payment_requests_requester_created_idx 
  ON payment_requests(requester_id, created_at DESC);

CREATE INDEX IF NOT EXISTS payment_requests_requester_amount_idx 
  ON payment_requests(requester_id, gross_amount);

-- Índice composto para filtro + ordenação por status
CREATE INDEX IF NOT EXISTS payment_requests_requester_status_created_idx 
  ON payment_requests(requester_id, status, created_at DESC);

-- Verificar índices criados
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'payment_requests'
ORDER BY indexname;

