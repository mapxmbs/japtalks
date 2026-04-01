-- =============================================
-- Migração: wellness_bookings
-- Espaço Bem Estar - Agendamento de sessões
-- =============================================

-- Criar tabela
CREATE TABLE IF NOT EXISTS "wellness_bookings" (
    "id"                              TEXT NOT NULL DEFAULT gen_random_uuid(),
    "date"                            DATE NOT NULL,
    "start_time"                      TEXT NOT NULL,
    "end_time"                        TEXT NOT NULL,
    "service_type"                    TEXT NOT NULL,
    "location"                        TEXT NOT NULL,
    "duration_minutes"                INTEGER NOT NULL,
    "status"                          TEXT NOT NULL DEFAULT 'confirmed',
    "calendar_event_id"               TEXT,
    "professional_calendar_event_id"  TEXT,
    "user_id"                         TEXT NOT NULL,
    "cancelled_at"                    TIMESTAMP(3),
    "cancelled_by"                    TEXT,
    "created_at"                      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"                      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wellness_bookings_pkey" PRIMARY KEY ("id")
);

-- FK para users
ALTER TABLE "wellness_bookings"
    ADD CONSTRAINT "wellness_bookings_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- Índices
CREATE INDEX IF NOT EXISTS "wellness_bookings_user_id_idx" ON "wellness_bookings"("user_id");
CREATE INDEX IF NOT EXISTS "wellness_bookings_date_idx" ON "wellness_bookings"("date");

-- Unique: mesmo horário/local/status não pode ter duplicata
CREATE UNIQUE INDEX IF NOT EXISTS "unique_active_booking"
    ON "wellness_bookings"("date", "start_time", "location", "status");

-- =============================================
-- Verificação
-- =============================================
-- Execute após a migração para confirmar:
--
-- SELECT table_name, column_name, data_type, is_nullable
-- FROM information_schema.columns
-- WHERE table_name = 'wellness_bookings'
-- ORDER BY ordinal_position;
