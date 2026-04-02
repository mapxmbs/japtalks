-- JapDaily v2: campos faltantes + tabelas preparatórias

-- Novos campos na tabela daily_tasks
ALTER TABLE "daily_tasks" ADD COLUMN IF NOT EXISTS "conclusion_text" TEXT;
ALTER TABLE "daily_tasks" ADD COLUMN IF NOT EXISTS "block_reason" TEXT;
ALTER TABLE "daily_tasks" ADD COLUMN IF NOT EXISTS "linked_task_id" TEXT REFERENCES "daily_tasks"("id") ON DELETE SET NULL;
ALTER TABLE "daily_tasks" ADD COLUMN IF NOT EXISTS "co_responsible_id" TEXT REFERENCES "users"("id") ON DELETE SET NULL;
ALTER TABLE "daily_tasks" ADD COLUMN IF NOT EXISTS "co_responsible_area_id" TEXT REFERENCES "daily_areas"("id") ON DELETE SET NULL;

-- Novos enums
DO $$ BEGIN
  CREATE TYPE "RecordingProcessingStatus" AS ENUM ('PENDENTE','PROCESSANDO','CONCLUIDO','ERRO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "MeetingOutputType" AS ENUM ('RESUMO','ATA','ACTION_ITEMS');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AuthorizationRequestStatus" AS ENUM ('PENDENTE','APROVADO','RECUSADO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- meeting_recordings
CREATE TABLE IF NOT EXISTS "meeting_recordings" (
  "id"            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "meeting_id"    TEXT NOT NULL REFERENCES "daily_meetings"("id") ON DELETE CASCADE,
  "storage_url"   TEXT NOT NULL,
  "duration_secs" INTEGER,
  "status"        "RecordingProcessingStatus" NOT NULL DEFAULT 'PENDENTE',
  "error_message" TEXT,
  "created_at"    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "meeting_recordings_meeting_id_idx" ON "meeting_recordings"("meeting_id");

-- meeting_transcripts
CREATE TABLE IF NOT EXISTS "meeting_transcripts" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "meeting_id" TEXT NOT NULL REFERENCES "daily_meetings"("id") ON DELETE CASCADE,
  "full_text"  TEXT NOT NULL,
  "language"   TEXT NOT NULL DEFAULT 'pt-BR',
  "word_count" INTEGER,
  "provider"   TEXT NOT NULL DEFAULT 'whisper',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "meeting_transcripts_meeting_id_idx" ON "meeting_transcripts"("meeting_id");

-- meeting_outputs
CREATE TABLE IF NOT EXISTS "meeting_outputs" (
  "id"         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "meeting_id" TEXT NOT NULL REFERENCES "daily_meetings"("id") ON DELETE CASCADE,
  "type"       "MeetingOutputType" NOT NULL,
  "content"    TEXT NOT NULL,
  "provider"   TEXT NOT NULL DEFAULT 'claude',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "meeting_outputs_meeting_id_idx" ON "meeting_outputs"("meeting_id");

-- slack_notifications
CREATE TABLE IF NOT EXISTS "slack_notifications" (
  "id"           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "channel"      TEXT NOT NULL,
  "recipient_id" TEXT,
  "message_type" TEXT NOT NULL,
  "payload"      JSONB NOT NULL DEFAULT '{}',
  "sent_at"      TIMESTAMPTZ NOT NULL DEFAULT now(),
  "success"      BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS "slack_notifications_recipient_id_idx" ON "slack_notifications"("recipient_id");

-- authorization_requests
CREATE TABLE IF NOT EXISTS "authorization_requests" (
  "id"           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "task_id"      TEXT NOT NULL,
  "requester_id" TEXT NOT NULL,
  "approver_id"  TEXT NOT NULL,
  "status"       "AuthorizationRequestStatus" NOT NULL DEFAULT 'PENDENTE',
  "reason"       TEXT,
  "decided_at"   TIMESTAMPTZ,
  "created_at"   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "authorization_requests_task_id_idx" ON "authorization_requests"("task_id");
CREATE INDEX IF NOT EXISTS "authorization_requests_approver_id_idx" ON "authorization_requests"("approver_id");

-- drive_files
CREATE TABLE IF NOT EXISTS "drive_files" (
  "id"           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "drive_id"     TEXT NOT NULL,
  "name"         TEXT NOT NULL,
  "mime_type"    TEXT NOT NULL,
  "folder_id"    TEXT NOT NULL,
  "area_id"      TEXT,
  "meeting_id"   TEXT,
  "web_view_url" TEXT,
  "created_at"   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "drive_files_area_id_idx" ON "drive_files"("area_id");
CREATE INDEX IF NOT EXISTS "drive_files_meeting_id_idx" ON "drive_files"("meeting_id");
