-- Migration: Adicionar campos bancários na tabela payment_requests
-- Execute esta query diretamente no Supabase SQL Editor

ALTER TABLE payment_requests
ADD COLUMN IF NOT EXISTS bank_name VARCHAR(120),
ADD COLUMN IF NOT EXISTS agency VARCHAR(20),
ADD COLUMN IF NOT EXISTS account VARCHAR(30),
ADD COLUMN IF NOT EXISTS pix_key VARCHAR(120),
ADD COLUMN IF NOT EXISTS beneficiary_name VARCHAR(150),
ADD COLUMN IF NOT EXISTS card_last_digits VARCHAR(4);

-- Comentários para documentação
COMMENT ON COLUMN payment_requests.bank_name IS 'Nome do banco para transferências (TED, TRANSFER, TEF) ou PIX';
COMMENT ON COLUMN payment_requests.agency IS 'Número da agência bancária';
COMMENT ON COLUMN payment_requests.account IS 'Número da conta bancária';
COMMENT ON COLUMN payment_requests.pix_key IS 'Chave PIX do beneficiário';
COMMENT ON COLUMN payment_requests.beneficiary_name IS 'Nome ou razão social do beneficiário (obrigatório para PIX)';
COMMENT ON COLUMN payment_requests.card_last_digits IS 'Últimos 4 dígitos do cartão (obrigatório para CARD)';









