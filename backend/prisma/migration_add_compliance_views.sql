-- Migration: Adicionar tabela para rastrear visualizações de compliance
-- Data: 2025-01-XX

CREATE TABLE IF NOT EXISTS payment_compliance_views (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  request_id TEXT NOT NULL REFERENCES payment_requests(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT payment_compliance_views_request_user_unique UNIQUE (request_id, user_id)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_compliance_views_request_id ON payment_compliance_views(request_id);
CREATE INDEX IF NOT EXISTS idx_payment_compliance_views_user_id ON payment_compliance_views(user_id);

-- Comentários
COMMENT ON TABLE payment_compliance_views IS 'Rastreia quando um usuário visualizou uma solicitação com compliance pendente ou rejeitado';
COMMENT ON COLUMN payment_compliance_views.request_id IS 'ID da solicitação de pagamento';
COMMENT ON COLUMN payment_compliance_views.user_id IS 'ID do usuário que visualizou';
COMMENT ON COLUMN payment_compliance_views.viewed_at IS 'Data e hora em que o usuário visualizou';

