-- Migration: Adicionar tabelas de Cartões e Assinaturas
-- Data: 2026-01-21
-- Execute esta query diretamente no Supabase SQL Editor

-- Criar enum para status de assinatura
DO $$ BEGIN
    CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Criar tabela de Cartões
CREATE TABLE IF NOT EXISTS "cards" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "last_digits" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cards_pkey" PRIMARY KEY ("id")
);

-- Criar tabela de Assinaturas
CREATE TABLE IF NOT EXISTS "subscriptions" (
    "id" TEXT NOT NULL,
    "service_name" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "due_day" INTEGER NOT NULL,
    "card_id" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- Criar índices
CREATE INDEX IF NOT EXISTS "cards_user_id_idx" ON "cards"("user_id");
CREATE INDEX IF NOT EXISTS "cards_is_active_idx" ON "cards"("is_active");
CREATE UNIQUE INDEX IF NOT EXISTS "cards_user_id_last_digits_key" ON "cards"("user_id", "last_digits");

CREATE INDEX IF NOT EXISTS "subscriptions_card_id_idx" ON "subscriptions"("card_id");
CREATE INDEX IF NOT EXISTS "subscriptions_user_id_idx" ON "subscriptions"("user_id");
CREATE INDEX IF NOT EXISTS "subscriptions_status_idx" ON "subscriptions"("status");
CREATE INDEX IF NOT EXISTS "subscriptions_due_day_idx" ON "subscriptions"("due_day");

-- Adicionar foreign keys
DO $$ BEGIN
    ALTER TABLE "cards" ADD CONSTRAINT "cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "cards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Comentários para documentação
COMMENT ON TABLE "cards" IS 'Cartões de crédito dos usuários';
COMMENT ON COLUMN "cards"."name" IS 'Nome do cartão (ex: "Nubank", "Inter")';
COMMENT ON COLUMN "cards"."last_digits" IS 'Últimos 4 dígitos do cartão';
COMMENT ON COLUMN "cards"."is_active" IS 'Se o cartão está ativo';

COMMENT ON TABLE "subscriptions" IS 'Assinaturas recorrentes vinculadas a cartões';
COMMENT ON COLUMN "subscriptions"."service_name" IS 'Nome do serviço (ex: "Cursor AI", "Spotify")';
COMMENT ON COLUMN "subscriptions"."amount" IS 'Valor mensal da assinatura';
COMMENT ON COLUMN "subscriptions"."due_day" IS 'Dia do mês em que a cobrança cai (1-31)';
COMMENT ON COLUMN "subscriptions"."status" IS 'Status da assinatura: ACTIVE ou CANCELED';
