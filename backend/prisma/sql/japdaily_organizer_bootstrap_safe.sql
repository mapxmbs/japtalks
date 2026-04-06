-- ═══════════════════════════════════════════════════════════════════════════
-- JAPDAILY ORGANIZER — bootstrap idempotente para banco real (Supabase / Postgres)
-- ═══════════════════════════════════════════════════════════════════════════
-- Objetivo: alinhar o DB ao schema Prisma do módulo JapDaily (Organizer) sem
-- apagar dados de outros módulos. Só cria enums/ tabelas organizer_* faltantes
-- e colunas em organizer_boards que o Prisma espera.
-- FKs apenas para users e daily_areas (organizer já existente).
-- ═══════════════════════════════════════════════════════════════════════════

-- Evita "canceling statement due to statement timeout" em hosts com limite curto (ex.: 60s).
SET statement_timeout = 0;

-- ── Enums (ignorar se já existirem) ─────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE "OrgDelegationStatus" AS ENUM ('PENDING', 'DONE', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "OrgExtensionRequestStatus" AS ENUM ('NONE', 'PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "OrgJoinRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "OrgBoardMemberRole" AS ENUM ('ADMIN', 'MEMBER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Colunas em organizer_boards (instalações antigas; falha se a tabela não existir) ─
ALTER TABLE "organizer_boards" ADD COLUMN IF NOT EXISTS "cover_image" TEXT;
ALTER TABLE "organizer_boards" ADD COLUMN IF NOT EXISTS "board_color" TEXT;
ALTER TABLE "organizer_boards" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "organizer_boards" ADD COLUMN IF NOT EXISTS "visibility" TEXT NOT NULL DEFAULT 'private';

-- ── Delegações de card (Prisma precisa da tabela para includes em cards) ────
CREATE TABLE IF NOT EXISTS "organizer_card_delegations" (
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
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "organizer_card_delegations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "organizer_card_delegations_source_card_id_key" ON "organizer_card_delegations"("source_card_id");
CREATE UNIQUE INDEX IF NOT EXISTS "organizer_card_delegations_mirror_card_id_key" ON "organizer_card_delegations"("mirror_card_id");
CREATE INDEX IF NOT EXISTS "organizer_card_delegations_target_board_id_idx" ON "organizer_card_delegations"("target_board_id");
CREATE INDEX IF NOT EXISTS "organizer_card_delegations_assignee_user_id_idx" ON "organizer_card_delegations"("assignee_user_id");
CREATE INDEX IF NOT EXISTS "organizer_card_delegations_assigned_by_user_id_idx" ON "organizer_card_delegations"("assigned_by_user_id");
CREATE INDEX IF NOT EXISTS "organizer_card_delegations_status_idx" ON "organizer_card_delegations"("status");

DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_source_card_id_fkey" FOREIGN KEY ("source_card_id") REFERENCES "organizer_cards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_mirror_card_id_fkey" FOREIGN KEY ("mirror_card_id") REFERENCES "organizer_cards"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_target_board_id_fkey" FOREIGN KEY ("target_board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_assignee_user_id_fkey" FOREIGN KEY ("assignee_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations" ADD CONSTRAINT "organizer_card_delegations_assigned_by_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Checklist item: assignments, comments, attachments ─────────────────────
CREATE TABLE IF NOT EXISTS "organizer_checklist_item_assignments" (
    "id" TEXT NOT NULL,
    "checklist_item_id" TEXT NOT NULL,
    "assigned_by_user_id" TEXT NOT NULL,
    "assignee_user_id" TEXT NOT NULL,
    "status" "OrgDelegationStatus" NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "organizer_checklist_item_assignments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "organizer_checklist_item_assignments_checklist_item_id_key" ON "organizer_checklist_item_assignments"("checklist_item_id");
CREATE INDEX IF NOT EXISTS "organizer_checklist_item_assignments_assignee_user_id_idx" ON "organizer_checklist_item_assignments"("assignee_user_id");
CREATE INDEX IF NOT EXISTS "organizer_checklist_item_assignments_assigned_by_user_id_idx" ON "organizer_checklist_item_assignments"("assigned_by_user_id");
CREATE INDEX IF NOT EXISTS "organizer_checklist_item_assignments_status_idx" ON "organizer_checklist_item_assignments"("status");

DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_assignments" ADD CONSTRAINT "organizer_checklist_item_assignments_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "organizer_checklist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_assignments" ADD CONSTRAINT "organizer_checklist_item_assignments_assigned_by_user_id_fkey" FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_assignments" ADD CONSTRAINT "organizer_checklist_item_assignments_assignee_user_id_fkey" FOREIGN KEY ("assignee_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "organizer_checklist_item_comments" (
    "id" TEXT NOT NULL,
    "checklist_item_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "organizer_checklist_item_comments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "organizer_checklist_item_comments_checklist_item_id_idx" ON "organizer_checklist_item_comments"("checklist_item_id");

DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_comments" ADD CONSTRAINT "organizer_checklist_item_comments_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "organizer_checklist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_comments" ADD CONSTRAINT "organizer_checklist_item_comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "organizer_checklist_item_attachments" (
    "id" TEXT NOT NULL,
    "checklist_item_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_url" TEXT NOT NULL,
    "file_size" INTEGER,
    "uploaded_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "organizer_checklist_item_attachments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "organizer_checklist_item_attachments_checklist_item_id_idx" ON "organizer_checklist_item_attachments"("checklist_item_id");

DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_attachments" ADD CONSTRAINT "organizer_checklist_item_attachments_checklist_item_id_fkey" FOREIGN KEY ("checklist_item_id") REFERENCES "organizer_checklist_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_attachments" ADD CONSTRAINT "organizer_checklist_item_attachments_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Join requests (quadros públicos) — se não existir ──────────────────────
CREATE TABLE IF NOT EXISTS "organizer_board_join_requests" (
  "id" TEXT NOT NULL,
  "board_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "message" TEXT,
  "status" "OrgJoinRequestStatus" NOT NULL DEFAULT 'PENDING',
  "reviewed_by_id" TEXT,
  "reviewed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organizer_board_join_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "organizer_board_join_requests_board_id_user_id_key" ON "organizer_board_join_requests"("board_id", "user_id");
CREATE INDEX IF NOT EXISTS "organizer_board_join_requests_board_id_idx" ON "organizer_board_join_requests"("board_id");
CREATE INDEX IF NOT EXISTS "organizer_board_join_requests_user_id_idx" ON "organizer_board_join_requests"("user_id");

DO $$ BEGIN
  ALTER TABLE "organizer_board_join_requests" ADD CONSTRAINT "organizer_board_join_requests_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "organizer_boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_board_join_requests" ADD CONSTRAINT "organizer_board_join_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TABLE "organizer_board_join_requests" ADD CONSTRAINT "organizer_board_join_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Corrigir colunas TEXT → enum (tabelas criadas antes dos enums) ──────────
-- CREATE TABLE IF NOT EXISTS não altera colunas existentes. Se a tabela foi
-- criada com TEXT antes do enum existir, a conversão abaixo corrige.

DO $$ BEGIN
  ALTER TABLE "organizer_board_join_requests"
    ALTER COLUMN "status" TYPE "OrgJoinRequestStatus"
    USING "status"::"OrgJoinRequestStatus";
EXCEPTION WHEN undefined_table THEN NULL; WHEN others THEN
  IF SQLERRM LIKE '%already%' THEN NULL; ELSE RAISE; END IF;
END $$;

DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations"
    ALTER COLUMN "status" TYPE "OrgDelegationStatus"
    USING "status"::"OrgDelegationStatus";
EXCEPTION WHEN undefined_table THEN NULL; WHEN others THEN
  IF SQLERRM LIKE '%already%' THEN NULL; ELSE RAISE; END IF;
END $$;

DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations"
    ALTER COLUMN "extension_status" TYPE "OrgExtensionRequestStatus"
    USING "extension_status"::"OrgExtensionRequestStatus";
EXCEPTION WHEN undefined_table THEN NULL; WHEN others THEN
  IF SQLERRM LIKE '%already%' THEN NULL; ELSE RAISE; END IF;
END $$;

DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_assignments"
    ALTER COLUMN "status" TYPE "OrgDelegationStatus"
    USING "status"::"OrgDelegationStatus";
EXCEPTION WHEN undefined_table THEN NULL; WHEN others THEN
  IF SQLERRM LIKE '%already%' THEN NULL; ELSE RAISE; END IF;
END $$;

DO $$ BEGIN
  ALTER TABLE "organizer_board_members"
    ALTER COLUMN "role" TYPE "OrgBoardMemberRole"
    USING "role"::"OrgBoardMemberRole";
EXCEPTION WHEN undefined_table THEN NULL; WHEN others THEN
  IF SQLERRM LIKE '%already%' THEN NULL; ELSE RAISE; END IF;
END $$;
