-- =============================================================================
-- QUERY COMPLETA: Gestão de Assinaturas - Banco de Produção (Supabase)
-- =============================================================================
-- Gerado a partir das migrations do projeto. Idempotente: pode rodar várias vezes.
-- Execute no SQL Editor do Supabase (projeto de produção).
-- Ordem: 1) Tabelas base  2) Colunas extras  3) module_permissions  4) files
-- =============================================================================

DO $$
BEGIN
  -- ---------------------------------------------------------------------------
  -- 0. ENUM SubscriptionStatus
  -- ---------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SubscriptionStatus') THEN
    CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELED');
  END IF;

  -- ---------------------------------------------------------------------------
  -- 1. TABELA cards
  -- ---------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'cards') THEN
    CREATE TABLE cards (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
      name TEXT NOT NULL,
      last_digits TEXT NOT NULL,
      user_id TEXT NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX cards_user_id_idx ON cards(user_id);
    CREATE INDEX cards_is_active_idx ON cards(is_active);
    CREATE UNIQUE INDEX cards_user_id_last_digits_key ON cards(user_id, last_digits);
    COMMENT ON TABLE cards IS 'Cartões de crédito dos usuários (Gestão de Assinaturas)';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'cards' AND constraint_name = 'cards_user_id_fkey') THEN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users') THEN
      ALTER TABLE cards ADD CONSTRAINT cards_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END IF;

  -- ---------------------------------------------------------------------------
  -- 2. TABELA subscriptions
  -- ---------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'subscriptions') THEN
    CREATE TABLE subscriptions (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
      service_name TEXT NOT NULL,
      amount DECIMAL(14,2) NOT NULL,
      due_day INTEGER NOT NULL,
      card_id TEXT NOT NULL,
      status "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
      user_id TEXT NOT NULL,
      created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX subscriptions_card_id_idx ON subscriptions(card_id);
    CREATE INDEX subscriptions_user_id_idx ON subscriptions(user_id);
    CREATE INDEX subscriptions_status_idx ON subscriptions(status);
    CREATE INDEX subscriptions_due_day_idx ON subscriptions(due_day);
    COMMENT ON TABLE subscriptions IS 'Assinaturas recorrentes vinculadas a cartões';
  END IF;

  -- FKs subscriptions
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'subscriptions' AND constraint_name = 'subscriptions_card_id_fkey') THEN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'cards') THEN
      ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_card_id_fkey FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'subscriptions' AND constraint_name = 'subscriptions_user_id_fkey') THEN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users') THEN
      ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END IF;

  -- Colunas extras em subscriptions
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'sector') THEN
    ALTER TABLE subscriptions ADD COLUMN sector VARCHAR(100) NOT NULL DEFAULT 'Financeiro';
    CREATE INDEX IF NOT EXISTS idx_subscriptions_sector ON subscriptions(sector);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'amount_usd') THEN
    ALTER TABLE subscriptions ADD COLUMN amount_usd DECIMAL(14, 2);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'exchange_rate') THEN
    ALTER TABLE subscriptions ADD COLUMN exchange_rate DECIMAL(10, 4);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'responsible_name') THEN
    ALTER TABLE subscriptions ADD COLUMN responsible_name VARCHAR(255);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'start_date') THEN
    ALTER TABLE subscriptions ADD COLUMN start_date TIMESTAMP;
    CREATE INDEX IF NOT EXISTS idx_subscriptions_start_date ON subscriptions(start_date);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'end_date') THEN
    ALTER TABLE subscriptions ADD COLUMN end_date TIMESTAMP;
    CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON subscriptions(end_date);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'purpose') THEN
    ALTER TABLE subscriptions ADD COLUMN purpose TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'canceled_at') THEN
    ALTER TABLE subscriptions ADD COLUMN canceled_at TIMESTAMP;
  END IF;

  -- department_id (visibilidade por departamento)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'department_id') THEN
    ALTER TABLE subscriptions ADD COLUMN department_id TEXT;
    CREATE INDEX IF NOT EXISTS subscriptions_department_id_idx ON subscriptions(department_id);
    COMMENT ON COLUMN subscriptions.department_id IS 'Departamento dono da assinatura – visibilidade por gestor/membro';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'departments')
     AND NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'subscriptions' AND constraint_name = 'subscriptions_department_id_fkey') THEN
    ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_department_id_fkey
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  -- Backfill department_id pelo setor (sector = departments.name)
  UPDATE subscriptions s
  SET department_id = (SELECT d.id FROM departments d WHERE TRIM(d.name) = TRIM(s.sector) LIMIT 1)
  WHERE s.department_id IS NULL
    AND EXISTS (SELECT 1 FROM departments d WHERE TRIM(d.name) = TRIM(s.sector));

  -- ---------------------------------------------------------------------------
  -- 3. TABELA subscription_renewals
  -- ---------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'subscription_renewals') THEN
    CREATE TABLE subscription_renewals (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
      subscription_id TEXT NOT NULL,
      renewal_date TIMESTAMP NOT NULL,
      amount DECIMAL(14, 2) NOT NULL,
      amount_usd DECIMAL(14, 2),
      exchange_rate DECIMAL(10, 4),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      CONSTRAINT subscription_renewals_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
    );
    CREATE INDEX idx_subscription_renewals_subscription_id ON subscription_renewals(subscription_id);
    CREATE INDEX idx_subscription_renewals_renewal_date ON subscription_renewals(renewal_date);
    COMMENT ON TABLE subscription_renewals IS 'Histórico de renovações da assinatura';
  END IF;

  -- ---------------------------------------------------------------------------
  -- 4. TABELA exchange_rate_history
  -- ---------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'exchange_rate_history') THEN
    CREATE TABLE exchange_rate_history (
      id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
      subscription_id TEXT NOT NULL,
      date TIMESTAMP NOT NULL,
      exchange_rate DECIMAL(10, 4) NOT NULL,
      source VARCHAR(100),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      CONSTRAINT exchange_rate_history_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
    );
    CREATE INDEX idx_exchange_rate_history_subscription_id ON exchange_rate_history(subscription_id);
    CREATE INDEX idx_exchange_rate_history_date ON exchange_rate_history(date);
    COMMENT ON TABLE exchange_rate_history IS 'Histórico de cotações do dólar para assinaturas';
  END IF;

  -- ---------------------------------------------------------------------------
  -- 5. module_permissions (colunas Gestão de Assinaturas)
  -- ---------------------------------------------------------------------------
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'module_permissions') THEN
    -- Se a tabela não existir, não adicionamos colunas aqui (outra migration a cria)
    NULL;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'can_access_subscriptions') THEN
      ALTER TABLE module_permissions ADD COLUMN can_access_subscriptions BOOLEAN NOT NULL DEFAULT false;
      COMMENT ON COLUMN module_permissions.can_access_subscriptions IS 'Acesso a Gestão de Assinaturas no módulo JAPPay';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'allowed_sectors') THEN
      ALTER TABLE module_permissions ADD COLUMN allowed_sectors TEXT[] DEFAULT '{}';
      COMMENT ON COLUMN module_permissions.allowed_sectors IS 'Setores permitidos para ver assinaturas (array vazio = todos)';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'can_view_all_subscriptions') THEN
      ALTER TABLE module_permissions ADD COLUMN can_view_all_subscriptions BOOLEAN NOT NULL DEFAULT false;
      COMMENT ON COLUMN module_permissions.can_view_all_subscriptions IS 'Ver assinaturas de todos os departamentos';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'allowed_department_ids') THEN
      ALTER TABLE module_permissions ADD COLUMN allowed_department_ids TEXT[] NOT NULL DEFAULT '{}';
      COMMENT ON COLUMN module_permissions.allowed_department_ids IS 'IDs dos departamentos que o usuário pode ver nas assinaturas (além de gestor/membro)';
    END IF;
  END IF;

  -- ---------------------------------------------------------------------------
  -- 6. Tabela files (colunas para comprovantes de assinatura)
  -- ---------------------------------------------------------------------------
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'files') THEN
    -- subscription_renewal_id (comprovante de renovação)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'files' AND column_name = 'subscription_renewal_id') THEN
      ALTER TABLE files ADD COLUMN subscription_renewal_id TEXT;
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'subscription_renewals') THEN
        ALTER TABLE files ADD CONSTRAINT files_subscription_renewal_id_fkey
          FOREIGN KEY (subscription_renewal_id) REFERENCES subscription_renewals(id) ON DELETE CASCADE;
      END IF;
      CREATE INDEX IF NOT EXISTS idx_files_subscription_renewal_id ON files(subscription_renewal_id);
      COMMENT ON COLUMN files.subscription_renewal_id IS 'Comprovante de pagamento da renovação (Gestão de Assinaturas)';
    END IF;

    -- subscription_id (comprovante de criação da assinatura, 1:1)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'files' AND column_name = 'subscription_id') THEN
      ALTER TABLE files ADD COLUMN subscription_id TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS files_subscription_id_key ON files(subscription_id) WHERE subscription_id IS NOT NULL;
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'subscriptions') THEN
        ALTER TABLE files ADD CONSTRAINT files_subscription_id_fkey
          FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL ON UPDATE CASCADE;
      END IF;
      COMMENT ON COLUMN files.subscription_id IS 'Comprovante de criação da assinatura (1:1)';
    ELSE
      -- Garantir tipo TEXT e FK se a coluna já existia (ex. como UUID)
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'files' AND column_name = 'subscription_id' AND data_type = 'uuid') THEN
        ALTER TABLE files ALTER COLUMN subscription_id TYPE TEXT USING subscription_id::TEXT;
      END IF;
      CREATE UNIQUE INDEX IF NOT EXISTS files_subscription_id_key ON files(subscription_id) WHERE subscription_id IS NOT NULL;
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'subscriptions')
         AND NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'files' AND constraint_name = 'files_subscription_id_fkey') THEN
        ALTER TABLE files ADD CONSTRAINT files_subscription_id_fkey
          FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL ON UPDATE CASCADE;
      END IF;
    END IF;
  END IF;

END $$;

-- =============================================================================
-- Verificação (opcional): listar estrutura das tabelas da Gestão de Assinaturas
-- =============================================================================
/*
SELECT 'subscriptions' AS tabela, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'subscriptions'
ORDER BY ordinal_position;

SELECT 'subscription_renewals' AS tabela, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'subscription_renewals'
ORDER BY ordinal_position;

SELECT 'module_permissions (assinaturas)' AS tabela, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'module_permissions'
  AND column_name IN ('can_access_subscriptions', 'allowed_sectors', 'can_view_all_subscriptions', 'allowed_department_ids')
ORDER BY column_name;
*/
