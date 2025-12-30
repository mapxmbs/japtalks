-- Migration: Adicionar campo invoice_launched (NF lançada) na tabela PaymentRequest
-- Data: 2025-01-XX

ALTER TABLE "PaymentRequest"
ADD COLUMN IF NOT EXISTS "invoice_launched" BOOLEAN NOT NULL DEFAULT false;

-- Comentário na coluna
COMMENT ON COLUMN "PaymentRequest"."invoice_launched" IS 'Indica se a Nota Fiscal foi lançada no sistema contábil';

