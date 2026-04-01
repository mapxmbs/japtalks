-- jap_receive_titulos: remove cpf_cnpj e pessoa_1; pessoa_2 passa a se chamar doc.
-- Aplicar: Supabase SQL Editor ou psql

-- 1) Remover colunas cpf_cnpj e pessoa_1
ALTER TABLE jap_receive_titulos
  DROP COLUMN IF EXISTS cpf_cnpj,
  DROP COLUMN IF EXISTS pessoa_1;

-- 2) Renomear pessoa_2 -> doc
ALTER TABLE jap_receive_titulos
  RENAME COLUMN pessoa_2 TO doc;

COMMENT ON COLUMN jap_receive_titulos.doc IS 'Documento do devedor (CPF/CNPJ ou identificador). Ex-pessoa_2 / AN_CGC_CPF.';
