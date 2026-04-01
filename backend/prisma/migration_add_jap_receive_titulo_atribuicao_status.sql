ALTER TABLE jap_receive_titulo_atribuicoes
  ADD COLUMN IF NOT EXISTS status_cobranca TEXT,
  ADD COLUMN IF NOT EXISTS atribuido_por_id TEXT;

COMMENT ON COLUMN jap_receive_titulo_atribuicoes.status_cobranca IS 'Status da cobrança vinculado à atribuição (EM_ANDAMENTO, PAGO, NEGATIVADO, JURIDICO, AGUARDANDO)';
COMMENT ON COLUMN jap_receive_titulo_atribuicoes.atribuido_por_id IS 'ID do usuário (admin) que atribuiu o título ao cobrador';

