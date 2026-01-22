-- Migration: Adicionar DINHEIRO ao enum PaymentMethod
-- Descrição: Adiciona a forma de pagamento "Dinheiro" ao enum PaymentMethod

-- Adicionar o novo valor ao enum PaymentMethod
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'DINHEIRO';

-- Comentário para documentação
COMMENT ON TYPE "PaymentMethod" IS 'Formas de pagamento disponíveis: PIX, BOLETO, CARD, TED, TRANSFER, TEF, ENCONTRO_DE_CONTAS, ARQUIVO_BANCARIO, DINHEIRO';

