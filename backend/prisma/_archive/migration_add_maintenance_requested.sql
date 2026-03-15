-- Migration: Manutenções solicitadas (ordem de serviço do checklist) com aprovação
DO $$ BEGIN
  CREATE TYPE "MaintenanceApprovalStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "maintenances"
  ADD COLUMN IF NOT EXISTS "inspection_id" TEXT,
  ADD COLUMN IF NOT EXISTS "approval_status" "MaintenanceApprovalStatus";

ALTER TABLE "maintenances"
  DROP CONSTRAINT IF EXISTS "maintenances_inspection_id_fkey";

ALTER TABLE "maintenances"
  ADD CONSTRAINT "maintenances_inspection_id_fkey"
  FOREIGN KEY ("inspection_id") REFERENCES "vehicle_inspections"("id") ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "maintenances_inspection_id_key" ON "maintenances"("inspection_id");
CREATE INDEX IF NOT EXISTS "maintenances_inspection_id_idx" ON "maintenances"("inspection_id");
CREATE INDEX IF NOT EXISTS "maintenances_approval_status_idx" ON "maintenances"("approval_status");
