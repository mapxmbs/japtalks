-- CreateTable
CREATE TABLE "organizer_recurring_checklist_templates" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "board_id" TEXT NOT NULL,
    "list_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "schedule" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_recurring_checklist_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organizer_recurring_checklist_templates_user_id_list_id_idx" ON "organizer_recurring_checklist_templates"("user_id", "list_id");

-- AddForeignKey
ALTER TABLE "organizer_recurring_checklist_templates" ADD CONSTRAINT "organizer_recurring_checklist_templates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_recurring_checklist_templates" ADD CONSTRAINT "organizer_recurring_checklist_templates_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_recurring_checklist_templates" ADD CONSTRAINT "organizer_recurring_checklist_templates_list_id_fkey" FOREIGN KEY ("list_id") REFERENCES "organizer_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
