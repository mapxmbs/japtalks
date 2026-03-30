-- Adiciona a coluna physical_person_name na tabela payment_requests
-- (nome da pessoa física para solicitações que usam CPF em vez de CNPJ)
ALTER TABLE payment_requests
ADD COLUMN IF NOT EXISTS physical_person_name TEXT;

COMMENT ON COLUMN payment_requests.physical_person_name IS 'Nome da pessoa física (quando não for fornecedor com CNPJ)';
