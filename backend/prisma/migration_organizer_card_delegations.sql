-- JAPOrganizer: delegações cross-board (aplicar manualmente se migrations/ estiver no gitignore)
-- CreateEnum
CREATE TYPE "OrgDelegationStatus" AS ENUM ('PENDING', 'DONE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OrgExtensionRequestStatus" AS ENUM ('NONE', 'PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "organizer_card_delegations" (
    "id" TEXT NOT NULL,
    "source_card_id" TEXT NOT NULL,
    "target_board_id" TEXT NOT NULL,
    "target_list_id" TEXT NOT NULL,
    "mirror_card_id" TEXT,
    "assignee_user_id" TEXT NOT NULL,
    "assigned_by_user_id" TEXT NOT NULL,
    "due_date" TIMESTAMP(3),
    "status" "OrgDelegationStatus" NOT NULL DEFAULT 'PENDING',
    "extension_requested_at" TIMESTAMP(3),
    "extension_requested_due" TIMESTAMP(3),
    "extension_note" TEXT,
    "extension_status" "OrgExtensionRequestStatus" NOT NULL DEFAULT 'NONE',
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_card_delegations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "organizer_card_delegations_source_card_id_key" ON "organizer_card_delegations"("source_card_id");
CREATE UNIQUE INDEX "organizer_card_delegations_mirror_card_id_key" ON "organizer_card_delegations"("mirror_card_id");
CREATE INDEX "organizer_card_delegations_target_board_id_idx" ON "organizer_card_delegations"("target_board_id");
CREATE INDEX "organizer_card_delegations_assignee_user_id_idx" ON "organizer_card_delegations"("assignee_user_id");
CREATE INDEX "organizer_card_delegations_assigned_by_user_id_idx" ON "organizer_card_delegations"("assigned_by_user_id");
CREATE INDEX "organizer_card_delegations_status_idx" ON "organizer_card_delegations"("status");

ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_source_card_id_fkey" FOREIGN KEY ("source_card_id") REFERENCES "organizer_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_mirror_card_id_fkey" FOREIGN KEY ("mirror_card_id") REFERENCES "organizer_cards"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_target_board_id_fkey" FOREIGN KEY ("target_board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_assignee_user_id_fkey" FOREIGN KEY ("assignee_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_assigned_by_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
