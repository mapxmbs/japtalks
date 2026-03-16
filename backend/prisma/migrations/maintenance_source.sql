-- Migration: maintenance_source
-- Adiciona coluna source para distinguir manutenções manuais das solicitadas pelo checklist
-- Aplicar com: psql ou Supabase SQL Editor

ALTER TABLE "maintenances"
  ADD COLUMN IF NOT EXISTS "source" VARCHAR(20) NOT NULL DEFAULT 'MANUAL';

-- Atualiza registros antigos criados pelo checklist (via notes) para CHECKLIST
UPDATE "maintenances"
  SET "source" = 'CHECKLIST'
  WHERE "notes" LIKE 'Gerado a partir do checklist de inspeção%';

COMMENT ON COLUMN "maintenances"."source" IS 'Origem da manutenção: MANUAL (cadastro manual/planilha) ou CHECKLIST (ordem de serviço do checklist)';
