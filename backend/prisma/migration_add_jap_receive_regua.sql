-- JAPReceive Régua de Cobrança: tabelas para Cliente, ContatoCliente, Titulo, CicloCobranca, ExecucaoEtapa, Interacao, TarefaCobrador
-- Aplicar quando o banco estiver acessível: psql ou Supabase SQL Editor

CREATE TABLE IF NOT EXISTS jap_receive_clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  doc TEXT,
  external_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jap_receive_contato_cliente (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES jap_receive_clientes(id) ON DELETE CASCADE,
  email TEXT,
  whatsapp TEXT,
  telefone TEXT,
  consent_whatsapp BOOLEAN NOT NULL DEFAULT FALSE,
  consent_email BOOLEAN NOT NULL DEFAULT FALSE,
  preferencia_canal TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_contato_cliente_id ON jap_receive_contato_cliente(cliente_id);

CREATE TABLE IF NOT EXISTS jap_receive_titulos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES jap_receive_clientes(id) ON DELETE CASCADE,
  valor DECIMAL(14,2) NOT NULL,
  vencimento TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  saldo DECIMAL(14,2) NOT NULL,
  dias_atraso INT,
  external_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulos_cliente ON jap_receive_titulos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulos_vencimento ON jap_receive_titulos(vencimento);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulos_status ON jap_receive_titulos(status);

CREATE TABLE IF NOT EXISTS jap_receive_ciclos_cobranca (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo_id UUID NOT NULL REFERENCES jap_receive_titulos(id) ON DELETE CASCADE,
  versao_regua TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(titulo_id, versao_regua)
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_ciclos_titulo ON jap_receive_ciclos_cobranca(titulo_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_ciclos_status ON jap_receive_ciclos_cobranca(status);

CREATE TABLE IF NOT EXISTS jap_receive_execucoes_etapa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo_id UUID NOT NULL REFERENCES jap_receive_titulos(id) ON DELETE CASCADE,
  etapa_code TEXT NOT NULL,
  versao_regua TEXT NOT NULL,
  data_prevista TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  idempotency_key TEXT UNIQUE,
  provider_message_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(titulo_id, etapa_code, versao_regua)
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_execucoes_titulo ON jap_receive_execucoes_etapa(titulo_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_execucoes_status ON jap_receive_execucoes_etapa(status);
CREATE INDEX IF NOT EXISTS idx_jap_receive_execucoes_data ON jap_receive_execucoes_etapa(data_prevista);

CREATE TABLE IF NOT EXISTS jap_receive_interacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo_id UUID NOT NULL REFERENCES jap_receive_titulos(id) ON DELETE CASCADE,
  canal TEXT NOT NULL,
  origem TEXT NOT NULL,
  provider_id TEXT,
  status TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_interacoes_titulo ON jap_receive_interacoes(titulo_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_interacoes_created ON jap_receive_interacoes(created_at);

CREATE TABLE IF NOT EXISTS jap_receive_tarefas_cobrador (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo_id UUID NOT NULL REFERENCES jap_receive_titulos(id) ON DELETE CASCADE,
  etapa_code TEXT NOT NULL,
  responsavel_id UUID NOT NULL,
  status TEXT NOT NULL,
  observacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_tarefas_titulo ON jap_receive_tarefas_cobrador(titulo_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_tarefas_responsavel ON jap_receive_tarefas_cobrador(responsavel_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_tarefas_status ON jap_receive_tarefas_cobrador(status);

-- Configuração das etapas da régua de cobrança
CREATE TABLE IF NOT EXISTS jap_receive_regua_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT NOT NULL UNIQUE,
  day_offset INT NOT NULL,
  tipo TEXT NOT NULL,
  canal TEXT,
  valor_min DECIMAL(14,2),
  valor_max DECIMAL(14,2),
  template_id_mc TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  ordem_execucao INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Estado atual da régua para cada título
CREATE TABLE IF NOT EXISTS jap_receive_titulo_regua_estado (
  titulo_id UUID PRIMARY KEY REFERENCES jap_receive_titulos(id) ON DELETE CASCADE,
  etapa_atual_codigo TEXT,
  data_ultima_execucao TIMESTAMPTZ,
  proxima_execucao_em TIMESTAMPTZ,
  status_regua TEXT NOT NULL DEFAULT 'EM_ANDAMENTO',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulo_regua_status ON jap_receive_titulo_regua_estado(status_regua);

-- Atribuições de títulos para fila do cobrador
CREATE TABLE IF NOT EXISTS jap_receive_titulo_atribuicoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo_id UUID NOT NULL REFERENCES jap_receive_titulos(id) ON DELETE CASCADE,
  cobrador_id UUID NOT NULL,
  origem TEXT NOT NULL,
  prioridade INT NOT NULL DEFAULT 0,
  status_fila TEXT NOT NULL,
  data_atribuicao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_conclusao TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulo_atribuicoes_titulo ON jap_receive_titulo_atribuicoes(titulo_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulo_atribuicoes_cobrador ON jap_receive_titulo_atribuicoes(cobrador_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_titulo_atribuicoes_status ON jap_receive_titulo_atribuicoes(status_fila);

-- Ligações reativas (clientes que ligam para a cobrança)
CREATE TABLE IF NOT EXISTS jap_receive_ligacoes_reativas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID REFERENCES jap_receive_clientes(id) ON DELETE SET NULL,
  titulo_id UUID REFERENCES jap_receive_titulos(id) ON DELETE SET NULL,
  telefone_origem TEXT NOT NULL,
  status TEXT NOT NULL,
  atribuido_para_id UUID,
  data_inicio TIMESTAMPTZ NOT NULL,
  data_fim TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_ligacoes_reativas_cliente ON jap_receive_ligacoes_reativas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_ligacoes_reativas_titulo ON jap_receive_ligacoes_reativas(titulo_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_ligacoes_reativas_status ON jap_receive_ligacoes_reativas(status);

-- Meta e notas do cobrador por período (admin)
CREATE TABLE IF NOT EXISTS jap_receive_cobrador_meta (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  periodo TEXT NOT NULL,
  meta_valor DECIMAL(14,2) NOT NULL,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, periodo)
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_cobrador_meta_user ON jap_receive_cobrador_meta(user_id);
