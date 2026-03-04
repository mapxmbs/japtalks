-- Regra geral: planos passam a ter rule_id; ao excluir a regra, os planos são removidos (CASCADE)
ALTER TABLE preventive_plans ADD COLUMN IF NOT EXISTS rule_id TEXT REFERENCES preventive_rules(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_preventive_plans_rule_id ON preventive_plans(rule_id);
