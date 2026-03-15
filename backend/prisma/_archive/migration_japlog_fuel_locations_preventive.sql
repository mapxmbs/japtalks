-- JapFleet: Fuel entries, vehicle locations, preventive plans
-- Run this migration when the database is available (e.g. after prisma migrate or manually).

CREATE TABLE IF NOT EXISTS "fuel_entries" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "vehicle_id" TEXT NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "refuel_date" TIMESTAMP(3) NOT NULL,
  "liters" DECIMAL(10,2) NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "station_name" TEXT,
  "veloe_card_id" TEXT,
  "odometer_km" DECIMAL(10,2),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "vehicle_locations" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "vehicle_id" TEXT NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "lat" DECIMAL(10,7) NOT NULL,
  "lng" DECIMAL(10,7) NOT NULL,
  "recorded_at" TIMESTAMP(3) NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'mobile',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "preventive_plans" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "vehicle_id" TEXT NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "description" TEXT NOT NULL,
  "interval_km" INTEGER,
  "interval_months" INTEGER,
  "last_km" DECIMAL(10,2),
  "last_date" TIMESTAMP(3),
  "next_due_km" DECIMAL(10,2),
  "next_due_date" TIMESTAMP(3),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);

CREATE INDEX IF NOT EXISTS "fuel_entries_vehicle_id_idx" ON "fuel_entries"("vehicle_id");
CREATE INDEX IF NOT EXISTS "fuel_entries_refuel_date_idx" ON "fuel_entries"("refuel_date");
CREATE INDEX IF NOT EXISTS "vehicle_locations_vehicle_id_idx" ON "vehicle_locations"("vehicle_id");
CREATE INDEX IF NOT EXISTS "vehicle_locations_recorded_at_idx" ON "vehicle_locations"("recorded_at");
CREATE INDEX IF NOT EXISTS "preventive_plans_vehicle_id_idx" ON "preventive_plans"("vehicle_id");

-- JapFleet Mobile: Check-ins e inspeções
CREATE TABLE IF NOT EXISTS "vehicle_check_ins" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "vehicle_id" TEXT NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "user_id" TEXT NOT NULL REFERENCES "users"("id"),
  "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lat" DECIMAL(10,7),
  "lng" DECIMAL(10,7),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "vehicle_check_ins_vehicle_id_idx" ON "vehicle_check_ins"("vehicle_id");
CREATE INDEX IF NOT EXISTS "vehicle_check_ins_user_id_idx" ON "vehicle_check_ins"("user_id");
CREATE INDEX IF NOT EXISTS "vehicle_check_ins_checked_at_idx" ON "vehicle_check_ins"("checked_at");

CREATE TABLE IF NOT EXISTS "vehicle_inspections" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "vehicle_id" TEXT NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "user_id" TEXT NOT NULL REFERENCES "users"("id"),
  "inspected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "check_in_id" TEXT UNIQUE REFERENCES "vehicle_check_ins"("id"),
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "vehicle_inspections_vehicle_id_idx" ON "vehicle_inspections"("vehicle_id");
CREATE INDEX IF NOT EXISTS "vehicle_inspections_user_id_idx" ON "vehicle_inspections"("user_id");
CREATE INDEX IF NOT EXISTS "vehicle_inspections_inspected_at_idx" ON "vehicle_inspections"("inspected_at");

ALTER TABLE "files" ADD COLUMN IF NOT EXISTS "vehicle_inspection_id" TEXT REFERENCES "vehicle_inspections"("id") ON DELETE CASCADE;
