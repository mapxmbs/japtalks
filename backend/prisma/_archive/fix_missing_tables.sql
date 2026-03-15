-- ============================================================================
-- FIX: Adicionar estruturas faltantes no banco de dados
-- Data: 2026-01-07
-- Problema: Coluna is_batch_request e tabela payment_request_items não existem
-- ============================================================================

-- ============================================================================
-- PARTE 1: Adicionar coluna is_batch_request na tabela payment_requests
-- ============================================================================

-- Verificar e adicionar coluna is_batch_request
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payment_requests' 
    AND column_name = 'is_batch_request'
  ) THEN
    ALTER TABLE payment_requests 
    ADD COLUMN is_batch_request BOOLEAN NOT NULL DEFAULT false;
    
    COMMENT ON COLUMN payment_requests.is_batch_request IS 'Indica se a solicitação contém múltiplos itens em lote';
    
    RAISE NOTICE 'Coluna is_batch_request adicionada com sucesso';
  ELSE
    RAISE NOTICE 'Coluna is_batch_request já existe';
  END IF;
END $$;

-- ============================================================================
-- PARTE 2: Criar tabela payment_request_items
-- ============================================================================

-- Criar tabela payment_request_items se não existir
CREATE TABLE IF NOT EXISTS payment_request_items (
  id TEXT NOT NULL DEFAULT (gen_random_uuid())::text,
  payment_request_id TEXT NOT NULL,
  item VARCHAR(200) NOT NULL,
  item_id TEXT,
  item_code VARCHAR(50),
  item_category VARCHAR(100),
  amount DECIMAL(14,2) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT payment_request_items_pkey PRIMARY KEY (id)
);

-- ============================================================================
-- PARTE 3: Criar índices
-- ============================================================================

CREATE INDEX IF NOT EXISTS payment_request_items_payment_request_id_idx 
ON payment_request_items(payment_request_id);

CREATE INDEX IF NOT EXISTS payment_request_items_item_id_idx 
ON payment_request_items(item_id);

-- ============================================================================
-- PARTE 4: Criar foreign keys
-- ============================================================================

-- Foreign key para payment_requests
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE table_name = 'payment_request_items'
    AND constraint_name = 'payment_request_items_payment_request_id_fkey'
  ) THEN
    ALTER TABLE payment_request_items
    ADD CONSTRAINT payment_request_items_payment_request_id_fkey
    FOREIGN KEY (payment_request_id)
    REFERENCES payment_requests(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE;
    
    RAISE NOTICE 'Foreign key payment_request_items_payment_request_id_fkey criada';
  ELSE
    RAISE NOTICE 'Foreign key payment_request_items_payment_request_id_fkey já existe';
  END IF;
END $$;

-- Foreign key para expense_items
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE table_name = 'payment_request_items'
    AND constraint_name = 'payment_request_items_item_id_fkey'
  ) THEN
    ALTER TABLE payment_request_items
    ADD CONSTRAINT payment_request_items_item_id_fkey
    FOREIGN KEY (item_id)
    REFERENCES expense_items(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE;
    
    RAISE NOTICE 'Foreign key payment_request_items_item_id_fkey criada';
  ELSE
    RAISE NOTICE 'Foreign key payment_request_items_item_id_fkey já existe';
  END IF;
END $$;

-- ============================================================================
-- PARTE 5: Adicionar comentários
-- ============================================================================

COMMENT ON TABLE payment_request_items IS 'Armazena os itens individuais de solicitações de pagamento em lote';
COMMENT ON COLUMN payment_request_items.payment_request_id IS 'Referência à solicitação de pagamento';
COMMENT ON COLUMN payment_request_items.item IS 'Nome do item';
COMMENT ON COLUMN payment_request_items.item_id IS 'Referência ao item cadastrado (opcional)';
COMMENT ON COLUMN payment_request_items.item_code IS 'Código do item';
COMMENT ON COLUMN payment_request_items.item_category IS 'Categoria do item';
COMMENT ON COLUMN payment_request_items.amount IS 'Valor gasto neste item específico';

-- ============================================================================
-- VERIFICAÇÃO FINAL
-- ============================================================================

-- Verificar se tudo foi criado corretamente
DO $$
DECLARE
  column_exists BOOLEAN;
  table_exists BOOLEAN;
  fk1_exists BOOLEAN;
  fk2_exists BOOLEAN;
BEGIN
  -- Verificar coluna
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payment_requests' 
    AND column_name = 'is_batch_request'
  ) INTO column_exists;
  
  -- Verificar tabela
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'payment_request_items'
  ) INTO table_exists;
  
  -- Verificar foreign keys
  SELECT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE table_name = 'payment_request_items'
    AND constraint_name = 'payment_request_items_payment_request_id_fkey'
  ) INTO fk1_exists;
  
  SELECT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE table_name = 'payment_request_items'
    AND constraint_name = 'payment_request_items_item_id_fkey'
  ) INTO fk2_exists;
  
  -- Relatório
  RAISE NOTICE '========================================';
  RAISE NOTICE 'VERIFICAÇÃO FINAL:';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Coluna is_batch_request: %', CASE WHEN column_exists THEN '✅ OK' ELSE '❌ FALTANDO' END;
  RAISE NOTICE 'Tabela payment_request_items: %', CASE WHEN table_exists THEN '✅ OK' ELSE '❌ FALTANDO' END;
  RAISE NOTICE 'FK payment_request_id: %', CASE WHEN fk1_exists THEN '✅ OK' ELSE '❌ FALTANDO' END;
  RAISE NOTICE 'FK item_id: %', CASE WHEN fk2_exists THEN '✅ OK' ELSE '❌ FALTANDO' END;
  RAISE NOTICE '========================================';
  
  IF column_exists AND table_exists AND fk1_exists AND fk2_exists THEN
    RAISE NOTICE '✅ TODAS AS ESTRUTURAS FORAM CRIADAS COM SUCESSO!';
  ELSE
    RAISE WARNING '⚠️ ALGUMAS ESTRUTURAS AINDA ESTÃO FALTANDO. VERIFIQUE OS ERROS ACIMA.';
  END IF;
END $$;


