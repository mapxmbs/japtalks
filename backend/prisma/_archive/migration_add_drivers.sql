-- JapFleet: Cadastro de motoristas e vínculo na inspeção (checklist)
CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  document TEXT,
  phone TEXT,
  user_id TEXT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_drivers_user_id ON drivers(user_id);

ALTER TABLE vehicle_inspections ADD COLUMN IF NOT EXISTS driver_id TEXT REFERENCES drivers(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_vehicle_inspections_driver_id ON vehicle_inspections(driver_id);
