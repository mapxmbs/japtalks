-- Adicionar DRAFT ao enum PaymentRequestStatus
ALTER TYPE "PaymentRequestStatus" ADD VALUE IF NOT EXISTS 'DRAFT' BEFORE 'SUBMITTED';
