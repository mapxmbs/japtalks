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
