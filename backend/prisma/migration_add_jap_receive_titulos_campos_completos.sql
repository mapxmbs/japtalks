-- Tabela jap_receive_titulos: todos os campos para uso geral (mapeamento Supabase/SISPRO).
-- Ordem dos campos conforme mapeamento:
--   CD_EMPRESA->Nome_Empresa, CD_ESTAB->Estabelecimento, CD_DOCUM_TIT->Tipo_documento,
--   CD_DOCUM_NR_TIT->Numero_parcela, CD_PESSOA_CLI->Pessoa_1, externalID->ID,
--   DT_EMISSAO_DOC->Data_Emissao, DT_VCTO_ORIG->Vencimento_Original, DT_VCTO_ATUAL->Vencimento_Atual,
--   CD_TIT_SIT_COBR->Situacao_Cobranca, VL_NOMINAL->Valor_Nominal, VL_TITULO->Valor_Titulo,
--   VS_TITULO->Saldo_Titulo, DT_LIQUIDACAO->Data_Liquidacao, DT_VCTO_CONSIDERADO->Data_Vcto_Considerado,
--   QT_DIA_VENCIDO_CALC->Dias_Vencidos, REGRA_COBRANCA->Regra_Cobrança,
--   CD_PESSOA->CPF_CNPJ, IN_F_J->Fisico_Juridico, TIPO_PESSOA->Tipo_Pessoa, NM_DENOMINACAO->Razão_Social,
--   AN_CGC_CPF->Pessoa_2, SC_ESTAB->Local_Estab, AN_ENDERECO->Endereço, AN_NR_END->Numero_Endereço,
--   AN_BAIRRO->Bairro, AN_CEP->Cep, OP_LOCALIDADE->Localidade, TELEFONE->Telefone, EMAIL->email
-- Aplicar: Supabase SQL Editor ou psql

ALTER TABLE jap_receive_titulos
  ADD COLUMN IF NOT EXISTS nome_empresa TEXT,
  ADD COLUMN IF NOT EXISTS numero_parcela TEXT,
  ADD COLUMN IF NOT EXISTS pessoa_1 TEXT,
  ADD COLUMN IF NOT EXISTS data_emissao TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS vencimento_original TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS situacao_cobranca TEXT,
  ADD COLUMN IF NOT EXISTS valor_nominal DECIMAL(14,2),
  ADD COLUMN IF NOT EXISTS data_liquidacao TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS data_vcto_considerado TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS regra_cobranca TEXT,
  ADD COLUMN IF NOT EXISTS cpf_cnpj TEXT,
  ADD COLUMN IF NOT EXISTS fisico_juridico TEXT,
  ADD COLUMN IF NOT EXISTS tipo_pessoa TEXT,
  ADD COLUMN IF NOT EXISTS razao_social TEXT,
  ADD COLUMN IF NOT EXISTS pessoa_2 TEXT,
  ADD COLUMN IF NOT EXISTS local_estab TEXT,
  ADD COLUMN IF NOT EXISTS endereco TEXT,
  ADD COLUMN IF NOT EXISTS numero_endereco TEXT,
  ADD COLUMN IF NOT EXISTS bairro TEXT,
  ADD COLUMN IF NOT EXISTS cep TEXT,
  ADD COLUMN IF NOT EXISTS localidade TEXT,
  ADD COLUMN IF NOT EXISTS telefone TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT;

COMMENT ON COLUMN jap_receive_titulos.nome_empresa IS 'CD_EMPRESA -> Nome_Empresa';
COMMENT ON COLUMN jap_receive_titulos.estabelecimento IS 'CD_ESTAB -> Estabelecimento';
COMMENT ON COLUMN jap_receive_titulos.tipo_documento IS 'CD_DOCUM_TIT -> Tipo_documento';
COMMENT ON COLUMN jap_receive_titulos.numero_parcela IS 'CD_DOCUM_NR_TIT -> Numero_parcela';
COMMENT ON COLUMN jap_receive_titulos.pessoa_1 IS 'CD_PESSOA_CLI -> Pessoa_1';
COMMENT ON COLUMN jap_receive_titulos.external_id IS 'externalID -> ID';
COMMENT ON COLUMN jap_receive_titulos.data_emissao IS 'DT_EMISSAO_DOC -> Data_Emissao';
COMMENT ON COLUMN jap_receive_titulos.vencimento_original IS 'DT_VCTO_ORIG -> Vencimento_Original';
COMMENT ON COLUMN jap_receive_titulos.vencimento IS 'DT_VCTO_ATUAL -> Vencimento_Atual';
COMMENT ON COLUMN jap_receive_titulos.situacao_cobranca IS 'CD_TIT_SIT_COBR -> Situacao_Cobranca';
COMMENT ON COLUMN jap_receive_titulos.valor_nominal IS 'VL_NOMINAL -> Valor_Nominal';
COMMENT ON COLUMN jap_receive_titulos.valor IS 'VL_TITULO -> Valor_Titulo';
COMMENT ON COLUMN jap_receive_titulos.saldo IS 'VS_TITULO -> Saldo_Titulo';
COMMENT ON COLUMN jap_receive_titulos.data_liquidacao IS 'DT_LIQUIDACAO -> Data_Liquidacao';
COMMENT ON COLUMN jap_receive_titulos.data_vcto_considerado IS 'DT_VCTO_CONSIDERADO -> Data_Vcto_Considerado';
COMMENT ON COLUMN jap_receive_titulos.dias_atraso IS 'QT_DIA_VENCIDO_CALC -> Dias_Vencidos';
COMMENT ON COLUMN jap_receive_titulos.regra_cobranca IS 'REGRA_COBRANCA -> Regra_Cobrança';
COMMENT ON COLUMN jap_receive_titulos.cpf_cnpj IS 'CD_PESSOA -> CPF_CNPJ';
COMMENT ON COLUMN jap_receive_titulos.fisico_juridico IS 'IN_F_J -> Fisico_Juridico';
COMMENT ON COLUMN jap_receive_titulos.tipo_pessoa IS 'TIPO_PESSOA -> Tipo_Pessoa';
COMMENT ON COLUMN jap_receive_titulos.razao_social IS 'NM_DENOMINACAO -> Razão_Social';
COMMENT ON COLUMN jap_receive_titulos.pessoa_2 IS 'AN_CGC_CPF -> Pessoa_2';
COMMENT ON COLUMN jap_receive_titulos.local_estab IS 'SC_ESTAB -> Local_Estab';
COMMENT ON COLUMN jap_receive_titulos.endereco IS 'AN_ENDERECO -> Endereço';
COMMENT ON COLUMN jap_receive_titulos.numero_endereco IS 'AN_NR_END -> Numero_Endereço';
COMMENT ON COLUMN jap_receive_titulos.bairro IS 'AN_BAIRRO -> Bairro';
COMMENT ON COLUMN jap_receive_titulos.cep IS 'AN_CEP -> Cep';
COMMENT ON COLUMN jap_receive_titulos.localidade IS 'OP_LOCALIDADE -> Localidade';
COMMENT ON COLUMN jap_receive_titulos.telefone IS 'TELEFONE -> Telefone';
COMMENT ON COLUMN jap_receive_titulos.email IS 'EMAIL -> email';
