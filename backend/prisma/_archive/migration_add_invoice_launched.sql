-- Migration: Adicionar campo invoice_launched (NF lançada) na tabela payment_requests
-- Data: 2025-01-XX

ALTER TABLE "payment_requests"
ADD COLUMN IF NOT EXISTS "invoice_launched" BOOLEAN NOT NULL DEFAULT false;

-- Comentário na coluna
COMMENT ON COLUMN "payment_requests"."invoice_launched" IS 'Indica se a Nota Fiscal foi lançada no sistema contábil';

