-- JAPOrganizer: Boards, Lists, Cards (Trello-style)
-- + DailyAlert enhancements (manual alerts, targetType, createdById)

-- 1. DailyAlert enhancements
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DailyAlertTargetType') THEN
    CREATE TYPE "DailyAlertTargetType" AS ENUM ('PERSON', 'AREA');
  END IF;
END $$;

ALTER TYPE "DailyAlertType" ADD VALUE IF NOT EXISTS 'MANUAL';

ALTER TABLE "daily_alerts" ADD COLUMN IF NOT EXISTS "target_type" "DailyAlertTargetType" NOT NULL DEFAULT 'PERSON';
ALTER TABLE "daily_alerts" ADD COLUMN IF NOT EXISTS "created_by_id" TEXT;
ALTER TABLE "daily_alerts" ADD CONSTRAINT "daily_alerts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX IF NOT EXISTS "daily_alerts_created_by_id_idx" ON "daily_alerts"("created_by_id");

-- 2. OrgBoardMemberRole enum
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OrgBoardMemberRole') THEN
    CREATE TYPE "OrgBoardMemberRole" AS ENUM ('ADMIN', 'MEMBER');
  END IF;
END $$;

-- 3. OrganizerBoard
CREATE TABLE IF NOT EXISTS "organizer_boards" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "description" TEXT,
  "cover_image" TEXT,
  "area_id" TEXT NOT NULL,
  "created_by_id" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organizer_boards_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_boards_area_id_idx" ON "organizer_boards"("area_id");
CREATE INDEX IF NOT EXISTS "organizer_boards_created_by_id_idx" ON "organizer_boards"("created_by_id");
ALTER TABLE "organizer_boards" ADD CONSTRAINT "organizer_boards_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "daily_areas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_boards" ADD CONSTRAINT "organizer_boards_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 4. OrganizerBoardMember
CREATE TABLE IF NOT EXISTS "organizer_board_members" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "board_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "role" "OrgBoardMemberRole" NOT NULL DEFAULT 'MEMBER',
  "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organizer_board_members_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "organizer_board_members_board_id_user_id_key" ON "organizer_board_members"("board_id", "user_id");
CREATE INDEX IF NOT EXISTS "organizer_board_members_board_id_idx" ON "organizer_board_members"("board_id");
CREATE INDEX IF NOT EXISTS "organizer_board_members_user_id_idx" ON "organizer_board_members"("user_id");
ALTER TABLE "organizer_board_members" ADD CONSTRAINT "organizer_board_members_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_board_members" ADD CONSTRAINT "organizer_board_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 5. OrganizerList
CREATE TABLE IF NOT EXISTS "organizer_lists" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "board_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "color" TEXT NOT NULL DEFAULT '#6366f1',
  "description" TEXT,
  "cover_image" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "organizer_lists_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_lists_board_id_idx" ON "organizer_lists"("board_id");
ALTER TABLE "organizer_lists" ADD CONSTRAINT "organizer_lists_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 6. OrganizerCard
CREATE TABLE IF NOT EXISTS "organizer_cards" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "list_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "cover_image" TEXT,
  "card_color" TEXT,
  "position" INTEGER NOT NULL DEFAULT 0,
  "start_date" TIMESTAMP(3),
  "due_date" TIMESTAMP(3),
  "assigned_to_id" TEXT,
  "created_by_id" TEXT NOT NULL,
  "completed" BOOLEAN NOT NULL DEFAULT false,
  "completed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organizer_cards_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_cards_list_id_idx" ON "organizer_cards"("list_id");
CREATE INDEX IF NOT EXISTS "organizer_cards_assigned_to_id_idx" ON "organizer_cards"("assigned_to_id");
ALTER TABLE "organizer_cards" ADD CONSTRAINT "organizer_cards_list_id_fkey" FOREIGN KEY ("list_id") REFERENCES "organizer_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_cards" ADD CONSTRAINT "organizer_cards_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "organizer_cards" ADD CONSTRAINT "organizer_cards_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 7. OrganizerLabel
CREATE TABLE IF NOT EXISTS "organizer_labels" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "board_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "color" TEXT NOT NULL,
  CONSTRAINT "organizer_labels_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_labels_board_id_idx" ON "organizer_labels"("board_id");
ALTER TABLE "organizer_labels" ADD CONSTRAINT "organizer_labels_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 8. OrganizerCardLabel (junction)
CREATE TABLE IF NOT EXISTS "organizer_card_labels" (
  "card_id" TEXT NOT NULL,
  "label_id" TEXT NOT NULL,
  CONSTRAINT "organizer_card_labels_pkey" PRIMARY KEY ("card_id", "label_id")
);
ALTER TABLE "organizer_card_labels" ADD CONSTRAINT "organizer_card_labels_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "organizer_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_card_labels" ADD CONSTRAINT "organizer_card_labels_label_id_fkey" FOREIGN KEY ("label_id") REFERENCES "organizer_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 9. OrganizerChecklist
CREATE TABLE IF NOT EXISTS "organizer_checklists" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "card_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "organizer_checklists_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_checklists_card_id_idx" ON "organizer_checklists"("card_id");
ALTER TABLE "organizer_checklists" ADD CONSTRAINT "organizer_checklists_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "organizer_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 10. OrganizerChecklistItem
CREATE TABLE IF NOT EXISTS "organizer_checklist_items" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "checklist_id" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "checked" BOOLEAN NOT NULL DEFAULT false,
  "due_date" TIMESTAMP(3),
  "position" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "organizer_checklist_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_checklist_items_checklist_id_idx" ON "organizer_checklist_items"("checklist_id");
ALTER TABLE "organizer_checklist_items" ADD CONSTRAINT "organizer_checklist_items_checklist_id_fkey" FOREIGN KEY ("checklist_id") REFERENCES "organizer_checklists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 11. OrganizerComment
CREATE TABLE IF NOT EXISTS "organizer_comments" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "card_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organizer_comments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_comments_card_id_idx" ON "organizer_comments"("card_id");
ALTER TABLE "organizer_comments" ADD CONSTRAINT "organizer_comments_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "organizer_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_comments" ADD CONSTRAINT "organizer_comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 12. OrganizerAttachment
CREATE TABLE IF NOT EXISTS "organizer_attachments" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid(),
  "card_id" TEXT NOT NULL,
  "file_name" TEXT NOT NULL,
  "file_url" TEXT NOT NULL,
  "file_size" INTEGER,
  "uploaded_by_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organizer_attachments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "organizer_attachments_card_id_idx" ON "organizer_attachments"("card_id");
ALTER TABLE "organizer_attachments" ADD CONSTRAINT "organizer_attachments_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "organizer_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_attachments" ADD CONSTRAINT "organizer_attachments_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
