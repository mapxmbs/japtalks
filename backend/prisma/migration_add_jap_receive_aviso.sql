-- Mural de avisos do JAPReceive (admin cria; cobradores veem)
-- Aplicar: psql ou Supabase SQL Editor

CREATE TABLE IF NOT EXISTS jap_receive_aviso (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author_id UUID NOT NULL,
  author_name TEXT NOT NULL,
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_aviso_created_at ON jap_receive_aviso(created_at);
