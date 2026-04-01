-- Notas do cobrador (NotasPanel); "Enviar ao supervisor" persiste e admin vê no detalhe do cobrador
-- Aplicar: psql ou Supabase SQL Editor

CREATE TABLE IF NOT EXISTS jap_receive_nota_cobrador (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cobrador_id UUID NOT NULL,
  descricao TEXT NOT NULL,
  data TEXT NOT NULL,
  horario TEXT NOT NULL,
  status TEXT NOT NULL,
  data_envio TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_jap_receive_nota_cobrador_cobrador ON jap_receive_nota_cobrador(cobrador_id);
CREATE INDEX IF NOT EXISTS idx_jap_receive_nota_cobrador_status ON jap_receive_nota_cobrador(status);
