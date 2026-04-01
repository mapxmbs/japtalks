-- Adiciona colunas de Gestão de Assinaturas (JAPPay) na tabela module_permissions.
-- Execute no Supabase SQL Editor ou via psql. Idempotente: pode rodar mais de uma vez.

-- can_access_subscriptions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'can_access_subscriptions'
  ) THEN
    ALTER TABLE module_permissions ADD COLUMN can_access_subscriptions BOOLEAN NOT NULL DEFAULT false;
    RAISE NOTICE 'Coluna can_access_subscriptions adicionada.';
  END IF;
END $$;

-- can_view_all_subscriptions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'can_view_all_subscriptions'
  ) THEN
    ALTER TABLE module_permissions ADD COLUMN can_view_all_subscriptions BOOLEAN NOT NULL DEFAULT false;
    RAISE NOTICE 'Coluna can_view_all_subscriptions adicionada.';
  END IF;
END $$;

-- allowed_sectors (TEXT[] para setores permitidos)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'allowed_sectors'
  ) THEN
    ALTER TABLE module_permissions ADD COLUMN allowed_sectors TEXT[] DEFAULT '{}';
    RAISE NOTICE 'Coluna allowed_sectors adicionada.';
  END IF;
END $$;

-- allowed_department_ids (TEXT[] para IDs de departamentos)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'module_permissions' AND column_name = 'allowed_department_ids'
  ) THEN
    ALTER TABLE module_permissions ADD COLUMN allowed_department_ids TEXT[] NOT NULL DEFAULT '{}';
    RAISE NOTICE 'Coluna allowed_department_ids adicionada.';
  END IF;
END $$;
