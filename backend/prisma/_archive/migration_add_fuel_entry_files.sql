-- Migration: Anexos em abastecimentos (FuelEntry)
-- Permite vincular arquivos (nota fiscal, foto do painel, etc.) a um fuel_entry.

ALTER TABLE "files"
  ADD COLUMN IF NOT EXISTS "fuel_entry_id" TEXT;

ALTER TABLE "files"
  DROP CONSTRAINT IF EXISTS "files_fuel_entry_id_fkey";

ALTER TABLE "files"
  ADD CONSTRAINT "files_fuel_entry_id_fkey"
  FOREIGN KEY ("fuel_entry_id") REFERENCES "fuel_entries"("id") ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS "files_fuel_entry_id_idx" ON "files"("fuel_entry_id");
