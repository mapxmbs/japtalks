-- AlterTable
ALTER TABLE "daily_meetings" ADD COLUMN "meeting_link" TEXT;
ALTER TABLE "daily_meetings" ADD COLUMN "attachments_json" JSONB;
ALTER TABLE "daily_meetings" ADD COLUMN "calendar_events_json" JSONB;
