-- Conciliação Bancária V3 (JAPReceive)

CREATE TABLE IF NOT EXISTS conciliacoes (
  id text PRIMARY KEY,
  empresa text NOT NULL,
  semana_inicio timestamptz NOT NULL,
  semana_fim timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'PROCESSANDO',
  total_lancamentos integer NOT NULL DEFAULT 0,
  confirmados integer NOT NULL DEFAULT 0,
  estornos integer NOT NULL DEFAULT 0,
  divergentes integer NOT NULL DEFAULT 0,
  pendentes integer NOT NULL DEFAULT 0,
  impacto_financeiro numeric(14,2) NOT NULL DEFAULT 0,
  arquivo_bancario_nome text NOT NULL,
  arquivo_bancario_hash text NOT NULL,
  arquivo_sistema_nome text NOT NULL,
  arquivo_sistema_hash text NOT NULL,
  pdf_url text NULL,
  criado_por text NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  finalizado_em timestamptz NULL,
  finalizado_por text NULL
);

CREATE INDEX IF NOT EXISTS idx_conciliacoes_empresa_semana
  ON conciliacoes (empresa, semana_inicio, semana_fim);

CREATE TABLE IF NOT EXISTS lancamentos_conciliacao (
  id text PRIMARY KEY,
  conciliacao_id text NOT NULL REFERENCES conciliacoes(id) ON DELETE CASCADE,
  banco_nome_aba text NOT NULL,
  banco_codigo_sistema text NOT NULL,
  status_auto text NOT NULL,
  tipo_match text NULL,
  score_fuzzy double precision NULL,
  sugestao_auto text NULL,
  classificacao_auto text NULL,
  status_usuario text NULL,
  marcado_por text NULL,
  marcado_em timestamptz NULL,
  observacao text NULL,
  data_banco timestamptz NULL,
  historico_banco text NULL,
  documento_banco text NULL,
  entrada_banco_centavos integer NULL,
  saida_banco_centavos integer NULL,
  linha_banco integer NULL,
  data_sistema timestamptz NULL,
  historico_sistema text NULL,
  entrada_sistema_centavos integer NULL,
  saida_sistema_centavos integer NULL,
  linha_sistema integer NULL
);

CREATE INDEX IF NOT EXISTS idx_lancamentos_conciliacao_banco
  ON lancamentos_conciliacao (conciliacao_id, banco_nome_aba);

CREATE INDEX IF NOT EXISTS idx_lancamentos_conciliacao_status
  ON lancamentos_conciliacao (conciliacao_id, status_usuario);

CREATE TABLE IF NOT EXISTS contas_mapeamento (
  id text PRIMARY KEY,
  empresa text NOT NULL,
  nome_aba text NOT NULL,
  codigo_sistema text NOT NULL,
  codigo_banco text NOT NULL,
  nome_banco text NOT NULL,
  schema_parser text NOT NULL,
  ativa boolean NOT NULL DEFAULT true
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_contas_mapeamento_empresa_aba
  ON contas_mapeamento (empresa, nome_aba);

CREATE UNIQUE INDEX IF NOT EXISTS uq_contas_mapeamento_empresa_codigo
  ON contas_mapeamento (empresa, codigo_sistema);

CREATE TABLE IF NOT EXISTS regras_auto_classificacao (
  id text PRIMARY KEY,
  empresa text NULL,
  padrao text NOT NULL,
  campo_alvo text NOT NULL,
  classificacao text NOT NULL,
  ativa boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS log_auditoria_conciliacao (
  id text PRIMARY KEY,
  conciliacao_id text NULL REFERENCES conciliacoes(id) ON DELETE SET NULL,
  acao text NOT NULL,
  detalhes jsonb NOT NULL,
  usuario text NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_log_auditoria_conciliacao
  ON log_auditoria_conciliacao (conciliacao_id);
