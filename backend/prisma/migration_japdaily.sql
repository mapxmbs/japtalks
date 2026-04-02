-- JapDaily: Enums
DO $$ BEGIN
  CREATE TYPE "DailyTaskStatus" AS ENUM ('ABERTA','EM_ANDAMENTO','BLOQUEADA','AGUARDANDO_APROVACAO','APROVADA','DEVOLVIDA','CONCLUIDA','CANCELADA');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyTaskPriority" AS ENUM ('BAIXA','NORMAL','ALTA','URGENTE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyTaskComplexity" AS ENUM ('SIMPLES','MEDIA','ESTRATEGICA');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyMeetingStatus" AS ENUM ('AGENDADA','EM_ANDAMENTO','CONCLUIDA','CANCELADA');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyDeliberationStatus" AS ENUM ('PENDENTE','EM_VOTACAO','APROVADA','REJEITADA','EM_EXECUCAO','CONCLUIDA');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyVoteChoice" AS ENUM ('FAVOR','CONTRA','ABSTENCAO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyAlertSeverity" AS ENUM ('CRITICAL','WARNING','INFO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyAlertType" AS ENUM ('OVERDUE','SCORE_LOW','BLOCKED','NO_DEADLINE','APPROVAL_PENDING','SCORE_CRITICAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DailyAlertStatus" AS ENUM ('ATIVO','SILENCIADO','RESOLVIDO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- DailyArea
CREATE TABLE IF NOT EXISTS "daily_areas" (
  "id"          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "label"       TEXT NOT NULL UNIQUE,
  "gestor_tipo" TEXT NOT NULL,
  "manager_id"  TEXT REFERENCES "users"("id") ON DELETE SET NULL,
  "is_active"   BOOLEAN NOT NULL DEFAULT true
);

-- DailyTask
CREATE TABLE IF NOT EXISTS "daily_tasks" (
  "id"             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "title"          TEXT NOT NULL,
  "description"    TEXT,
  "area_id"        TEXT NOT NULL REFERENCES "daily_areas"("id") ON DELETE CASCADE,
  "status"         "DailyTaskStatus" NOT NULL DEFAULT 'ABERTA',
  "priority"       "DailyTaskPriority" NOT NULL DEFAULT 'NORMAL',
  "complexity"     "DailyTaskComplexity" NOT NULL DEFAULT 'SIMPLES',
  "origin"         TEXT NOT NULL DEFAULT 'Auto-registro',
  "tags"           TEXT[] DEFAULT '{}',
  "due_date"       TIMESTAMPTZ,
  "assigned_to_id" TEXT REFERENCES "users"("id") ON DELETE SET NULL,
  "created_by_id"  TEXT NOT NULL REFERENCES "users"("id"),
  "completed_at"   TIMESTAMPTZ,
  "created_at"     TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "daily_tasks_area_id_idx" ON "daily_tasks"("area_id");
CREATE INDEX IF NOT EXISTS "daily_tasks_assigned_to_id_idx" ON "daily_tasks"("assigned_to_id");
CREATE INDEX IF NOT EXISTS "daily_tasks_status_idx" ON "daily_tasks"("status");
CREATE INDEX IF NOT EXISTS "daily_tasks_due_date_idx" ON "daily_tasks"("due_date");

-- DailyTaskHistory
CREATE TABLE IF NOT EXISTS "daily_task_history" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "task_id"       TEXT NOT NULL REFERENCES "daily_tasks"("id") ON DELETE CASCADE,
  "from_status"   "DailyTaskStatus" NOT NULL,
  "to_status"     "DailyTaskStatus" NOT NULL,
  "changed_by_id" TEXT NOT NULL REFERENCES "users"("id"),
  "changed_at"    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "daily_task_history_task_id_idx" ON "daily_task_history"("task_id");

-- DailyScore
CREATE TABLE IF NOT EXISTS "daily_scores" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id"    TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "area_id"    TEXT NOT NULL REFERENCES "daily_areas"("id") ON DELETE CASCADE,
  "date"       DATE NOT NULL,
  "score"      INTEGER NOT NULL,
  "week_trend" INTEGER NOT NULL DEFAULT 0,
  UNIQUE("user_id", "area_id", "date")
);
CREATE INDEX IF NOT EXISTS "daily_scores_area_date_idx" ON "daily_scores"("area_id", "date");

-- DailyMeeting
CREATE TABLE IF NOT EXISTS "daily_meetings" (
  "id"                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "title"              TEXT NOT NULL,
  "area_id"            TEXT NOT NULL REFERENCES "daily_areas"("id") ON DELETE CASCADE,
  "date"               DATE NOT NULL,
  "time"               TEXT NOT NULL,
  "duration"           TEXT NOT NULL,
  "status"             "DailyMeetingStatus" NOT NULL DEFAULT 'AGENDADA',
  "recording_url"      TEXT,
  "transcription_text" TEXT,
  "ata_content"        TEXT,
  "ata_generated_at"   TIMESTAMPTZ,
  "created_by_id"      TEXT NOT NULL REFERENCES "users"("id"),
  "created_at"         TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "daily_meetings_area_id_idx" ON "daily_meetings"("area_id");
CREATE INDEX IF NOT EXISTS "daily_meetings_date_idx" ON "daily_meetings"("date");

-- DailyMeetingParticipant
CREATE TABLE IF NOT EXISTS "daily_meeting_participants" (
  "meeting_id" TEXT NOT NULL REFERENCES "daily_meetings"("id") ON DELETE CASCADE,
  "user_id"    TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  PRIMARY KEY ("meeting_id", "user_id")
);

-- DailyMeetingTask
CREATE TABLE IF NOT EXISTS "daily_meeting_tasks" (
  "meeting_id" TEXT NOT NULL REFERENCES "daily_meetings"("id") ON DELETE CASCADE,
  "task_id"    TEXT NOT NULL REFERENCES "daily_tasks"("id") ON DELETE CASCADE,
  PRIMARY KEY ("meeting_id", "task_id")
);

-- DailyDeliberation
CREATE TABLE IF NOT EXISTS "daily_deliberations" (
  "id"             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "title"          TEXT NOT NULL,
  "description"    TEXT,
  "area_id"        TEXT NOT NULL REFERENCES "daily_areas"("id") ON DELETE CASCADE,
  "date"           DATE NOT NULL,
  "status"         "DailyDeliberationStatus" NOT NULL DEFAULT 'PENDENTE',
  "responsible_id" TEXT NOT NULL REFERENCES "users"("id"),
  "deadline"       TIMESTAMPTZ,
  "created_by_id"  TEXT NOT NULL REFERENCES "users"("id"),
  "created_at"     TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "daily_deliberations_area_id_idx" ON "daily_deliberations"("area_id");

-- DailyVote
CREATE TABLE IF NOT EXISTS "daily_votes" (
  "id"              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "deliberation_id" TEXT NOT NULL REFERENCES "daily_deliberations"("id") ON DELETE CASCADE,
  "voter_id"        TEXT NOT NULL REFERENCES "users"("id"),
  "vote"            "DailyVoteChoice" NOT NULL,
  UNIQUE("deliberation_id", "voter_id")
);

-- DailyAlert
CREATE TABLE IF NOT EXISTS "daily_alerts" (
  "id"             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "type"           "DailyAlertType" NOT NULL,
  "severity"       "DailyAlertSeverity" NOT NULL,
  "title"          TEXT NOT NULL,
  "description"    TEXT,
  "person_id"      TEXT NOT NULL REFERENCES "users"("id"),
  "area_id"        TEXT NOT NULL REFERENCES "daily_areas"("id") ON DELETE CASCADE,
  "task_id"        TEXT,
  "status"         "DailyAlertStatus" NOT NULL DEFAULT 'ATIVO',
  "silenced_by_id" TEXT REFERENCES "users"("id"),
  "silenced_at"    TIMESTAMPTZ,
  "resolved_at"    TIMESTAMPTZ,
  "created_at"     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "daily_alerts_area_id_idx" ON "daily_alerts"("area_id");
CREATE INDEX IF NOT EXISTS "daily_alerts_status_idx" ON "daily_alerts"("status");
CREATE INDEX IF NOT EXISTS "daily_alerts_person_id_idx" ON "daily_alerts"("person_id");

-- Seed: 11 áreas operacionais do MVP
INSERT INTO "daily_areas" ("label", "gestor_tipo") VALUES
  ('Financeiro', 'Diretoria'),
  ('Administrativo', 'Gestão'),
  ('Contábil', 'Gestão'),
  ('Fiscal', 'Gestão'),
  ('Marketing', 'Gestão'),
  ('Departamento Pessoal', 'Gestão'),
  ('Recursos Humanos', 'Diretoria'),
  ('Comercial', 'Diretoria'),
  ('Logística', 'Gestão'),
  ('Importação', 'Gestão'),
  ('Licitação', 'Gestão')
ON CONFLICT ("label") DO NOTHING;
