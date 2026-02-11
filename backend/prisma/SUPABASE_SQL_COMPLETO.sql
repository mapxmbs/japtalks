-- ============================================
-- MIGRAÇÃO COMPLETA: Gestão de Assinaturas
-- Execute esta query no SQL Editor do Supabase
-- Data: 2026-01-21
-- ============================================

-- 1. Adicionar campo sector na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'sector'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN sector VARCHAR(100) NOT NULL DEFAULT 'Financeiro';
    COMMENT ON COLUMN subscriptions.sector IS 'Setor da assinatura (Inovação, Financeiro, Fiscal, etc)';
    CREATE INDEX IF NOT EXISTS idx_subscriptions_sector ON subscriptions(sector);
  END IF;
END $$;

-- 2. Adicionar campo amount_usd na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'amount_usd'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN amount_usd DECIMAL(14, 2);
    COMMENT ON COLUMN subscriptions.amount_usd IS 'Valor da assinatura em dólar (se aplicável)';
  END IF;
END $$;

-- 3. Adicionar campo exchange_rate na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'exchange_rate'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN exchange_rate DECIMAL(10, 4);
    COMMENT ON COLUMN subscriptions.exchange_rate IS 'Cotação do dólar no momento da criação';
  END IF;
END $$;

-- 4. Adicionar campo responsible_name na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'responsible_name'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN responsible_name VARCHAR(255);
    COMMENT ON COLUMN subscriptions.responsible_name IS 'Nome do responsável pela assinatura';
  END IF;
END $$;

-- 5. Adicionar campo start_date na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'start_date'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN start_date TIMESTAMP;
    COMMENT ON COLUMN subscriptions.start_date IS 'Data de início da assinatura';
    CREATE INDEX IF NOT EXISTS idx_subscriptions_start_date ON subscriptions(start_date);
  END IF;
END $$;

-- 6. Adicionar campo end_date na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'end_date'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN end_date TIMESTAMP;
    COMMENT ON COLUMN subscriptions.end_date IS 'Data final (preenchida quando cancelada)';
    CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON subscriptions(end_date);
  END IF;
END $$;

-- 7. Adicionar campo purpose na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'purpose'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN purpose TEXT;
    COMMENT ON COLUMN subscriptions.purpose IS 'Detalhamento do propósito da assinatura';
  END IF;
END $$;

-- 8. Adicionar campo canceled_at na tabela subscriptions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'canceled_at'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN canceled_at TIMESTAMP;
    COMMENT ON COLUMN subscriptions.canceled_at IS 'Data de cancelamento';
  END IF;
END $$;

-- 9. Criar tabela subscription_renewals (Histórico de Renovações)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'subscription_renewals'
  ) THEN
    CREATE TABLE subscription_renewals (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
      renewal_date TIMESTAMP NOT NULL,
      amount DECIMAL(14, 2) NOT NULL,
      amount_usd DECIMAL(14, 2),
      exchange_rate DECIMAL(10, 4),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_subscription_renewals_subscription_id ON subscription_renewals(subscription_id);
    CREATE INDEX idx_subscription_renewals_renewal_date ON subscription_renewals(renewal_date);
    
    COMMENT ON TABLE subscription_renewals IS 'Histórico de renovações da assinatura';
    COMMENT ON COLUMN subscription_renewals.subscription_id IS 'ID da assinatura';
    COMMENT ON COLUMN subscription_renewals.renewal_date IS 'Data da renovação';
    COMMENT ON COLUMN subscription_renewals.amount IS 'Valor pago na renovação em BRL';
    COMMENT ON COLUMN subscription_renewals.amount_usd IS 'Valor pago na renovação em USD (se aplicável)';
    COMMENT ON COLUMN subscription_renewals.exchange_rate IS 'Cotação do dólar na renovação';
  END IF;
END $$;

-- 10. Criar tabela exchange_rate_history (Histórico de Cotações)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'exchange_rate_history'
  ) THEN
    CREATE TABLE exchange_rate_history (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
      date TIMESTAMP NOT NULL,
      exchange_rate DECIMAL(10, 4) NOT NULL,
      source VARCHAR(100),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_exchange_rate_history_subscription_id ON exchange_rate_history(subscription_id);
    CREATE INDEX idx_exchange_rate_history_date ON exchange_rate_history(date);
    
    COMMENT ON TABLE exchange_rate_history IS 'Histórico de cotações do dólar para assinaturas';
    COMMENT ON COLUMN exchange_rate_history.subscription_id IS 'ID da assinatura';
    COMMENT ON COLUMN exchange_rate_history.date IS 'Data da cotação';
    COMMENT ON COLUMN exchange_rate_history.exchange_rate IS 'Cotação do dólar (USD/BRL)';
    COMMENT ON COLUMN exchange_rate_history.source IS 'Fonte da cotação (ex: API, Manual)';
  END IF;
END $$;

-- 11. Adicionar campo allowed_sectors na tabela module_permissions
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'module_permissions' AND column_name = 'allowed_sectors'
  ) THEN
    ALTER TABLE module_permissions ADD COLUMN allowed_sectors TEXT[] DEFAULT '{}';
    COMMENT ON COLUMN module_permissions.allowed_sectors IS 'Setores permitidos para o usuário ver assinaturas (array vazio = ver todos)';
  END IF;
END $$;

-- ============================================
-- VERIFICAÇÃO: Verificar se tudo foi criado
-- ============================================

-- Verificar colunas da tabela subscriptions
SELECT 
  'subscriptions' as tabela,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'subscriptions'
ORDER BY ordinal_position;

-- Verificar se as novas tabelas foram criadas
SELECT 
  table_name,
  'Tabela criada com sucesso' as status
FROM information_schema.tables
WHERE table_name IN ('subscription_renewals', 'exchange_rate_history');

-- Verificar índices criados
SELECT 
  indexname,
  tablename,
  indexdef
FROM pg_indexes
WHERE tablename IN ('subscriptions', 'subscription_renewals', 'exchange_rate_history')
ORDER BY tablename, indexname;
