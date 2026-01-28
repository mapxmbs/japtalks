-- Índices pg_trgm/GIN para otimizar buscas ILIKE (contains/insensitive) no JAPPay
-- 
-- PRÉ-REQUISITO: Habilitar extensão pg_trgm
-- Execute primeiro (se ainda não habilitada):
-- CREATE EXTENSION IF NOT EXISTS pg_trgm;
--
-- IMPORTANTE: Execute CONCURRENTLY em produção (um por vez) ou sem CONCURRENTLY em dev/manutenção
-- Aguarde cada comando terminar antes de executar o próximo

-- Habilitar extensão pg_trgm (necessária para índices GIN trigram)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 1. supplier_name (usado na busca geral e em filtro específico)
CREATE INDEX IF NOT EXISTS payment_requests_supplier_name_trgm_idx 
  ON payment_requests USING gin (supplier_name gin_trgm_ops);

-- 2. document_number (usado na busca geral)
CREATE INDEX IF NOT EXISTS payment_requests_document_number_trgm_idx 
  ON payment_requests USING gin (document_number gin_trgm_ops);

-- 3. description (usado na busca geral)
CREATE INDEX IF NOT EXISTS payment_requests_description_trgm_idx 
  ON payment_requests USING gin (description gin_trgm_ops);

-- 4. cost_center (usado na busca geral e em filtro específico)
CREATE INDEX IF NOT EXISTS payment_requests_cost_center_trgm_idx 
  ON payment_requests USING gin (cost_center gin_trgm_ops);

-- 5. item (usado na busca geral - campo de descrição do item)
CREATE INDEX IF NOT EXISTS payment_requests_item_trgm_idx 
  ON payment_requests USING gin (item gin_trgm_ops);

-- 6. item_category (usado na busca geral)
CREATE INDEX IF NOT EXISTS payment_requests_item_category_trgm_idx 
  ON payment_requests USING gin (item_category gin_trgm_ops);

-- 7. beneficiary_name (usado na busca geral)
CREATE INDEX IF NOT EXISTS payment_requests_beneficiary_name_trgm_idx 
  ON payment_requests USING gin (beneficiary_name gin_trgm_ops);

-- 8. supplier_cnpj (usado na busca geral com normalização)
CREATE INDEX IF NOT EXISTS payment_requests_supplier_cnpj_trgm_idx 
  ON payment_requests USING gin (supplier_cnpj gin_trgm_ops);

-- Verificar índices criados
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'payment_requests'
  AND indexname LIKE '%trgm%'
ORDER BY indexname;

-- Para executar sem CONCURRENTLY (dev/manutenção com bloqueio breve):
-- Remova "CONCURRENTLY" de cada comando CREATE INDEX
