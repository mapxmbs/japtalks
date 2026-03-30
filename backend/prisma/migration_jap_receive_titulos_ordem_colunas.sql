-- Reordena colunas da jap_receive_titulos na mesma ordem que o n8n envia ao Supabase.
-- Ordem (n8n): external_id, nome_empresa, estabelecimento, tipo_documento, numero_parcela, pessoa_1,
-- data_emissao, vencimento_original, vencimento, situacao_cobranca, valor_nominal, valor, saldo,
-- data_liquidacao, data_vcto_considerado, dias_atraso, regra_cobranca, cpf_cnpj, fisico_juridico,
-- tipo_pessoa, razao_social, pessoa_2, local_estab, endereco, numero_endereco, bairro, cep, localidade,
-- telefone, email.
--
-- PRÉ-REQUISITO: Rodar antes migration_add_jap_receive_titulos_campos_completos.sql (para a tabela
-- _old ter todas as colunas no SELECT). Faça backup antes. Se a FK tiver outro nome, ajuste o DROP CONSTRAINT
-- (consulte information_schema.table_constraints).

-- 1) Remover FKs que apontam para jap_receive_titulos
ALTER TABLE IF EXISTS jap_receive_ciclos_cobranca
  DROP CONSTRAINT IF EXISTS jap_receive_ciclos_cobranca_titulo_id_fkey;
ALTER TABLE IF EXISTS jap_receive_execucoes_etapa
  DROP CONSTRAINT IF EXISTS jap_receive_execucoes_etapa_titulo_id_fkey;
ALTER TABLE IF EXISTS jap_receive_interacoes
  DROP CONSTRAINT IF EXISTS jap_receive_interacoes_titulo_id_fkey;
ALTER TABLE IF EXISTS jap_receive_tarefas_cobrador
  DROP CONSTRAINT IF EXISTS jap_receive_tarefas_cobrador_titulo_id_fkey;
ALTER TABLE IF EXISTS jap_receive_titulo_regua_estado
  DROP CONSTRAINT IF EXISTS jap_receive_titulo_regua_estado_titulo_id_fkey;
ALTER TABLE IF EXISTS jap_receive_titulo_atribuicoes
  DROP CONSTRAINT IF EXISTS jap_receive_titulo_atribuicoes_titulo_id_fkey;
ALTER TABLE IF EXISTS jap_receive_ligacoes_reativas
  DROP CONSTRAINT IF EXISTS jap_receive_ligacoes_reativas_titulo_id_fkey;

-- 2) Renomear tabela atual
ALTER TABLE jap_receive_titulos RENAME TO jap_receive_titulos_old;

-- 3) Criar nova tabela com colunas NA ORDEM do n8n (id e cliente_id no início; depois as 30; por fim status, numero_documento, created_at, updated_at)
CREATE TABLE jap_receive_titulos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES jap_receive_clientes(id) ON DELETE CASCADE,
  external_id TEXT UNIQUE,
  nome_empresa TEXT,
  estabelecimento TEXT,
  tipo_documento TEXT,
  numero_parcela TEXT,
  pessoa_1 TEXT,
  data_emissao TIMESTAMPTZ,
  vencimento_original TIMESTAMPTZ,
  vencimento TIMESTAMPTZ NOT NULL,
  situacao_cobranca TEXT,
  valor_nominal DECIMAL(14,2),
  valor DECIMAL(14,2) NOT NULL,
  saldo DECIMAL(14,2) NOT NULL,
  data_liquidacao TIMESTAMPTZ,
  data_vcto_considerado TIMESTAMPTZ,
  dias_atraso INT,
  regra_cobranca TEXT,
  cpf_cnpj TEXT,
  fisico_juridico TEXT,
  tipo_pessoa TEXT,
  razao_social TEXT,
  pessoa_2 TEXT,
  local_estab TEXT,
  endereco TEXT,
  numero_endereco TEXT,
  bairro TEXT,
  cep TEXT,
  localidade TEXT,
  telefone TEXT,
  email TEXT,
  status TEXT NOT NULL,
  numero_documento TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4) Copiar dados da tabela antiga (mesma ordem de colunas no SELECT)
INSERT INTO jap_receive_titulos (
  id, cliente_id, external_id, nome_empresa, estabelecimento, tipo_documento, numero_parcela, pessoa_1,
  data_emissao, vencimento_original, vencimento, situacao_cobranca, valor_nominal, valor, saldo,
  data_liquidacao, data_vcto_considerado, dias_atraso, regra_cobranca, cpf_cnpj, fisico_juridico, tipo_pessoa,
  razao_social, pessoa_2, local_estab, endereco, numero_endereco, bairro, cep, localidade, telefone, email,
  status, numero_documento, created_at, updated_at
)
SELECT
  id, cliente_id, external_id, nome_empresa, estabelecimento, tipo_documento, numero_parcela, pessoa_1,
  data_emissao, vencimento_original, vencimento, situacao_cobranca, valor_nominal, valor, saldo,
  data_liquidacao, data_vcto_considerado, dias_atraso, regra_cobranca, cpf_cnpj, fisico_juridico, tipo_pessoa,
  razao_social, pessoa_2, local_estab, endereco, numero_endereco, bairro, cep, localidade, telefone, email,
  status, numero_documento, created_at, updated_at
FROM jap_receive_titulos_old;

-- 5) Índices
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulos_cliente ON jap_receive_titulos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulos_vencimento ON jap_receive_titulos(vencimento);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulos_status ON jap_receive_titulos(status);

-- 6) Recriar FKs nas tabelas que referenciam titulos
ALTER TABLE jap_receive_ciclos_cobranca
  ADD CONSTRAINT jap_receive_ciclos_cobranca_titulo_id_fkey
  FOREIGN KEY (titulo_id) REFERENCES jap_receive_titulos(id) ON DELETE CASCADE;
ALTER TABLE jap_receive_execucoes_etapa
  ADD CONSTRAINT jap_receive_execucoes_etapa_titulo_id_fkey
  FOREIGN KEY (titulo_id) REFERENCES jap_receive_titulos(id) ON DELETE CASCADE;
ALTER TABLE jap_receive_interacoes
  ADD CONSTRAINT jap_receive_interacoes_titulo_id_fkey
  FOREIGN KEY (titulo_id) REFERENCES jap_receive_titulos(id) ON DELETE CASCADE;
ALTER TABLE jap_receive_tarefas_cobrador
  ADD CONSTRAINT jap_receive_tarefas_cobrador_titulo_id_fkey
  FOREIGN KEY (titulo_id) REFERENCES jap_receive_titulos(id) ON DELETE CASCADE;
ALTER TABLE jap_receive_titulo_regua_estado
  ADD CONSTRAINT jap_receive_titulo_regua_estado_titulo_id_fkey
  FOREIGN KEY (titulo_id) REFERENCES jap_receive_titulos(id) ON DELETE CASCADE;
ALTER TABLE jap_receive_titulo_atribuicoes
  ADD CONSTRAINT jap_receive_titulo_atribuicoes_titulo_id_fkey
  FOREIGN KEY (titulo_id) REFERENCES jap_receive_titulos(id) ON DELETE CASCADE;
ALTER TABLE jap_receive_ligacoes_reativas
  ADD CONSTRAINT jap_receive_ligacoes_reativas_titulo_id_fkey
  FOREIGN KEY (titulo_id) REFERENCES jap_receive_titulos(id) ON DELETE SET NULL;

-- 7) Remover tabela antiga
DROP TABLE jap_receive_titulos_old;
