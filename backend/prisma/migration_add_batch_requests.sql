-- Migration: Adicionar suporte para solicitações em lote (batch requests)
-- Data: 2026-01-06

-- 1. Adicionar coluna is_batch_request na tabela payment_requests
ALTER TABLE payment_requests 
ADD COLUMN IF NOT EXISTS is_batch_request BOOLEAN NOT NULL DEFAULT false;

-- 2. Criar tabela payment_request_items para armazenar itens de solicitações em lote
CREATE TABLE IF NOT EXISTS payment_request_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  payment_request_id TEXT NOT NULL,
  item VARCHAR(200) NOT NULL,
  item_id TEXT,
  item_code VARCHAR(50),
  item_category VARCHAR(100),
  amount DECIMAL(14, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  CONSTRAINT fk_payment_request 
    FOREIGN KEY (payment_request_id) 
    REFERENCES payment_requests(id) 
    ON DELETE CASCADE,
    
  CONSTRAINT fk_expense_item 
    FOREIGN KEY (item_id) 
    REFERENCES expense_items(id) 
    ON DELETE SET NULL
);

-- 3. Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_payment_request_items_payment_request_id 
  ON payment_request_items(payment_request_id);

CREATE INDEX IF NOT EXISTS idx_payment_request_items_item_id 
  ON payment_request_items(item_id);

-- 4. Adicionar comentários nas colunas para documentação
COMMENT ON COLUMN payment_requests.is_batch_request IS 'Indica se a solicitação contém múltiplos itens em lote';
COMMENT ON TABLE payment_request_items IS 'Armazena os itens individuais de solicitações de pagamento em lote';
COMMENT ON COLUMN payment_request_items.payment_request_id IS 'Referência à solicitação de pagamento';
COMMENT ON COLUMN payment_request_items.item IS 'Nome do item';
COMMENT ON COLUMN payment_request_items.item_id IS 'Referência ao item cadastrado (opcional)';
COMMENT ON COLUMN payment_request_items.item_code IS 'Código do item';
COMMENT ON COLUMN payment_request_items.item_category IS 'Categoria do item';
COMMENT ON COLUMN payment_request_items.amount IS 'Valor gasto neste item específico';

