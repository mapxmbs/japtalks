-- Migration: Adicionar campo last_paid_at na tabela payment_requests
-- Desnormalização para permitir ordenação eficiente por data do último pagamento
-- Substitui a lógica em memória com cap de 1000 registros por ordenação nativa do banco
-- Data: 2026-02-10

-- Adicionar coluna
ALTER TABLE "payment_requests"
ADD COLUMN IF NOT EXISTS "last_paid_at" TIMESTAMP;

-- Criar índice para ordenação eficiente
CREATE INDEX IF NOT EXISTS "payment_requests_last_paid_at_idx"
ON "payment_requests" ("last_paid_at");

-- Backfill: Popular last_paid_at para registros existentes
-- Usa a data mais recente entre:
--   1. executedDate dos schedules com status PAID
--   2. paidAt das installments pagas
UPDATE "payment_requests" pr
SET "last_paid_at" = GREATEST(
  (SELECT MAX(ps."executed_date")
   FROM "payment_schedules" ps
   WHERE ps."request_id" = pr."id" AND ps."status" = 'PAID' AND ps."executed_date" IS NOT NULL),
  (SELECT MAX(pi."paid_at")
   FROM "payment_installments" pi
   WHERE pi."payment_request_id" = pr."id" AND pi."paid_at" IS NOT NULL)
)
WHERE pr."status" IN ('PAID', 'CLOSED', 'SCHEDULED');

-- Comentário na coluna
COMMENT ON COLUMN "payment_requests"."last_paid_at" IS 'Data do último pagamento realizado (desnormalizado). Atualizado automaticamente ao registrar/editar pagamentos. Permite ordenação eficiente sem carregar registros em memória.';
