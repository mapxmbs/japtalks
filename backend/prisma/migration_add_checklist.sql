-- Migration: Checklist de inspeção JapFleet (seções, template, extensão vehicle_inspections)
-- Data: 2026-02-24

-- Enum para status da inspeção
DO $$ BEGIN
  CREATE TYPE "InspectionStatus" AS ENUM ('DRAFT', 'COMPLETED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Tabela de seções do checklist (template)
CREATE TABLE IF NOT EXISTS "checklist_sections" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "name" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de itens do template por seção
CREATE TABLE IF NOT EXISTS "checklist_template_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "section_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "requires_photo" BOOLEAN NOT NULL DEFAULT false,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "checklist_template_items_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "checklist_sections"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "checklist_template_items_section_id_idx" ON "checklist_template_items"("section_id");

-- Colunas novas em vehicle_inspections (checklist execution)
ALTER TABLE "vehicle_inspections"
  ADD COLUMN IF NOT EXISTS "status" "InspectionStatus",
  ADD COLUMN IF NOT EXISTS "score" DECIMAL(5,2),
  ADD COLUMN IF NOT EXISTS "duration_seconds" INTEGER,
  ADD COLUMN IF NOT EXISTS "signature_file_id" TEXT,
  ADD COLUMN IF NOT EXISTS "final_notes" TEXT,
  ADD COLUMN IF NOT EXISTS "steps_data" JSONB,
  ADD COLUMN IF NOT EXISTS "completed_at" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "vehicle_inspections_status_idx" ON "vehicle_inspections"("status");
