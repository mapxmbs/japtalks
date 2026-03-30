-- Compatibilidade de banco para JAPFinance:
-- 1) garante coluna payment_requests.cpf
-- 2) garante enum PaymentRequestStatus com valor DRAFT

ALTER TABLE payment_requests
ADD COLUMN IF NOT EXISTS cpf TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type t
    WHERE t.typname = 'PaymentRequestStatus'
  ) THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'PaymentRequestStatus'
        AND e.enumlabel = 'DRAFT'
    ) THEN
      ALTER TYPE "PaymentRequestStatus" ADD VALUE 'DRAFT' BEFORE 'SUBMITTED';
    END IF;
  END IF;
END
$$;
