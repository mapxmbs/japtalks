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
  ALTER TABLE "organizer_board_join_requests"
    ALTER COLUMN "status" TYPE "OrgJoinRequestStatus"
    USING "status"::"OrgJoinRequestStatus";
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN invalid_text_representation THEN
    RAISE WARNING 'organizer_board_join_requests.status contém valor inválido para OrgJoinRequestStatus';
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgJoinRequestStatus%type%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_card_delegations.status → OrgDelegationStatus
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations"
    ALTER COLUMN "status" TYPE "OrgDelegationStatus"
    USING "status"::"OrgDelegationStatus";
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN invalid_text_representation THEN
    RAISE WARNING 'organizer_card_delegations.status contém valor inválido para OrgDelegationStatus';
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgDelegationStatus%type%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_card_delegations.extension_status → OrgExtensionRequestStatus
DO $$ BEGIN
  ALTER TABLE "organizer_card_delegations"
    ALTER COLUMN "extension_status" TYPE "OrgExtensionRequestStatus"
    USING "extension_status"::"OrgExtensionRequestStatus";
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN invalid_text_representation THEN
    RAISE WARNING 'organizer_card_delegations.extension_status contém valor inválido para OrgExtensionRequestStatus';
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgExtensionRequestStatus%type%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_checklist_item_assignments.status → OrgDelegationStatus
DO $$ BEGIN
  ALTER TABLE "organizer_checklist_item_assignments"
    ALTER COLUMN "status" TYPE "OrgDelegationStatus"
    USING "status"::"OrgDelegationStatus";
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN invalid_text_representation THEN
    RAISE WARNING 'organizer_checklist_item_assignments.status contém valor inválido para OrgDelegationStatus';
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgDelegationStatus%type%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- organizer_board_members.role → OrgBoardMemberRole
DO $$ BEGIN
  ALTER TABLE "organizer_board_members"
    ALTER COLUMN "role" TYPE "OrgBoardMemberRole"
    USING "role"::"OrgBoardMemberRole";
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN undefined_column THEN NULL;
  WHEN invalid_text_representation THEN
    RAISE WARNING 'organizer_board_members.role contém valor inválido para OrgBoardMemberRole';
  WHEN others THEN
    IF SQLERRM LIKE '%already%' OR SQLERRM LIKE '%OrgBoardMemberRole%type%' THEN NULL;
    ELSE RAISE;
    END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- Pronto! Todas as colunas agora usam tipos enum nativos do PostgreSQL.
-- ═══════════════════════════════════════════════════════════════════════════
