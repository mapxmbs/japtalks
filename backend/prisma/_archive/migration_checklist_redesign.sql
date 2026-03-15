-- Migration: Checklist Redesign (templates, grupos, designações, revisão, motoristas)
-- Aplicar após migration_add_drivers.sql e migration_add_checklist.sql

-- Enums
DO $$ BEGIN
  CREATE TYPE "InspectionReviewStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "GroupType" AS ENUM ('DRIVER', 'REGION', 'VEHICLE_TYPE', 'CUSTOM');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "ChecklistAssignmentStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Tabela checklist_templates
CREATE TABLE IF NOT EXISTS checklist_templates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Garantir coluna created_by_id (caso a tabela já exista de execução anterior sem ela)
ALTER TABLE checklist_templates ADD COLUMN IF NOT EXISTS created_by_id TEXT REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_checklist_templates_created_by ON checklist_templates(created_by_id);
CREATE INDEX IF NOT EXISTS idx_checklist_templates_is_active ON checklist_templates(is_active);

-- Tabela checklist_groups
CREATE TABLE IF NOT EXISTS checklist_groups (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  type "GroupType" NOT NULL DEFAULT 'CUSTOM',
  metadata JSONB,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Colunas em checklist_sections
ALTER TABLE checklist_sections ADD COLUMN IF NOT EXISTS template_id TEXT REFERENCES checklist_templates(id) ON DELETE SET NULL;
ALTER TABLE checklist_sections ADD COLUMN IF NOT EXISTS responsible_group_id TEXT REFERENCES checklist_groups(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_checklist_sections_template_id ON checklist_sections(template_id);
CREATE INDEX IF NOT EXISTS idx_checklist_sections_responsible_group_id ON checklist_sections(responsible_group_id);

-- Colunas em checklist_template_items
ALTER TABLE checklist_template_items ADD COLUMN IF NOT EXISTS "order" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE checklist_template_items ADD COLUMN IF NOT EXISTS is_required BOOLEAN NOT NULL DEFAULT false;

-- Tabela vehicle_groups (N:N grupo-veículo)
CREATE TABLE IF NOT EXISTS vehicle_groups (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  group_id TEXT NOT NULL REFERENCES checklist_groups(id) ON DELETE CASCADE,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(group_id, vehicle_id)
);
CREATE INDEX IF NOT EXISTS idx_vehicle_groups_group_id ON vehicle_groups(group_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_groups_vehicle_id ON vehicle_groups(vehicle_id);

-- Colunas em drivers (tabela já existe em migration_add_drivers)
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS region TEXT;

-- Tabela driver_groups (N:N grupo-motorista)
CREATE TABLE IF NOT EXISTS driver_groups (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  group_id TEXT NOT NULL REFERENCES checklist_groups(id) ON DELETE CASCADE,
  driver_id TEXT NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(group_id, driver_id)
);
CREATE INDEX IF NOT EXISTS idx_driver_groups_group_id ON driver_groups(group_id);
CREATE INDEX IF NOT EXISTS idx_driver_groups_driver_id ON driver_groups(driver_id);

-- Tabela vehicle_drivers (vínculo veículo-motorista)
CREATE TABLE IF NOT EXISTS vehicle_drivers (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  driver_id TEXT NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(vehicle_id, driver_id)
);
CREATE INDEX IF NOT EXISTS idx_vehicle_drivers_vehicle_id ON vehicle_drivers(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_drivers_driver_id ON vehicle_drivers(driver_id);

-- Tabela checklist_assignments
CREATE TABLE IF NOT EXISTS checklist_assignments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  template_id TEXT NOT NULL REFERENCES checklist_templates(id) ON DELETE CASCADE,
  assigned_to_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  group_id TEXT REFERENCES checklist_groups(id) ON DELETE SET NULL,
  due_date TIMESTAMP(3),
  status "ChecklistAssignmentStatus" NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
-- Garantir coluna created_by_id (caso a tabela já exista de execução anterior sem ela)
ALTER TABLE checklist_assignments ADD COLUMN IF NOT EXISTS created_by_id TEXT REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_checklist_assignments_template_id ON checklist_assignments(template_id);
CREATE INDEX IF NOT EXISTS idx_checklist_assignments_assigned_to ON checklist_assignments(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_checklist_assignments_group_id ON checklist_assignments(group_id);
CREATE INDEX IF NOT EXISTS idx_checklist_assignments_status ON checklist_assignments(status);

-- Colunas em vehicle_inspections
ALTER TABLE vehicle_inspections ADD COLUMN IF NOT EXISTS template_id TEXT REFERENCES checklist_templates(id) ON DELETE SET NULL;
ALTER TABLE vehicle_inspections ADD COLUMN IF NOT EXISTS assignment_id TEXT REFERENCES checklist_assignments(id) ON DELETE SET NULL;
ALTER TABLE vehicle_inspections ADD COLUMN IF NOT EXISTS review_status "InspectionReviewStatus" DEFAULT 'PENDING_REVIEW';
ALTER TABLE vehicle_inspections ADD COLUMN IF NOT EXISTS reviewed_by_id TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE vehicle_inspections ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP(3);
ALTER TABLE vehicle_inspections ADD COLUMN IF NOT EXISTS review_notes TEXT;
CREATE INDEX IF NOT EXISTS idx_vehicle_inspections_template_id ON vehicle_inspections(template_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_inspections_assignment_id ON vehicle_inspections(assignment_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_inspections_review_status ON vehicle_inspections(review_status);

-- Colunas em vehicles
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS region TEXT;
