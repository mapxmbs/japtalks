SET statement_timeout = 0;

-- Flag de permissão para acesso aos Quadros do JapDaily
ALTER TABLE module_permissions
  ADD COLUMN IF NOT EXISTS can_access_jap_daily_organizer BOOLEAN NOT NULL DEFAULT false;

-- Tabela de configuração de tempos de produtividade por quadro
CREATE TABLE IF NOT EXISTS organizer_board_productivity_configs (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  board_id      TEXT NOT NULL UNIQUE,
  low_unit      TEXT NOT NULL DEFAULT 'hours',
  low_value     INTEGER NOT NULL DEFAULT 1,
  medium_unit   TEXT NOT NULL DEFAULT 'hours',
  medium_value  INTEGER NOT NULL DEFAULT 4,
  high_unit     TEXT NOT NULL DEFAULT 'days',
  high_value    INTEGER NOT NULL DEFAULT 2,
  updated_by_id TEXT NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT fk_prod_config_board FOREIGN KEY (board_id)
    REFERENCES organizer_boards(id) ON DELETE CASCADE,
  CONSTRAINT fk_prod_config_user FOREIGN KEY (updated_by_id)
    REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_prod_config_board ON organizer_board_productivity_configs(board_id);

-- Campos de complexidade e rastreamento de tempo nos itens de checklist
ALTER TABLE organizer_checklist_items
  ADD COLUMN IF NOT EXISTS complexity TEXT NOT NULL DEFAULT 'MEDIUM';
ALTER TABLE organizer_checklist_items
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE organizer_checklist_items
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
