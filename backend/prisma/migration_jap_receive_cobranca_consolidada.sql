-- Consolidação das alterações de banco do módulo JAPReceive (cobrança).
-- Esta migration substitui as migrações fracionadas recentes deste módulo.

-- 1) Remoções em jap_receive_titulos (campos agora derivados no código)
ALTER TABLE IF EXISTS jap_receive_titulos
  DROP COLUMN IF EXISTS dias_atraso,
  DROP COLUMN IF EXISTS regra_cobranca,
  DROP COLUMN IF EXISTS status;

DROP INDEX IF EXISTS idx_jap_receive_titulos_status;

-- 2) Tabela de perfil de cobrador
CREATE TABLE IF NOT EXISTS jap_receive_cobrador_perfil (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  carteira TEXT NOT NULL,
  tipo_responsavel TEXT NOT NULL DEFAULT 'USER',
  user_responsavel_id TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jap_receive_cobrador_perfil_codigo
  ON jap_receive_cobrador_perfil(codigo);
CREATE INDEX IF NOT EXISTS idx_jap_receive_cobrador_perfil_carteira
  ON jap_receive_cobrador_perfil(carteira);
CREATE INDEX IF NOT EXISTS idx_jap_receive_cobrador_perfil_ativo
  ON jap_receive_cobrador_perfil(ativo);

-- 3) Tabela de vínculo usuário <-> perfil (N:N)
CREATE TABLE IF NOT EXISTS jap_receive_cobrador_perfil_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  perfil_id UUID NOT NULL REFERENCES jap_receive_cobrador_perfil(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  turno TEXT,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (perfil_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_jap_receive_cobrador_perfil_usuario_perfil
  ON jap_receive_cobrador_perfil_usuario(perfil_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_cobrador_perfil_usuario_user
  ON jap_receive_cobrador_perfil_usuario(user_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_cobrador_perfil_usuario_ativo
  ON jap_receive_cobrador_perfil_usuario(ativo);

-- 4) Tabela de carteira por cliente
CREATE TABLE IF NOT EXISTS jap_receive_carteira_cliente (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc TEXT NOT NULL,
  carteira TEXT NOT NULL,
  nome TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT jap_receive_carteira_cliente_doc_carteira_unique UNIQUE (doc, carteira)
);

CREATE INDEX IF NOT EXISTS idx_jap_receive_carteira_cliente_doc
  ON jap_receive_carteira_cliente(doc);
CREATE INDEX IF NOT EXISTS idx_jap_receive_carteira_cliente_carteira
  ON jap_receive_carteira_cliente(carteira);
