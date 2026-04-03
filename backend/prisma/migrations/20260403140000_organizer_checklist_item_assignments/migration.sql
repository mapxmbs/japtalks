-- JAPOrganizer: atribuição de itens de checklist + comentários + anexos
-- Enum pode já existir (migration organizer_card_delegations); ignorar se existir.
DO $$ BEGIN
  CREATE TYPE "OrgDelegationStatus" AS ENUM ('PENDING', 'DONE', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE "organizer_checklist_item_assignments" (
    "id" TEXT NOT NULL,
    "checklist_item_id" TEXT NOT NULL,
    "assigned_by_user_id" TEXT NOT NULL,
    "assignee_user_id" TEXT NOT NULL,
    "status" "OrgDelegationStatus" NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_checklist_item_assignments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "organizer_checklist_item_assignments_checklist_item_id_key" ON "organizer_checklist_item_assignments"("checklist_item_id");
CREATE INDEX "organizer_checklist_item_assignments_assignee_user_id_idx" ON "organizer_checklist_item_assignments"("assignee_user_id");
CREATE INDEX "organizer_checklist_item_assignments_assigned_by_user_id_idx" ON "organizer_checklist_item_assignments"("assigned_by_user_id");
CREATE INDEX "organizer_checklist_item_assignments_status_idx" ON "organizer_checklist_item_assignments"("status");

ALTER TABLE "organizer_checklist_item_assignments" ADD CONSTRAINT "organizer_checklist_item_assignments_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "organizer_checklist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_checklist_item_assignments" ADD CONSTRAINT "organizer_checklist_item_assignments_assigned_by_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "organizer_checklist_item_assignments" ADD CONSTRAINT "organizer_checklist_item_assignments_assignee_user_id_fkey" FOREIGN KEY ("assignee_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "organizer_checklist_item_comments" (
    "id" TEXT NOT NULL,
    "checklist_item_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_checklist_item_comments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "organizer_checklist_item_comments_checklist_item_id_idx" ON "organizer_checklist_item_comments"("checklist_item_id");

ALTER TABLE "organizer_checklist_item_comments" ADD CONSTRAINT "organizer_checklist_item_comments_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "organizer_checklist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_checklist_item_comments" ADD CONSTRAINT "organizer_checklist_item_comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "organizer_checklist_item_attachments" (
    "id" TEXT NOT NULL,
    "checklist_item_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_url" TEXT NOT NULL,
    "file_size" INTEGER,
    "uploaded_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_checklist_item_attachments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "organizer_checklist_item_attachments_checklist_item_id_idx" ON "organizer_checklist_item_attachments"("checklist_item_id");

ALTER TABLE "organizer_checklist_item_attachments" ADD CONSTRAINT "organizer_checklist_item_attachments_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "organizer_checklist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_checklist_item_attachments" ADD CONSTRAINT "organizer_checklist_item_attachments_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
