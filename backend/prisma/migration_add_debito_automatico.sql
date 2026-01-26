-- Migration: Adicionar DEBITO_AUTOMATICO ao enum PaymentMethod
-- Descrição: Adiciona a forma de pagamento "Débito Automático" ao enum PaymentMethod
-- Esta forma de pagamento vai direto para PENDENTE DE PAGAMENTO sem passar por programação

-- Adicionar o novo valor ao enum PaymentMethod
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'DEBITO_AUTOMATICO';

-- Comentário para documentação
COMMENT ON TYPE "PaymentMethod" IS 'Formas de pagamento disponíveis: PIX, BOLETO, CARD, TED, TRANSFER, TEF, ENCONTRO_DE_CONTAS, ARQUIVO_BANCARIO, DINHEIRO, DINHEIRO_LOGISTICA, DEBITO_AUTOMATICO';
