-- Migration: Adicionar campos específicos para despesas de cartão
-- Execute esta query diretamente no Supabase SQL Editor

-- Criar enum para status de fatura de cartão
DO $$ BEGIN
    CREATE TYPE "CardInvoiceStatus" AS ENUM ('PENDING', 'PAID', 'OVERDUE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Adicionar novos campos
ALTER TABLE payment_requests
ADD COLUMN IF NOT EXISTS card_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS card_name VARCHAR(150),
ADD COLUMN IF NOT EXISTS card_invoice_due_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS card_invoice_status "CardInvoiceStatus",
ADD COLUMN IF NOT EXISTS validate_budget_on_create BOOLEAN DEFAULT false;

-- Comentários para documentação
COMMENT ON COLUMN payment_requests.card_id IS 'Identificador único do cartão (ex: "CORP-TI-001")';
COMMENT ON COLUMN payment_requests.card_name IS 'Nome descritivo do cartão (ex: "Cartão Corporativo - TI")';
COMMENT ON COLUMN payment_requests.card_invoice_due_date IS 'Data de vencimento da fatura do cartão (diferente de due_date que é a data limite do pagamento)';
COMMENT ON COLUMN payment_requests.card_invoice_status IS 'Status da fatura: PENDING (pendente), PAID (paga), OVERDUE (vencida)';
COMMENT ON COLUMN payment_requests.validate_budget_on_create IS 'Se true, valida orçamento na criação da despesa de cartão (opcional)';

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_payment_requests_card_id_invoice_date 
ON payment_requests(card_id, card_invoice_due_date) 
WHERE payment_method = 'CARD';

CREATE INDEX IF NOT EXISTS idx_payment_requests_card_invoice_status 
ON payment_requests(card_invoice_status) 
WHERE payment_method = 'CARD';

CREATE INDEX IF NOT EXISTS idx_payment_requests_payment_method_invoice_date 
ON payment_requests(payment_method, card_invoice_due_date) 
WHERE payment_method = 'CARD';

-- Atualizar card_invoice_due_date para despesas existentes de cartão
-- Calcular como último dia do mês seguinte à transação (due_date)
UPDATE payment_requests
SET card_invoice_due_date = (
  DATE_TRUNC('month', due_date) + INTERVAL '2 months' - INTERVAL '1 day'
)::timestamp
WHERE payment_method = 'CARD' 
  AND card_invoice_due_date IS NULL
  AND due_date IS NOT NULL;

-- Atualizar card_invoice_status para despesas existentes
-- Usar card_invoice_due_date se disponível, senão usar due_date como fallback
UPDATE payment_requests
SET card_invoice_status = CASE
    WHEN status IN ('PAID', 'CLOSED') THEN 'PAID'::"CardInvoiceStatus"
    WHEN (
      COALESCE(card_invoice_due_date, due_date) < CURRENT_DATE 
      AND status NOT IN ('PAID', 'CLOSED')
    ) THEN 'OVERDUE'::"CardInvoiceStatus"
    ELSE 'PENDING'::"CardInvoiceStatus"
END
WHERE payment_method = 'CARD' 
  AND card_invoice_status IS NULL;


