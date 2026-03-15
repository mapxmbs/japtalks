-- Migration: Tipo de inspeção (periódico, pré-entrega, pós-entrega)
DO $$ BEGIN
  CREATE TYPE "InspectionType" AS ENUM ('PERIODIC', 'PRE_DELIVERY', 'POST_DELIVERY');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "vehicle_inspections"
  ADD COLUMN IF NOT EXISTS "inspection_type" "InspectionType" NOT NULL DEFAULT 'PERIODIC';

CREATE INDEX IF NOT EXISTS "vehicle_inspections_inspection_type_idx" ON "vehicle_inspections"("inspection_type");
