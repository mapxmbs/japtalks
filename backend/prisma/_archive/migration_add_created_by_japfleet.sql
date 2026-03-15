-- JapFleet: createdBy em vehicles e fuel_entries para log de quem cadastrou (users.id é TEXT)
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE fuel_entries ADD COLUMN IF NOT EXISTS created_by TEXT REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_vehicles_created_by ON vehicles(created_by);
CREATE INDEX IF NOT EXISTS idx_fuel_entries_created_by ON fuel_entries(created_by);
