-- Constraint único para evitar renovações duplicadas (mesma assinatura, mesma data).
-- Necessário para processDueRenewals/quickRenew: evita race condition.
-- Execute no Supabase SQL Editor (na ordem).

-- PASSO 1: Remove duplicatas (mantém uma linha por subscription_id + renewal_date, a mais antiga por created_at)
DELETE FROM subscription_renewals
WHERE id IN (
  SELECT id FROM (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY subscription_id, renewal_date ORDER BY created_at, id) AS rn
    FROM subscription_renewals
  ) t
  WHERE t.rn > 1
);

-- PASSO 2: Cria o constraint único (só roda se ainda não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'subscription_renewals_subscription_id_renewal_date_key'
  ) THEN
    ALTER TABLE subscription_renewals
    ADD CONSTRAINT subscription_renewals_subscription_id_renewal_date_key
    UNIQUE (subscription_id, renewal_date);
  END IF;
END $$;
