-- ═══════════════════════════════════════════════════════════════════════════
-- FIX: Converter colunas TEXT → enum nativo do PostgreSQL
-- ═══════════════════════════════════════════════════════════════════════════
-- Problema: tabelas organizer_* criadas antes dos enums existirem ficaram
-- com colunas TEXT. O Prisma gera queries como:
--   WHERE status = 'PENDING'::"OrgJoinRequestStatus"
-- que falham com "operator does not exist: text = OrgJoinRequestStatus".
--
-- Este script é idempotente: se a coluna já for do tipo correto, o ALTER
-- é no-op (o DO $$ captura a exceção).
-- ═══════════════════════════════════════════════════════════════════════════

SET statement_timeout = 0;

-- ── 1. Garantir que os enums existem ────────────────────────────────────────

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

-- ── 2. Converter colunas TEXT → enum ────────────────────────────────────────

-- organizer_board_join_requests.status → OrgJoinRequestStatus
DO $$ BEGIN
  ALTER TABLE "organizer_board_join_requests" ALTER COLUMN "status" DROP DEFAULT;
  ALTER TABLE "organizer_board_join_requests"
    ALTER COLUMN "status" TYPE "OrgJoinRequestStatus"
    USING "status"::"OrgJoinRequestStatus";
  ALTER TABLE "organizer_board_join_requests" ALTER COLUMN "status" SET DEFAULT 'PENDING';
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgJoinRequestStatus%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_card_delegations.status → OrgDelegationStatus
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations" ALTER COLUMN "status" DROP DEFAULT;
  ALTER TABLE "organizer_card_delegations"
    ALTER COLUMN "status" TYPE "OrgDelegationStatus"
    USING "status"::"OrgDelegationStatus";
  ALTER TABLE "organizer_card_delegations" ALTER COLUMN "status" SET DEFAULT 'PENDING';
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgDelegationStatus%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_card_delegations.extension_status → OrgExtensionRequestStatus
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations" ALTER COLUMN "extension_status" DROP DEFAULT;
  ALTER TABLE "organizer_card_delegations"
    ALTER COLUMN "extension_status" TYPE "OrgExtensionRequestStatus"
    USING "extension_status"::"OrgExtensionRequestStatus";
  ALTER TABLE "organizer_card_delegations" ALTER COLUMN "extension_status" SET DEFAULT 'NONE';
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgExtensionRequestStatus%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_checklist_item_assignments.status → OrgDelegationStatus
DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_assignments" ALTER COLUMN "status" DROP DEFAULT;
  ALTER TABLE "organizer_checklist_item_assignments"
    ALTER COLUMN "status" TYPE "OrgDelegationStatus"
    USING "status"::"OrgDelegationStatus";
  ALTER TABLE "organizer_checklist_item_assignments" ALTER COLUMN "status" SET DEFAULT 'PENDING';
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgDelegationStatus%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_board_members.role → OrgBoardMemberRole
DO $$ BEGIN
  ALTER TABLE "organizer_board_members" ALTER COLUMN "role" DROP DEFAULT;
  ALTER TABLE "organizer_board_members"
    ALTER COLUMN "role" TYPE "OrgBoardMemberRole"
    USING "role"::"OrgBoardMemberRole";
  ALTER TABLE "organizer_board_members" ALTER COLUMN "role" SET DEFAULT 'MEMBER';
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgBoardMemberRole%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Pronto! Todas as colunas agora usam tipos enum nativos do PostgreSQL.
-- ═══════════════════════════════════════════════════════════════════════════
