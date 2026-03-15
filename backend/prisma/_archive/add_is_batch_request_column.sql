-- Migration: Adicionar coluna is_batch_request e tabela payment_request_items
-- Data: 2026-01-07
-- Problema: A coluna is_batch_request e a tabela payment_request_items não existem no banco de dados

-- ===== PARTE 1: Adicionar coluna is_batch_request =====
ALTER TABLE payment_requests 
ADD COLUMN IF NOT EXISTS is_batch_request BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN payment_requests.is_batch_request IS 'Indica se a solicitação contém múltiplos itens em lote';

-- ===== PARTE 2: Criar tabela payment_request_items =====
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

-- Criar índices
CREATE INDEX IF NOT EXISTS idx_payment_request_items_payment_request_id 
ON payment_request_items(payment_request_id);

CREATE INDEX IF NOT EXISTS idx_payment_request_items_item_id 
ON payment_request_items(item_id);

-- Criar foreign keys (verificar se não existem antes)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'payment_request_items_payment_request_id_fkey'
  ) THEN
    ALTER TABLE payment_request_items
    ADD CONSTRAINT payment_request_items_payment_request_id_fkey
    FOREIGN KEY (payment_request_id)
    REFERENCES payment_requests(id)
    ON DELETE CASCADE;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'payment_request_items_item_id_fkey'
  ) THEN
    ALTER TABLE payment_request_items
    ADD CONSTRAINT payment_request_items_item_id_fkey
    FOREIGN KEY (item_id)
    REFERENCES expense_items(id)
    ON DELETE SET NULL;
  END IF;
END $$;

-- Comentários
COMMENT ON TABLE payment_request_items IS 'Armazena os itens individuais de solicitações de pagamento em lote';
COMMENT ON COLUMN payment_request_items.payment_request_id IS 'Referência à solicitação de pagamento';
COMMENT ON COLUMN payment_request_items.item IS 'Nome do item';
COMMENT ON COLUMN payment_request_items.item_id IS 'Referência ao item cadastrado (opcional)';
COMMENT ON COLUMN payment_request_items.item_code IS 'Código do item';
COMMENT ON COLUMN payment_request_items.item_category IS 'Categoria do item';
COMMENT ON COLUMN payment_request_items.amount IS 'Valor gasto neste item específico';

