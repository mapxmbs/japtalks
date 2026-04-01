-- Campos adicionais em jap_receive_titulos: tipo_documento, estabelecimento, numero_documento
-- Aplicar: psql ou Supabase SQL Editor

ALTER TABLE jap_receive_titulos
  ADD COLUMN IF NOT EXISTS tipo_documento TEXT,
  ADD COLUMN IF NOT EXISTS estabelecimento TEXT,
  ADD COLUMN IF NOT EXISTS numero_documento TEXT;

COMMENT ON COLUMN jap_receive_titulos.tipo_documento IS 'Tipo do documento (ex: DUP, NF, BOLETO)';
COMMENT ON COLUMN jap_receive_titulos.estabelecimento IS 'Estabelecimento/filial de origem';
COMMENT ON COLUMN jap_receive_titulos.numero_documento IS 'Número do documento/título para exibição';
