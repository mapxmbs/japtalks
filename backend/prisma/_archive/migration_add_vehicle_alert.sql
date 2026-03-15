-- Migration: Adicionar modelo VehicleAlert para sistema de confirmação de alertas
-- Data: 2025-02-18

-- Criar tabela vehicle_alerts
CREATE TABLE IF NOT EXISTS "vehicle_alerts" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "alert_type" TEXT NOT NULL,
  "vehicle_id" TEXT,
  "reference_id" TEXT,
  "severity" TEXT DEFAULT 'warning' NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "is_resolved" BOOLEAN DEFAULT false NOT NULL,
  "resolved_by" TEXT,
  "resolved_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE,
  FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL
);

-- Criar índices
CREATE INDEX IF NOT EXISTS "vehicle_alerts_vehicle_id_idx" ON "vehicle_alerts"("vehicle_id");
CREATE INDEX IF NOT EXISTS "vehicle_alerts_alert_type_idx" ON "vehicle_alerts"("alert_type");
CREATE INDEX IF NOT EXISTS "vehicle_alerts_is_resolved_idx" ON "vehicle_alerts"("is_resolved");
CREATE INDEX IF NOT EXISTS "vehicle_alerts_created_at_idx" ON "vehicle_alerts"("created_at");

-- Comentários
COMMENT ON TABLE "vehicle_alerts" IS 'Alertas de veículos (preventivos vencidos, manutenções atrasadas, garantias expirando)';
COMMENT ON COLUMN "vehicle_alerts"."alert_type" IS 'Tipo: preventive_overdue, maintenance_overdue, warranty_expiring';
COMMENT ON COLUMN "vehicle_alerts"."reference_id" IS 'ID do plano/manutenção/garantia relacionado';
COMMENT ON COLUMN "vehicle_alerts"."severity" IS 'danger, warning, info';
