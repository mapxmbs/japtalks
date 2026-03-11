-- Adiciona Foco do Dia, Agenda do Dia e Ações para Amanhã em jap_receive_cobrador_meta
-- Aplicar: psql ou Supabase SQL Editor

ALTER TABLE jap_receive_cobrador_meta
  ADD COLUMN IF NOT EXISTS foco_dia JSONB,
  ADD COLUMN IF NOT EXISTS agenda_dia JSONB,
  ADD COLUMN IF NOT EXISTS acoes_amanha TEXT;
