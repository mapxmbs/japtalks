-- Migration: Adicionar campo is_already_paid (pagamento já realizado) na tabela payment_requests
-- Data: 2025-01-XX

ALTER TABLE "payment_requests"
ADD COLUMN IF NOT EXISTS "is_already_paid" BOOLEAN NOT NULL DEFAULT false;

-- Comentário na coluna
COMMENT ON COLUMN "payment_requests"."is_already_paid" IS 'Indica se o pagamento já foi realizado e deve ir direto para status PAID sem passar pelo fluxo de aprovação';
