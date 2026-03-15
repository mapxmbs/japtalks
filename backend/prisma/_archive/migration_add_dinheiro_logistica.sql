-- Migration: Adicionar DINHEIRO_LOGISTICA ao enum PaymentMethod
-- Descrição: Adiciona a forma de pagamento "DINHEIRO LOGÍSTICA" ao enum PaymentMethod

-- Adicionar o novo valor ao enum PaymentMethod
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'DINHEIRO_LOGISTICA';

-- Comentário para documentação
COMMENT ON TYPE "PaymentMethod" IS 'Formas de pagamento disponíveis: PIX, BOLETO, CARD, TED, TRANSFER, TEF, ENCONTRO_DE_CONTAS, ARQUIVO_BANCARIO, DINHEIRO, DINHEIRO_LOGISTICA';
