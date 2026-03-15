-- ============================================
-- COLE ESTA QUERY NO SQL EDITOR DO SUPABASE
-- ============================================
-- Esta query adiciona todos os novos campos e tabelas necessárias
-- É segura para executar múltiplas vezes (não duplica dados)

-- 1. Adicionar campo sector
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'sector') THEN
    ALTER TABLE subscriptions ADD COLUMN sector VARCHAR(100) NOT NULL DEFAULT 'Financeiro';
    CREATE INDEX IF NOT EXISTS idx_subscriptions_sector ON subscriptions(sector);
  END IF;
END $$;

-- 2. Adicionar campo amount_usd
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'amount_usd') THEN
    ALTER TABLE subscriptions ADD COLUMN amount_usd DECIMAL(14, 2);
  END IF;
END $$;

-- 3. Adicionar campo exchange_rate
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'exchange_rate') THEN
    ALTER TABLE subscriptions ADD COLUMN exchange_rate DECIMAL(10, 4);
  END IF;
END $$;

-- 4. Adicionar campo responsible_name
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'responsible_name') THEN
    ALTER TABLE subscriptions ADD COLUMN responsible_name VARCHAR(255);
  END IF;
END $$;

-- 5. Adicionar campo start_date
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'start_date') THEN
    ALTER TABLE subscriptions ADD COLUMN start_date TIMESTAMP;
    CREATE INDEX IF NOT EXISTS idx_subscriptions_start_date ON subscriptions(start_date);
  END IF;
END $$;

-- 6. Adicionar campo end_date
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'end_date') THEN
    ALTER TABLE subscriptions ADD COLUMN end_date TIMESTAMP;
    CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON subscriptions(end_date);
  END IF;
END $$;

-- 7. Adicionar campo purpose
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'purpose') THEN
    ALTER TABLE subscriptions ADD COLUMN purpose TEXT;
  END IF;
END $$;

-- 8. Adicionar campo canceled_at
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'canceled_at') THEN
    ALTER TABLE subscriptions ADD COLUMN canceled_at TIMESTAMP;
  END IF;
END $$;

-- 9. Criar tabela subscription_renewals
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'subscription_renewals') THEN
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
  END IF;
END $$;

-- 10. Criar tabela exchange_rate_history
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'exchange_rate_history') THEN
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
  END IF;
END $$;

-- 11. Adicionar campo allowed_sectors na module_permissions
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'module_permissions' AND column_name = 'allowed_sectors') THEN
    ALTER TABLE module_permissions ADD COLUMN allowed_sectors TEXT[] DEFAULT '{}';
  END IF;
END $$;
