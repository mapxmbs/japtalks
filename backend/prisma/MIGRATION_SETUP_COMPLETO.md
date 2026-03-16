# Migração Completa - Prisma & Banco de Dados JAPHub

> **Versão:** 1.1.0  
> **Data:** 2026-03-04  
> **Banco:** PostgreSQL (Supabase)  
> **ORM:** Prisma 5.7.0  

---

## Sumário

1. [Pré-requisitos](#1-pré-requisitos)
2. [Configuração do Ambiente](#2-configuração-do-ambiente)
3. [Instalação do Prisma](#3-instalação-do-prisma)
4. [SQL Completo de Criação (todas as tabelas)](#4-sql-completo-de-criação)
   - 4.1 [Enums](#41-enums)
   - 4.2 [Tabelas Core (Users, Sectors, Forms)](#42-tabelas-core)
   - 4.3 [Tabelas de Permissões e Acesso](#43-tabelas-de-permissões-e-acesso)
   - 4.4 [Tabelas de Pagamento (JAPFinance/JAPPay)](#44-tabelas-de-pagamento)
   - 4.5 [Tabelas de Departamentos e Centros de Custo](#45-tabelas-de-departamentos-e-centros-de-custo)
   - 4.6 [Tabelas de Governança e Auditoria](#46-tabelas-de-governança-e-auditoria)
   - 4.7 [Tabelas de Manutenção de Veículos](#47-tabelas-de-manutenção-de-veículos)
   - 4.8 [Tabelas de Gestão de Assinaturas](#48-tabelas-de-gestão-de-assinaturas)
   - 4.9 [Tabelas V2 - ACL e Share Links](#49-tabelas-v2---acl-e-share-links)
5. [Índices](#5-índices)
6. [Foreign Keys](#6-foreign-keys)
7. [Ordem de Execução](#7-ordem-de-execução)
8. [Comandos Úteis do Prisma](#8-comandos-úteis-do-prisma)

---

## 1. Pré-requisitos

- **Node.js** >= 18
- **PostgreSQL** 14+ (ou Supabase)
- **Prisma CLI** 5.7.0
- Acesso ao SQL Editor do Supabase (se usando Supabase)

---

## 2. Configuração do Ambiente

Crie um arquivo `.env` em `backend/`:

```env
# Conexão via pgbouncer (pooler) - usada para queries normais
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Conexão direta - usada para migrações do Prisma
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres"
```

> **Importante:** Substitua `[PROJECT_REF]` e `[PASSWORD]` pelos valores reais do seu projeto Supabase.

---

## 3. Instalação do Prisma

```bash
cd backend

# Instalar dependências
npm install prisma@^5.7.0 @prisma/client@^5.7.0

# Gerar o Prisma Client
npx prisma generate

# (Opcional) Abrir Prisma Studio
npx prisma studio
```

---

## 4. SQL Completo de Criação

> **Execute os blocos abaixo na ordem indicada no SQL Editor do Supabase ou via `psql`.**  
> Todos os comandos usam `IF NOT EXISTS` / `DO $$` para serem idempotentes (seguros para re-executar).

### 4.1 Enums

```sql
-- ============================================
-- ENUMS
-- ============================================

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentRequestType') THEN
    CREATE TYPE "PaymentRequestType" AS ENUM ('INTERNAL', 'SUPPLIER', 'BILLS');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentRequestStatus') THEN
    CREATE TYPE "PaymentRequestStatus" AS ENUM (
      'DRAFT', 'SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'BUDGET_REJECTED',
      'COMPLIANCE_PENDING', 'COMPLIANCE_APPROVED', 'COMPLIANCE_REJECTED',
      'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED', 'CANCELED'
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentBudgetStatus') THEN
    CREATE TYPE "PaymentBudgetStatus" AS ENUM ('APPROVED', 'WARNING', 'REJECTED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentComplianceStatus') THEN
    CREATE TYPE "PaymentComplianceStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentScheduleStatus') THEN
    CREATE TYPE "PaymentScheduleStatus" AS ENUM ('PENDING', 'SCHEDULED', 'PAID', 'CANCELED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentMethod') THEN
    CREATE TYPE "PaymentMethod" AS ENUM (
      'PIX', 'BOLETO', 'CARD', 'TED', 'TRANSFER', 'TEF',
      'ENCONTRO_DE_CONTAS', 'ARQUIVO_BANCARIO', 'DINHEIRO',
      'DINHEIRO_LOGISTICA', 'DEBITO_AUTOMATICO'
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CardInvoiceStatus') THEN
    CREATE TYPE "CardInvoiceStatus" AS ENUM ('PENDING', 'PAID', 'OVERDUE');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MaintenanceType') THEN
    CREATE TYPE "MaintenanceType" AS ENUM ('PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'OTHER');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MaintenanceStatus') THEN
    CREATE TYPE "MaintenanceStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'GovernanceRequestStatus') THEN
    CREATE TYPE "GovernanceRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SubscriptionStatus') THEN
    CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELED');
  END IF;
END $$;
```

---

### 4.2 Tabelas Core

```sql
-- ============================================
-- TABELAS CORE: Users, Sectors, Forms
-- ============================================

-- users
CREATE TABLE IF NOT EXISTS "users" (
  "id"            TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "email"         TEXT         NOT NULL,
  "password_hash" TEXT         NOT NULL,
  "name"          TEXT         NOT NULL,
  "role"          TEXT         NOT NULL DEFAULT 'user',
  "department"    TEXT,
  "is_active"     BOOLEAN      NOT NULL DEFAULT true,
  "google_id"     TEXT,
  "picture"       TEXT,
  "locale"        TEXT,
  "last_login_at" TIMESTAMP(3),
  "created_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");

-- sectors
CREATE TABLE IF NOT EXISTS "sectors" (
  "id"          TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "name"        TEXT         NOT NULL,
  "description" TEXT,
  "color"       TEXT         DEFAULT '#3B82F6',
  "icon"        TEXT,
  "is_active"   BOOLEAN      NOT NULL DEFAULT true,
  "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sectors_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "sectors_name_key" ON "sectors"("name");

-- forms
CREATE TABLE IF NOT EXISTS "forms" (
  "id"           TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "title"        TEXT         NOT NULL,
  "description"  TEXT,
  "form_schema"  JSONB        NOT NULL,
  "is_published" BOOLEAN      NOT NULL DEFAULT false,
  "is_active"    BOOLEAN      NOT NULL DEFAULT true,
  "created_by"   TEXT         NOT NULL,
  "sector_id"    TEXT,
  "created_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "forms_pkey" PRIMARY KEY ("id")
);

-- form_submissions
CREATE TABLE IF NOT EXISTS "form_submissions" (
  "id"               TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "form_id"          TEXT         NOT NULL,
  "submitted_by"     TEXT         NOT NULL,
  "submission_data"  JSONB        NOT NULL,
  "status"           TEXT         NOT NULL DEFAULT 'pending',
  "is_approved"      BOOLEAN      NOT NULL DEFAULT false,
  "approved_by"      TEXT,
  "approved_at"      TIMESTAMP(3),
  "rejected_by"      TEXT,
  "rejected_at"      TIMESTAMP(3),
  "comments"         TEXT,
  "approval_history" JSONB,
  "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_submissions_pkey" PRIMARY KEY ("id")
);

-- system_settings
CREATE TABLE IF NOT EXISTS "system_settings" (
  "id"          TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "key"         TEXT         NOT NULL,
  "value"       JSONB        NOT NULL,
  "description" TEXT,
  "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "system_settings_key_key" ON "system_settings"("key");

-- activity_logs
CREATE TABLE IF NOT EXISTS "activity_logs" (
  "id"            TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "user_id"       TEXT,
  "action"        TEXT         NOT NULL,
  "resource_type" TEXT         NOT NULL,
  "resource_id"   TEXT,
  "details"       JSONB,
  "ip_address"    TEXT,
  "user_agent"    TEXT,
  "created_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- files
CREATE TABLE IF NOT EXISTS "files" (
  "id"                      TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "filename"                TEXT         NOT NULL,
  "original_name"           TEXT         NOT NULL,
  "mime_type"               TEXT         NOT NULL,
  "size"                    BIGINT       NOT NULL,
  "path"                    TEXT         NOT NULL,
  "uploaded_by"             TEXT         NOT NULL,
  "form_submission_id"      TEXT,
  "payment_request_id"      TEXT,
  "payment_schedule_id"     TEXT,
  "maintenance_id"          TEXT,
  "subscription_renewal_id" TEXT,
  "subscription_id"         TEXT,
  "created_at"              TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "files_subscription_id_key" ON "files"("subscription_id");

-- notifications
CREATE TABLE IF NOT EXISTS "notifications" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT         NOT NULL,
  "title"      TEXT         NOT NULL,
  "message"    TEXT         NOT NULL,
  "type"       TEXT         NOT NULL DEFAULT 'info',
  "is_read"    BOOLEAN      NOT NULL DEFAULT false,
  "data"       JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "notifications_user_id_is_read_created_at_idx"
  ON "notifications"("user_id", "is_read", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "notifications_user_id_created_at_idx"
  ON "notifications"("user_id", "created_at" DESC);

-- approval_workflows
CREATE TABLE IF NOT EXISTS "approval_workflows" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "form_id"    TEXT         NOT NULL,
  "name"       TEXT         NOT NULL,
  "is_active"  BOOLEAN      NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "approval_workflows_pkey" PRIMARY KEY ("id")
);

-- approval_steps
CREATE TABLE IF NOT EXISTS "approval_steps" (
  "id"            TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "workflow_id"   TEXT         NOT NULL,
  "step_order"    INTEGER      NOT NULL,
  "approver_role" TEXT         NOT NULL,
  "is_required"   BOOLEAN      NOT NULL DEFAULT true,
  "created_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "approval_steps_pkey" PRIMARY KEY ("id")
);

-- form_integrations
CREATE TABLE IF NOT EXISTS "form_integrations" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "form_id"    TEXT         NOT NULL,
  "type"       TEXT         NOT NULL,
  "config"     JSONB        NOT NULL,
  "is_active"  BOOLEAN      NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_integrations_pkey" PRIMARY KEY ("id")
);
```

---

### 4.3 Tabelas de Permissões e Acesso

```sql
-- ============================================
-- PERMISSÕES E ACESSO
-- ============================================

-- permissions
CREATE TABLE IF NOT EXISTS "permissions" (
  "id"          TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "user_id"     TEXT         NOT NULL,
  "form_id"     TEXT         NOT NULL,
  "can_view"    BOOLEAN      NOT NULL DEFAULT false,
  "can_edit"    BOOLEAN      NOT NULL DEFAULT false,
  "can_approve" BOOLEAN      NOT NULL DEFAULT false,
  "can_delete"  BOOLEAN      NOT NULL DEFAULT false,
  "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- form_permissions
CREATE TABLE IF NOT EXISTS "form_permissions" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT         NOT NULL,
  "form_id"    TEXT         NOT NULL,
  "can_view"   BOOLEAN      NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "form_permissions_user_id_form_id_key"
  ON "form_permissions"("user_id", "form_id");

-- app_access
CREATE TABLE IF NOT EXISTS "app_access" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "user_id"    TEXT         NOT NULL,
  "app_name"   TEXT         NOT NULL,
  "has_access" BOOLEAN      NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "app_access_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "app_access_user_id_app_name_key"
  ON "app_access"("user_id", "app_name");

-- module_permissions
CREATE TABLE IF NOT EXISTS "module_permissions" (
  "id"                         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "user_id"                    TEXT         NOT NULL,
  "module_name"                TEXT         NOT NULL,
  "can_access"                 BOOLEAN      NOT NULL DEFAULT false,
  "can_create_requests"        BOOLEAN      NOT NULL DEFAULT false,
  "can_view_all_cost_centers"  BOOLEAN      NOT NULL DEFAULT false,
  "can_view_all_requests"      BOOLEAN      NOT NULL DEFAULT false,
  "can_approve"                BOOLEAN      NOT NULL DEFAULT false,
  "can_execute_payments"       BOOLEAN      NOT NULL DEFAULT false,
  "can_access_dashboard"       BOOLEAN      NOT NULL DEFAULT false,
  "can_access_compliance"      BOOLEAN      NOT NULL DEFAULT false,
  "can_access_scheduling"      BOOLEAN      NOT NULL DEFAULT false,
  "can_access_accounts_payable" BOOLEAN     NOT NULL DEFAULT false,
  "can_access_accounts_paid"   BOOLEAN      NOT NULL DEFAULT false,
  "can_access_card_expenses"   BOOLEAN      NOT NULL DEFAULT false,
  "can_access_subscriptions"   BOOLEAN      NOT NULL DEFAULT false,
  "can_view_all_subscriptions" BOOLEAN      NOT NULL DEFAULT false,
  "department_ids"             TEXT[]       NOT NULL DEFAULT '{}',
  "allowed_sectors"            TEXT[]       NOT NULL DEFAULT '{}',
  "allowed_department_ids"     TEXT[]       NOT NULL DEFAULT '{}',
  "created_at"                 TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"                 TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "module_permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "module_permissions_user_id_module_name_key"
  ON "module_permissions"("user_id", "module_name");
CREATE INDEX IF NOT EXISTS "module_permissions_user_id_idx" ON "module_permissions"("user_id");
CREATE INDEX IF NOT EXISTS "module_permissions_module_name_idx" ON "module_permissions"("module_name");
```

---

### 4.4 Tabelas de Pagamento

```sql
-- ============================================
-- MÓDULO DE PAGAMENTOS (JAPFinance / JAPPay)
-- ============================================

-- payment_requests
CREATE TABLE IF NOT EXISTS "payment_requests" (
  "id"                       TEXT                   NOT NULL DEFAULT gen_random_uuid(),
  "requester_id"             TEXT                   NOT NULL,
  "request_type"             "PaymentRequestType"   NOT NULL,
  "expense_type"             TEXT,
  "cost_center"              TEXT                   NOT NULL,
  "cost_center_id"           TEXT,
  "supplier_name"            TEXT,
  "supplier_cnpj"            TEXT,
  "document_number"          TEXT,
  "physical_person_name"     TEXT,
  "cpf"                      TEXT,
  "gross_amount"             DECIMAL(14,2)          NOT NULL,
  "net_amount"               DECIMAL(14,2),
  "due_date"                 TIMESTAMP(3)           NOT NULL,
  "description"              TEXT,
  "status"                   "PaymentRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
  "priority"                 TEXT                   DEFAULT 'normal',
  "budget_required"          BOOLEAN                NOT NULL DEFAULT true,
  "compliance_notes"         TEXT,
  "cancellation_reason"      TEXT,
  "department_id"            TEXT,
  "item"                     TEXT,
  "item_id"                  TEXT,
  "item_code"                TEXT,
  "item_category"            TEXT,
  "item_company"             TEXT,
  "expense_unit_id"          TEXT,
  "payment_method"           "PaymentMethod",
  "is_unaccounted_expense"   BOOLEAN                NOT NULL DEFAULT false,
  "bank_name"                TEXT,
  "agency"                   TEXT,
  "account"                  TEXT,
  "pix_key"                  TEXT,
  "beneficiary_name"         TEXT,
  "card_last_digits"         TEXT,
  "card_id"                  TEXT,
  "card_name"                TEXT,
  "card_invoice_due_date"    TIMESTAMP(3),
  "card_invoice_status"      "CardInvoiceStatus",
  "validate_budget_on_create" BOOLEAN               NOT NULL DEFAULT false,
  "invoice_launched"         BOOLEAN                NOT NULL DEFAULT false,
  "is_batch_request"         BOOLEAN                NOT NULL DEFAULT false,
  "is_already_paid"          BOOLEAN                NOT NULL DEFAULT false,
  "last_paid_at"             TIMESTAMP(3),
  "created_at"               TIMESTAMP(3)           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"               TIMESTAMP(3)           NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "payment_requests_status_idx" ON "payment_requests"("status");
CREATE INDEX IF NOT EXISTS "payment_requests_request_type_status_idx" ON "payment_requests"("request_type", "status");
CREATE INDEX IF NOT EXISTS "payment_requests_cost_center_id_idx" ON "payment_requests"("cost_center_id");
CREATE INDEX IF NOT EXISTS "payment_requests_cost_center_idx" ON "payment_requests"("cost_center");
CREATE INDEX IF NOT EXISTS "payment_requests_requester_id_status_idx" ON "payment_requests"("requester_id", "status");
CREATE INDEX IF NOT EXISTS "payment_requests_requester_id_status_due_date_idx" ON "payment_requests"("requester_id", "status", "due_date");
CREATE INDEX IF NOT EXISTS "payment_requests_due_date_idx" ON "payment_requests"("due_date");
CREATE INDEX IF NOT EXISTS "payment_requests_department_id_idx" ON "payment_requests"("department_id");
CREATE INDEX IF NOT EXISTS "payment_requests_item_id_idx" ON "payment_requests"("item_id");
CREATE INDEX IF NOT EXISTS "payment_requests_expense_unit_id_idx" ON "payment_requests"("expense_unit_id");
CREATE INDEX IF NOT EXISTS "payment_requests_gross_amount_idx" ON "payment_requests"("gross_amount");
CREATE INDEX IF NOT EXISTS "payment_requests_supplier_name_idx" ON "payment_requests"("supplier_name");
CREATE INDEX IF NOT EXISTS "payment_requests_created_at_idx" ON "payment_requests"("created_at");
CREATE INDEX IF NOT EXISTS "payment_requests_last_paid_at_idx" ON "payment_requests"("last_paid_at");
CREATE INDEX IF NOT EXISTS "payment_requests_requester_id_created_at_idx" ON "payment_requests"("requester_id", "created_at");
CREATE INDEX IF NOT EXISTS "payment_requests_status_due_date_idx" ON "payment_requests"("status", "due_date");
CREATE INDEX IF NOT EXISTS "payment_requests_status_created_at_idx" ON "payment_requests"("status", "created_at");
CREATE INDEX IF NOT EXISTS "payment_requests_requester_id_status_created_at_idx" ON "payment_requests"("requester_id", "status", "created_at");

-- expense_items
CREATE TABLE IF NOT EXISTS "expense_items" (
  "id"             TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "item"           TEXT         NOT NULL,
  "code"           TEXT         NOT NULL,
  "category"       TEXT         NOT NULL,
  "company"        TEXT         NOT NULL,
  "cost_center_id" TEXT         NOT NULL,
  "department_id"  TEXT,
  "is_active"      BOOLEAN      NOT NULL DEFAULT true,
  "created_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "expense_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "expense_items_cost_center_id_idx" ON "expense_items"("cost_center_id");
CREATE INDEX IF NOT EXISTS "expense_items_department_id_idx" ON "expense_items"("department_id");
CREATE INDEX IF NOT EXISTS "expense_items_item_idx" ON "expense_items"("item");
CREATE INDEX IF NOT EXISTS "expense_items_code_idx" ON "expense_items"("code");
CREATE INDEX IF NOT EXISTS "expense_items_is_active_idx" ON "expense_items"("is_active");
CREATE INDEX IF NOT EXISTS "expense_items_cost_center_id_is_active_idx" ON "expense_items"("cost_center_id", "is_active");

-- expense_units
CREATE TABLE IF NOT EXISTS "expense_units" (
  "id"          TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "name"        TEXT         NOT NULL,
  "code"        TEXT,
  "description" TEXT,
  "is_active"   BOOLEAN      NOT NULL DEFAULT true,
  "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "expense_units_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "expense_units_name_key" ON "expense_units"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "expense_units_code_key" ON "expense_units"("code");
CREATE INDEX IF NOT EXISTS "expense_units_is_active_idx" ON "expense_units"("is_active");

-- payment_installments
CREATE TABLE IF NOT EXISTS "payment_installments" (
  "id"                 TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "payment_request_id" TEXT         NOT NULL,
  "installment_number" INTEGER      NOT NULL,
  "amount"             DECIMAL(14,2) NOT NULL,
  "due_date"           TIMESTAMP(3) NOT NULL,
  "is_down_payment"    BOOLEAN      NOT NULL DEFAULT false,
  "paid_at"            TIMESTAMP(3),
  "paid_amount"        DECIMAL(14,2),
  "created_at"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_installments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "payment_installments_request_number_key"
  ON "payment_installments"("payment_request_id", "installment_number");
CREATE INDEX IF NOT EXISTS "payment_installments_payment_request_id_idx" ON "payment_installments"("payment_request_id");
CREATE INDEX IF NOT EXISTS "payment_installments_due_date_idx" ON "payment_installments"("due_date");
CREATE INDEX IF NOT EXISTS "payment_installments_paid_at_idx" ON "payment_installments"("paid_at");

-- payment_request_items
CREATE TABLE IF NOT EXISTS "payment_request_items" (
  "id"                 TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "payment_request_id" TEXT         NOT NULL,
  "item"               TEXT         NOT NULL,
  "item_id"            TEXT,
  "item_code"          TEXT,
  "item_category"      TEXT,
  "amount"             DECIMAL(14,2) NOT NULL,
  "created_at"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_request_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "payment_request_items_payment_request_id_idx" ON "payment_request_items"("payment_request_id");
CREATE INDEX IF NOT EXISTS "payment_request_items_item_id_idx" ON "payment_request_items"("item_id");

-- payment_budget_checks
CREATE TABLE IF NOT EXISTS "payment_budget_checks" (
  "id"                 TEXT                  NOT NULL DEFAULT gen_random_uuid(),
  "request_id"         TEXT                  NOT NULL,
  "status"             "PaymentBudgetStatus" NOT NULL DEFAULT 'APPROVED',
  "available_budget"   DECIMAL(14,2)         NOT NULL,
  "committed_budget"   DECIMAL(14,2)         NOT NULL,
  "pending_budget"     DECIMAL(14,2)         NOT NULL,
  "requested_amount"   DECIMAL(14,2)         NOT NULL,
  "threshold_exceeded" BOOLEAN               NOT NULL DEFAULT false,
  "notes"              TEXT,
  "checked_by"         TEXT,
  "checked_at"         TIMESTAMP(3)          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_budget_checks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "payment_budget_checks_request_id_idx" ON "payment_budget_checks"("request_id");

-- payment_compliance_reviews
CREATE TABLE IF NOT EXISTS "payment_compliance_reviews" (
  "id"                 TEXT                       NOT NULL DEFAULT gen_random_uuid(),
  "request_id"         TEXT                       NOT NULL,
  "analyst_id"         TEXT,
  "status"             "PaymentComplianceStatus"  NOT NULL DEFAULT 'PENDING',
  "notes"              TEXT,
  "invoice_valid"      BOOLEAN                    NOT NULL DEFAULT false,
  "cnpj_valid"         BOOLEAN                    NOT NULL DEFAULT false,
  "contract_attached"  BOOLEAN                    NOT NULL DEFAULT false,
  "documents_complete" BOOLEAN                    NOT NULL DEFAULT false,
  "policy_compliant"   BOOLEAN                    NOT NULL DEFAULT false,
  "bank_data_verified" BOOLEAN                    NOT NULL DEFAULT false,
  "reviewed_at"        TIMESTAMP(3),
  CONSTRAINT "payment_compliance_reviews_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "payment_compliance_reviews_request_id_idx" ON "payment_compliance_reviews"("request_id");
CREATE INDEX IF NOT EXISTS "payment_compliance_reviews_status_idx" ON "payment_compliance_reviews"("status");

-- payment_compliance_views
CREATE TABLE IF NOT EXISTS "payment_compliance_views" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "request_id" TEXT         NOT NULL,
  "user_id"    TEXT         NOT NULL,
  "viewed_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_compliance_views_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "payment_compliance_views_request_id_user_id_key"
  ON "payment_compliance_views"("request_id", "user_id");
CREATE INDEX IF NOT EXISTS "payment_compliance_views_request_id_idx" ON "payment_compliance_views"("request_id");
CREATE INDEX IF NOT EXISTS "payment_compliance_views_user_id_idx" ON "payment_compliance_views"("user_id");

-- payment_schedules
CREATE TABLE IF NOT EXISTS "payment_schedules" (
  "id"              TEXT                    NOT NULL DEFAULT gen_random_uuid(),
  "request_id"      TEXT                    NOT NULL,
  "installment_id"  TEXT,
  "payment_method"  "PaymentMethod"         NOT NULL,
  "bank_name"       TEXT,
  "agency"          TEXT,
  "account"         TEXT,
  "pix_key"         TEXT,
  "scheduled_date"  TIMESTAMP(3)            NOT NULL,
  "executed_date"   TIMESTAMP(3),
  "paid_amount"     DECIMAL(14,2),
  "status"          "PaymentScheduleStatus" NOT NULL DEFAULT 'PENDING',
  "responsible_id"  TEXT,
  "notes"           TEXT,
  "created_at"      TIMESTAMP(3)            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"      TIMESTAMP(3)            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_schedules_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "payment_schedules_request_id_idx" ON "payment_schedules"("request_id");
CREATE INDEX IF NOT EXISTS "payment_schedules_installment_id_idx" ON "payment_schedules"("installment_id");
CREATE INDEX IF NOT EXISTS "payment_schedules_status_idx" ON "payment_schedules"("status");
CREATE INDEX IF NOT EXISTS "payment_schedules_request_id_status_idx" ON "payment_schedules"("request_id", "status");
CREATE INDEX IF NOT EXISTS "payment_schedules_status_scheduled_date_idx" ON "payment_schedules"("status", "scheduled_date");
CREATE INDEX IF NOT EXISTS "payment_schedules_scheduled_date_idx" ON "payment_schedules"("scheduled_date");

-- payment_status_history
CREATE TABLE IF NOT EXISTS "payment_status_history" (
  "id"          TEXT                    NOT NULL DEFAULT gen_random_uuid(),
  "request_id"  TEXT                    NOT NULL,
  "from_status" "PaymentRequestStatus",
  "to_status"   "PaymentRequestStatus"  NOT NULL,
  "changed_by"  TEXT,
  "notes"       TEXT,
  "created_at"  TIMESTAMP(3)            NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_status_history_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "payment_status_history_request_id_idx" ON "payment_status_history"("request_id");
```

---

### 4.5 Tabelas de Departamentos e Centros de Custo

```sql
-- ============================================
-- DEPARTAMENTOS E CENTROS DE CUSTO
-- ============================================

-- departments
CREATE TABLE IF NOT EXISTS "departments" (
  "id"          TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "name"        TEXT         NOT NULL,
  "description" TEXT,
  "manager_id"  TEXT,
  "is_active"   BOOLEAN      NOT NULL DEFAULT true,
  "metadata"    JSONB,
  "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "departments_name_key" ON "departments"("name");
CREATE INDEX IF NOT EXISTS "departments_manager_id_idx" ON "departments"("manager_id");

-- department_users
CREATE TABLE IF NOT EXISTS "department_users" (
  "id"            TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "department_id" TEXT         NOT NULL,
  "user_id"       TEXT         NOT NULL,
  "role"          TEXT         NOT NULL,
  "created_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "department_users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "department_users_department_id_user_id_key"
  ON "department_users"("department_id", "user_id");
CREATE INDEX IF NOT EXISTS "department_users_department_id_idx" ON "department_users"("department_id");
CREATE INDEX IF NOT EXISTS "department_users_user_id_idx" ON "department_users"("user_id");

-- cost_centers
CREATE TABLE IF NOT EXISTS "cost_centers" (
  "id"                        TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "code"                      TEXT         NOT NULL,
  "description"               TEXT,
  "department_id"             TEXT         NOT NULL,
  "budget_year"               INTEGER      NOT NULL,
  "budget_total"              DECIMAL(14,2) NOT NULL,
  "tolerance_percentage"      DECIMAL(5,4),
  "priority"                  INTEGER      DEFAULT 1,
  "metadata"                  JSONB,
  "items_spreadsheet_file_id" TEXT,
  "items_data"                JSONB,
  "created_at"                TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"                TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cost_centers_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "cost_centers_code_key" ON "cost_centers"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "cost_centers_department_id_key" ON "cost_centers"("department_id");
CREATE UNIQUE INDEX IF NOT EXISTS "cost_centers_items_spreadsheet_file_id_key" ON "cost_centers"("items_spreadsheet_file_id");
CREATE INDEX IF NOT EXISTS "cost_centers_department_id_idx" ON "cost_centers"("department_id");
CREATE INDEX IF NOT EXISTS "cost_centers_code_idx" ON "cost_centers"("code");
CREATE INDEX IF NOT EXISTS "cost_centers_budget_year_idx" ON "cost_centers"("budget_year");

-- cost_center_balances
CREATE TABLE IF NOT EXISTS "cost_center_balances" (
  "id"               TEXT          NOT NULL DEFAULT gen_random_uuid(),
  "cost_center_id"   TEXT          NOT NULL,
  "budget_year"      INTEGER       NOT NULL,
  "budget_total"     DECIMAL(14,2) NOT NULL,
  "budget_committed" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "budget_spent"     DECIMAL(14,2) NOT NULL DEFAULT 0,
  "budget_available" DECIMAL(14,2) NOT NULL,
  "updated_at"       TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cost_center_balances_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "cost_center_balances_cost_center_id_budget_year_key"
  ON "cost_center_balances"("cost_center_id", "budget_year");
CREATE INDEX IF NOT EXISTS "cost_center_balances_cost_center_id_idx" ON "cost_center_balances"("cost_center_id");
CREATE INDEX IF NOT EXISTS "cost_center_balances_budget_year_idx" ON "cost_center_balances"("budget_year");

-- budget_transactions
CREATE TABLE IF NOT EXISTS "budget_transactions" (
  "id"               TEXT          NOT NULL DEFAULT gen_random_uuid(),
  "cost_center_id"   TEXT          NOT NULL,
  "request_id"       TEXT,
  "transaction_type" TEXT          NOT NULL,
  "amount"           DECIMAL(14,2) NOT NULL,
  "description"      TEXT,
  "metadata"         JSONB,
  "created_at"       TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "budget_transactions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "budget_transactions_cost_center_id_idx" ON "budget_transactions"("cost_center_id");
CREATE INDEX IF NOT EXISTS "budget_transactions_request_id_idx" ON "budget_transactions"("request_id");
CREATE INDEX IF NOT EXISTS "budget_transactions_transaction_type_idx" ON "budget_transactions"("transaction_type");
CREATE INDEX IF NOT EXISTS "budget_transactions_created_at_idx" ON "budget_transactions"("created_at");
```

---

### 4.6 Tabelas de Governança e Auditoria

```sql
-- ============================================
-- GOVERNANÇA E AUDITORIA
-- ============================================

-- governance_audit
CREATE TABLE IF NOT EXISTS "governance_audit" (
  "id"            TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "user_id"       TEXT         NOT NULL,
  "action"        TEXT         NOT NULL,
  "resource_type" TEXT         NOT NULL,
  "resource_id"   TEXT,
  "before"        JSONB,
  "after"         JSONB,
  "justification" TEXT,
  "ip_address"    TEXT,
  "user_agent"    TEXT,
  "created_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "governance_audit_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "governance_audit_user_id_idx" ON "governance_audit"("user_id");
CREATE INDEX IF NOT EXISTS "governance_audit_resource_type_resource_id_idx" ON "governance_audit"("resource_type", "resource_id");
CREATE INDEX IF NOT EXISTS "governance_audit_created_at_idx" ON "governance_audit"("created_at");

-- budget_alerts
CREATE TABLE IF NOT EXISTS "budget_alerts" (
  "id"             TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "cost_center_id" TEXT,
  "department_id"  TEXT,
  "alert_type"     TEXT         NOT NULL,
  "severity"       TEXT         NOT NULL DEFAULT 'warning',
  "message"        TEXT         NOT NULL,
  "is_resolved"    BOOLEAN      NOT NULL DEFAULT false,
  "resolved_by"    TEXT,
  "resolved_at"    TIMESTAMP(3),
  "metadata"       JSONB,
  "created_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "budget_alerts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "budget_alerts_cost_center_id_idx" ON "budget_alerts"("cost_center_id");
CREATE INDEX IF NOT EXISTS "budget_alerts_department_id_idx" ON "budget_alerts"("department_id");
CREATE INDEX IF NOT EXISTS "budget_alerts_alert_type_idx" ON "budget_alerts"("alert_type");
CREATE INDEX IF NOT EXISTS "budget_alerts_is_resolved_idx" ON "budget_alerts"("is_resolved");
CREATE INDEX IF NOT EXISTS "budget_alerts_created_at_idx" ON "budget_alerts"("created_at");

-- liquidity_policies
CREATE TABLE IF NOT EXISTS "liquidity_policies" (
  "id"                  TEXT          NOT NULL DEFAULT gen_random_uuid(),
  "name"                TEXT          NOT NULL,
  "description"         TEXT,
  "min_cash_reserve"    DECIMAL(14,2),
  "max_payment_delay"   INTEGER,
  "priority_rules"      JSONB,
  "auto_approval_rules" JSONB,
  "is_active"           BOOLEAN       NOT NULL DEFAULT true,
  "created_by"          TEXT          NOT NULL,
  "updated_by"          TEXT,
  "created_at"          TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"          TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "liquidity_policies_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "liquidity_policies_name_key" ON "liquidity_policies"("name");
CREATE INDEX IF NOT EXISTS "liquidity_policies_is_active_idx" ON "liquidity_policies"("is_active");

-- governance_requests
CREATE TABLE IF NOT EXISTS "governance_requests" (
  "id"               TEXT                       NOT NULL DEFAULT gen_random_uuid(),
  "request_type"     TEXT                       NOT NULL,
  "resource_type"    TEXT                       NOT NULL,
  "resource_id"      TEXT,
  "requested_by"     TEXT                       NOT NULL,
  "requested_data"   JSONB                      NOT NULL,
  "justification"    TEXT,
  "status"           "GovernanceRequestStatus"  NOT NULL DEFAULT 'PENDING',
  "approved_by"      TEXT,
  "approved_at"      TIMESTAMP(3),
  "rejection_reason" TEXT,
  "metadata"         JSONB,
  "created_at"       TIMESTAMP(3)               NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"       TIMESTAMP(3)               NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "governance_requests_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "governance_requests_request_type_idx" ON "governance_requests"("request_type");
CREATE INDEX IF NOT EXISTS "governance_requests_status_idx" ON "governance_requests"("status");
CREATE INDEX IF NOT EXISTS "governance_requests_requested_by_idx" ON "governance_requests"("requested_by");
CREATE INDEX IF NOT EXISTS "governance_requests_created_at_idx" ON "governance_requests"("created_at");
```

---

### 4.7 Tabelas de Manutenção de Veículos

```sql
-- ============================================
-- MANUTENÇÃO DE VEÍCULOS
-- ============================================

-- vehicles
CREATE TABLE IF NOT EXISTS "vehicles" (
  "id"              TEXT          NOT NULL DEFAULT gen_random_uuid(),
  "plate"           TEXT          NOT NULL,
  "brand"           TEXT          NOT NULL,
  "model"           TEXT          NOT NULL,
  "year"            INTEGER       NOT NULL,
  "color"           TEXT,
  "chassis_number"  TEXT,
  "renavam"         TEXT,
  "fuel_type"       TEXT,
  "current_mileage" DECIMAL(10,2),
  "department_id"   TEXT,
  "is_active"       BOOLEAN       NOT NULL DEFAULT true,
  "notes"           TEXT,
  "created_at"      TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"      TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "vehicles_plate_key" ON "vehicles"("plate");
CREATE UNIQUE INDEX IF NOT EXISTS "vehicles_chassis_number_key" ON "vehicles"("chassis_number");
CREATE UNIQUE INDEX IF NOT EXISTS "vehicles_renavam_key" ON "vehicles"("renavam");
CREATE INDEX IF NOT EXISTS "vehicles_plate_idx" ON "vehicles"("plate");
CREATE INDEX IF NOT EXISTS "vehicles_department_id_idx" ON "vehicles"("department_id");
CREATE INDEX IF NOT EXISTS "vehicles_is_active_idx" ON "vehicles"("is_active");

-- maintenances
CREATE TABLE IF NOT EXISTS "maintenances" (
  "id"                    TEXT               NOT NULL DEFAULT gen_random_uuid(),
  "vehicle_id"            TEXT               NOT NULL,
  "maintenance_type"      "MaintenanceType"  NOT NULL,
  "status"                "MaintenanceStatus" NOT NULL DEFAULT 'SCHEDULED',
  "scheduled_date"        TIMESTAMP(3),
  "start_date"            TIMESTAMP(3),
  "completed_date"        TIMESTAMP(3),
  "mileage_at_service"    DECIMAL(10,2),
  "service_provider"      TEXT,
  "service_provider_cnpj" TEXT,
  "total_cost"            DECIMAL(14,2)      NOT NULL,
  "labor_cost"            DECIMAL(14,2),
  "parts_cost"            DECIMAL(14,2),
  "description"           TEXT,
  "performed_by"          TEXT,
  "notes"                 TEXT,
  "created_at"            TIMESTAMP(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"            TIMESTAMP(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "maintenances_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "maintenances_vehicle_id_idx" ON "maintenances"("vehicle_id");
CREATE INDEX IF NOT EXISTS "maintenances_status_idx" ON "maintenances"("status");
CREATE INDEX IF NOT EXISTS "maintenances_maintenance_type_idx" ON "maintenances"("maintenance_type");
CREATE INDEX IF NOT EXISTS "maintenances_scheduled_date_idx" ON "maintenances"("scheduled_date");
CREATE INDEX IF NOT EXISTS "maintenances_completed_date_idx" ON "maintenances"("completed_date");
CREATE INDEX IF NOT EXISTS "maintenances_performed_by_idx" ON "maintenances"("performed_by");

-- maintenance_items
CREATE TABLE IF NOT EXISTS "maintenance_items" (
  "id"             TEXT          NOT NULL DEFAULT gen_random_uuid(),
  "maintenance_id" TEXT          NOT NULL,
  "item_type"      TEXT          NOT NULL,
  "name"           TEXT          NOT NULL,
  "description"    TEXT,
  "quantity"       DECIMAL(10,2) NOT NULL DEFAULT 1,
  "unit_price"     DECIMAL(14,2) NOT NULL,
  "total_price"    DECIMAL(14,2) NOT NULL,
  "part_number"    TEXT,
  "brand"          TEXT,
  "warranty_days"  INTEGER,
  "created_at"     TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "maintenance_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "maintenance_items_maintenance_id_idx" ON "maintenance_items"("maintenance_id");
CREATE INDEX IF NOT EXISTS "maintenance_items_item_type_idx" ON "maintenance_items"("item_type");

-- maintenance_warranties
CREATE TABLE IF NOT EXISTS "maintenance_warranties" (
  "id"             TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "maintenance_id" TEXT         NOT NULL,
  "item_id"        TEXT,
  "warranty_type"  TEXT         NOT NULL,
  "description"    TEXT,
  "start_date"     TIMESTAMP(3) NOT NULL,
  "end_date"       TIMESTAMP(3) NOT NULL,
  "warranty_days"  INTEGER      NOT NULL,
  "is_active"      BOOLEAN      NOT NULL DEFAULT true,
  "notes"          TEXT,
  "created_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "maintenance_warranties_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "maintenance_warranties_maintenance_id_idx" ON "maintenance_warranties"("maintenance_id");
CREATE INDEX IF NOT EXISTS "maintenance_warranties_item_id_idx" ON "maintenance_warranties"("item_id");
CREATE INDEX IF NOT EXISTS "maintenance_warranties_is_active_idx" ON "maintenance_warranties"("is_active");
CREATE INDEX IF NOT EXISTS "maintenance_warranties_end_date_idx" ON "maintenance_warranties"("end_date");
```

---

### 4.8 Tabelas de Gestão de Assinaturas

```sql
-- ============================================
-- GESTÃO DE ASSINATURAS
-- ============================================

-- cards
CREATE TABLE IF NOT EXISTS "cards" (
  "id"          TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "name"        TEXT         NOT NULL,
  "last_digits" TEXT         NOT NULL,
  "user_id"     TEXT         NOT NULL,
  "is_active"   BOOLEAN      NOT NULL DEFAULT true,
  "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cards_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "cards_user_id_last_digits_key" ON "cards"("user_id", "last_digits");
CREATE INDEX IF NOT EXISTS "cards_user_id_idx" ON "cards"("user_id");
CREATE INDEX IF NOT EXISTS "cards_is_active_idx" ON "cards"("is_active");

-- subscriptions
CREATE TABLE IF NOT EXISTS "subscriptions" (
  "id"               TEXT                 NOT NULL DEFAULT gen_random_uuid(),
  "service_name"     TEXT                 NOT NULL,
  "amount"           DECIMAL(14,2)        NOT NULL,
  "amount_usd"       DECIMAL(14,2),
  "exchange_rate"    DECIMAL(10,4),
  "responsible_name" TEXT,
  "start_date"       TIMESTAMP(3),
  "end_date"         TIMESTAMP(3),
  "purpose"          TEXT,
  "due_day"          INTEGER              NOT NULL,
  "card_id"          TEXT                 NOT NULL,
  "sector"           TEXT                 NOT NULL,
  "department_id"    TEXT,
  "status"           "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
  "user_id"          TEXT                 NOT NULL,
  "canceled_at"      TIMESTAMP(3),
  "created_at"       TIMESTAMP(3)         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at"       TIMESTAMP(3)         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "subscriptions_card_id_idx" ON "subscriptions"("card_id");
CREATE INDEX IF NOT EXISTS "subscriptions_user_id_idx" ON "subscriptions"("user_id");
CREATE INDEX IF NOT EXISTS "subscriptions_status_idx" ON "subscriptions"("status");
CREATE INDEX IF NOT EXISTS "subscriptions_due_day_idx" ON "subscriptions"("due_day");
CREATE INDEX IF NOT EXISTS "subscriptions_sector_idx" ON "subscriptions"("sector");
CREATE INDEX IF NOT EXISTS "subscriptions_department_id_idx" ON "subscriptions"("department_id");
CREATE INDEX IF NOT EXISTS "subscriptions_start_date_idx" ON "subscriptions"("start_date");
CREATE INDEX IF NOT EXISTS "subscriptions_end_date_idx" ON "subscriptions"("end_date");

-- subscription_renewals
CREATE TABLE IF NOT EXISTS "subscription_renewals" (
  "id"              TEXT          NOT NULL DEFAULT gen_random_uuid(),
  "subscription_id" TEXT          NOT NULL,
  "renewal_date"    TIMESTAMP(3)  NOT NULL,
  "amount"          DECIMAL(14,2) NOT NULL,
  "amount_usd"      DECIMAL(14,2),
  "exchange_rate"   DECIMAL(10,4),
  "created_at"      TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "subscription_renewals_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "subscription_renewals_subscription_id_renewal_date_key"
  ON "subscription_renewals"("subscription_id", "renewal_date");
CREATE INDEX IF NOT EXISTS "subscription_renewals_subscription_id_idx" ON "subscription_renewals"("subscription_id");
CREATE INDEX IF NOT EXISTS "subscription_renewals_renewal_date_idx" ON "subscription_renewals"("renewal_date");

-- exchange_rate_history
CREATE TABLE IF NOT EXISTS "exchange_rate_history" (
  "id"              TEXT          NOT NULL DEFAULT gen_random_uuid(),
  "subscription_id" TEXT          NOT NULL,
  "date"            TIMESTAMP(3)  NOT NULL,
  "exchange_rate"   DECIMAL(10,4) NOT NULL,
  "source"          TEXT,
  "created_at"      TIMESTAMP(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "exchange_rate_history_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "exchange_rate_history_subscription_id_idx" ON "exchange_rate_history"("subscription_id");
CREATE INDEX IF NOT EXISTS "exchange_rate_history_date_idx" ON "exchange_rate_history"("date");
```

---

### 4.9 Tabelas V2 - ACL e Share Links

```sql
-- ============================================
-- V2: ACL E SHARE LINKS PARA TABELAS
-- ============================================

-- form_table_access
CREATE TABLE IF NOT EXISTS "form_table_access" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "form_id"    TEXT         NOT NULL,
  "user_id"    TEXT         NOT NULL,
  "role"       TEXT         NOT NULL DEFAULT 'viewer',
  "created_by" TEXT         NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_table_access_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "form_table_access_form_id_user_id_key" ON "form_table_access"("form_id", "user_id");
CREATE INDEX IF NOT EXISTS "form_table_access_form_id_idx" ON "form_table_access"("form_id");
CREATE INDEX IF NOT EXISTS "form_table_access_user_id_idx" ON "form_table_access"("user_id");

-- form_table_share_links
CREATE TABLE IF NOT EXISTS "form_table_share_links" (
  "id"         TEXT         NOT NULL DEFAULT gen_random_uuid(),
  "form_id"    TEXT         NOT NULL,
  "role"       TEXT         NOT NULL DEFAULT 'viewer',
  "token_hash" TEXT         NOT NULL,
  "created_by" TEXT         NOT NULL,
  "expires_at" TIMESTAMP(3),
  "revoked_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_table_share_links_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "form_table_share_links_form_id_idx" ON "form_table_share_links"("form_id");
CREATE INDEX IF NOT EXISTS "form_table_share_links_token_hash_idx" ON "form_table_share_links"("token_hash");
```

---

## 5. Índices

> Todos os índices já foram incluídos junto com as tabelas acima. Para referência rápida, o projeto possui **100+ índices** distribuídos entre:

| Categoria | Quantidade Aprox. |
|---|---|
| Primary Keys | 35 |
| Unique Constraints | 18 |
| Índices compostos (multi-coluna) | 20+ |
| Índices simples | 60+ |

---

## 6. Foreign Keys

> Execute **após** todas as tabelas terem sido criadas.

```sql
-- ============================================
-- FOREIGN KEYS (todas as tabelas)
-- ============================================

-- forms
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'forms_created_by_fkey') THEN
    ALTER TABLE "forms" ADD CONSTRAINT "forms_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'forms_sector_id_fkey') THEN
    ALTER TABLE "forms" ADD CONSTRAINT "forms_sector_id_fkey"
      FOREIGN KEY ("sector_id") REFERENCES "sectors"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- form_submissions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_submissions_form_id_fkey') THEN
    ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_form_id_fkey"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_submissions_submitted_by_fkey') THEN
    ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_submitted_by_fkey"
      FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_submissions_approved_by_fkey') THEN
    ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_approved_by_fkey"
      FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_submissions_rejected_by_fkey') THEN
    ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_rejected_by_fkey"
      FOREIGN KEY ("rejected_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- permissions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'permissions_user_id_fkey') THEN
    ALTER TABLE "permissions" ADD CONSTRAINT "permissions_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'permissions_form_id_fkey') THEN
    ALTER TABLE "permissions" ADD CONSTRAINT "permissions_form_id_fkey"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- activity_logs
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'activity_logs_user_id_fkey') THEN
    ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- files
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_uploaded_by_fkey') THEN
    ALTER TABLE "files" ADD CONSTRAINT "files_uploaded_by_fkey"
      FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_form_submission_id_fkey') THEN
    ALTER TABLE "files" ADD CONSTRAINT "files_form_submission_id_fkey"
      FOREIGN KEY ("form_submission_id") REFERENCES "form_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_payment_request_id_fkey') THEN
    ALTER TABLE "files" ADD CONSTRAINT "files_payment_request_id_fkey"
      FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_payment_schedule_id_fkey') THEN
    ALTER TABLE "files" ADD CONSTRAINT "files_payment_schedule_id_fkey"
      FOREIGN KEY ("payment_schedule_id") REFERENCES "payment_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_maintenance_id_fkey') THEN
    ALTER TABLE "files" ADD CONSTRAINT "files_maintenance_id_fkey"
      FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_subscription_renewal_id_fkey') THEN
    ALTER TABLE "files" ADD CONSTRAINT "files_subscription_renewal_id_fkey"
      FOREIGN KEY ("subscription_renewal_id") REFERENCES "subscription_renewals"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'files_subscription_id_fkey') THEN
    ALTER TABLE "files" ADD CONSTRAINT "files_subscription_id_fkey"
      FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- notifications
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_user_id_fkey') THEN
    ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- approval_workflows
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'approval_workflows_form_id_fkey') THEN
    ALTER TABLE "approval_workflows" ADD CONSTRAINT "approval_workflows_form_id_fkey"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- approval_steps
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'approval_steps_workflow_id_fkey') THEN
    ALTER TABLE "approval_steps" ADD CONSTRAINT "approval_steps_workflow_id_fkey"
      FOREIGN KEY ("workflow_id") REFERENCES "approval_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- form_permissions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_permissions_user_id_fkey') THEN
    ALTER TABLE "form_permissions" ADD CONSTRAINT "form_permissions_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_permissions_form_id_fkey') THEN
    ALTER TABLE "form_permissions" ADD CONSTRAINT "form_permissions_form_id_fkey"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- form_integrations
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_integrations_form_id_fkey') THEN
    ALTER TABLE "form_integrations" ADD CONSTRAINT "form_integrations_form_id_fkey"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- app_access
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'app_access_user_id_fkey') THEN
    ALTER TABLE "app_access" ADD CONSTRAINT "app_access_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- module_permissions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'module_permissions_user_id_fkey') THEN
    ALTER TABLE "module_permissions" ADD CONSTRAINT "module_permissions_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_requests
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_requests_requester_id_fkey') THEN
    ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_requester_id_fkey"
      FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_requests_cost_center_id_fkey') THEN
    ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_cost_center_id_fkey"
      FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_requests_department_id_fkey') THEN
    ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_department_id_fkey"
      FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_requests_item_id_fkey') THEN
    ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_item_id_fkey"
      FOREIGN KEY ("item_id") REFERENCES "expense_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_requests_expense_unit_id_fkey') THEN
    ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_expense_unit_id_fkey"
      FOREIGN KEY ("expense_unit_id") REFERENCES "expense_units"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- expense_items
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'expense_items_cost_center_id_fkey') THEN
    ALTER TABLE "expense_items" ADD CONSTRAINT "expense_items_cost_center_id_fkey"
      FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'expense_items_department_id_fkey') THEN
    ALTER TABLE "expense_items" ADD CONSTRAINT "expense_items_department_id_fkey"
      FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_installments
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_installments_payment_request_id_fkey') THEN
    ALTER TABLE "payment_installments" ADD CONSTRAINT "payment_installments_payment_request_id_fkey"
      FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_request_items
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_request_items_payment_request_id_fkey') THEN
    ALTER TABLE "payment_request_items" ADD CONSTRAINT "payment_request_items_payment_request_id_fkey"
      FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_request_items_item_id_fkey') THEN
    ALTER TABLE "payment_request_items" ADD CONSTRAINT "payment_request_items_item_id_fkey"
      FOREIGN KEY ("item_id") REFERENCES "expense_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_budget_checks
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_budget_checks_request_id_fkey') THEN
    ALTER TABLE "payment_budget_checks" ADD CONSTRAINT "payment_budget_checks_request_id_fkey"
      FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_budget_checks_checked_by_fkey') THEN
    ALTER TABLE "payment_budget_checks" ADD CONSTRAINT "payment_budget_checks_checked_by_fkey"
      FOREIGN KEY ("checked_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_compliance_reviews
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_compliance_reviews_request_id_fkey') THEN
    ALTER TABLE "payment_compliance_reviews" ADD CONSTRAINT "payment_compliance_reviews_request_id_fkey"
      FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_compliance_reviews_analyst_id_fkey') THEN
    ALTER TABLE "payment_compliance_reviews" ADD CONSTRAINT "payment_compliance_reviews_analyst_id_fkey"
      FOREIGN KEY ("analyst_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_compliance_views
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_compliance_views_request_id_fkey') THEN
    ALTER TABLE "payment_compliance_views" ADD CONSTRAINT "payment_compliance_views_request_id_fkey"
      FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_compliance_views_user_id_fkey') THEN
    ALTER TABLE "payment_compliance_views" ADD CONSTRAINT "payment_compliance_views_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_schedules
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_schedules_request_id_fkey') THEN
    ALTER TABLE "payment_schedules" ADD CONSTRAINT "payment_schedules_request_id_fkey"
      FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_schedules_installment_id_fkey') THEN
    ALTER TABLE "payment_schedules" ADD CONSTRAINT "payment_schedules_installment_id_fkey"
      FOREIGN KEY ("installment_id") REFERENCES "payment_installments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_schedules_responsible_id_fkey') THEN
    ALTER TABLE "payment_schedules" ADD CONSTRAINT "payment_schedules_responsible_id_fkey"
      FOREIGN KEY ("responsible_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- payment_status_history
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_status_history_request_id_fkey') THEN
    ALTER TABLE "payment_status_history" ADD CONSTRAINT "payment_status_history_request_id_fkey"
      FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payment_status_history_changed_by_fkey') THEN
    ALTER TABLE "payment_status_history" ADD CONSTRAINT "payment_status_history_changed_by_fkey"
      FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- departments
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'departments_manager_id_fkey') THEN
    ALTER TABLE "departments" ADD CONSTRAINT "departments_manager_id_fkey"
      FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- department_users
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'department_users_department_id_fkey') THEN
    ALTER TABLE "department_users" ADD CONSTRAINT "department_users_department_id_fkey"
      FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'department_users_user_id_fkey') THEN
    ALTER TABLE "department_users" ADD CONSTRAINT "department_users_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- cost_centers
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cost_centers_department_id_fkey') THEN
    ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_department_id_fkey"
      FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cost_centers_items_spreadsheet_file_id_fkey') THEN
    ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_items_spreadsheet_file_id_fkey"
      FOREIGN KEY ("items_spreadsheet_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- cost_center_balances
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cost_center_balances_cost_center_id_fkey') THEN
    ALTER TABLE "cost_center_balances" ADD CONSTRAINT "cost_center_balances_cost_center_id_fkey"
      FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- budget_transactions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'budget_transactions_cost_center_id_fkey') THEN
    ALTER TABLE "budget_transactions" ADD CONSTRAINT "budget_transactions_cost_center_id_fkey"
      FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'budget_transactions_request_id_fkey') THEN
    ALTER TABLE "budget_transactions" ADD CONSTRAINT "budget_transactions_request_id_fkey"
      FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- governance_audit
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'governance_audit_user_id_fkey') THEN
    ALTER TABLE "governance_audit" ADD CONSTRAINT "governance_audit_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- budget_alerts
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'budget_alerts_cost_center_id_fkey') THEN
    ALTER TABLE "budget_alerts" ADD CONSTRAINT "budget_alerts_cost_center_id_fkey"
      FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'budget_alerts_department_id_fkey') THEN
    ALTER TABLE "budget_alerts" ADD CONSTRAINT "budget_alerts_department_id_fkey"
      FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'budget_alerts_resolved_by_fkey') THEN
    ALTER TABLE "budget_alerts" ADD CONSTRAINT "budget_alerts_resolved_by_fkey"
      FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- liquidity_policies
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'liquidity_policies_created_by_fkey') THEN
    ALTER TABLE "liquidity_policies" ADD CONSTRAINT "liquidity_policies_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'liquidity_policies_updated_by_fkey') THEN
    ALTER TABLE "liquidity_policies" ADD CONSTRAINT "liquidity_policies_updated_by_fkey"
      FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- governance_requests
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'governance_requests_requested_by_fkey') THEN
    ALTER TABLE "governance_requests" ADD CONSTRAINT "governance_requests_requested_by_fkey"
      FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'governance_requests_approved_by_fkey') THEN
    ALTER TABLE "governance_requests" ADD CONSTRAINT "governance_requests_approved_by_fkey"
      FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- vehicles
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vehicles_department_id_fkey') THEN
    ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_department_id_fkey"
      FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- maintenances
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenances_vehicle_id_fkey') THEN
    ALTER TABLE "maintenances" ADD CONSTRAINT "maintenances_vehicle_id_fkey"
      FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenances_performed_by_fkey') THEN
    ALTER TABLE "maintenances" ADD CONSTRAINT "maintenances_performed_by_fkey"
      FOREIGN KEY ("performed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- maintenance_items
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenance_items_maintenance_id_fkey') THEN
    ALTER TABLE "maintenance_items" ADD CONSTRAINT "maintenance_items_maintenance_id_fkey"
      FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- maintenance_warranties
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenance_warranties_maintenance_id_fkey') THEN
    ALTER TABLE "maintenance_warranties" ADD CONSTRAINT "maintenance_warranties_maintenance_id_fkey"
      FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'maintenance_warranties_item_id_fkey') THEN
    ALTER TABLE "maintenance_warranties" ADD CONSTRAINT "maintenance_warranties_item_id_fkey"
      FOREIGN KEY ("item_id") REFERENCES "maintenance_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- cards
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cards_user_id_fkey') THEN
    ALTER TABLE "cards" ADD CONSTRAINT "cards_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- subscriptions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_card_id_fkey') THEN
    ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_card_id_fkey"
      FOREIGN KEY ("card_id") REFERENCES "cards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_user_id_fkey') THEN
    ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_department_id_fkey') THEN
    ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_department_id_fkey"
      FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- subscription_renewals
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscription_renewals_subscription_id_fkey') THEN
    ALTER TABLE "subscription_renewals" ADD CONSTRAINT "subscription_renewals_subscription_id_fkey"
      FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- exchange_rate_history
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exchange_rate_history_subscription_id_fkey') THEN
    ALTER TABLE "exchange_rate_history" ADD CONSTRAINT "exchange_rate_history_subscription_id_fkey"
      FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- form_table_access
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_access_form_id_fkey') THEN
    ALTER TABLE "form_table_access" ADD CONSTRAINT "form_table_access_form_id_fkey"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_access_user_id_fkey') THEN
    ALTER TABLE "form_table_access" ADD CONSTRAINT "form_table_access_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_access_created_by_fkey') THEN
    ALTER TABLE "form_table_access" ADD CONSTRAINT "form_table_access_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- form_table_share_links
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_share_links_form_id_fkey') THEN
    ALTER TABLE "form_table_share_links" ADD CONSTRAINT "form_table_share_links_form_id_fkey"
      FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_table_share_links_created_by_fkey') THEN
    ALTER TABLE "form_table_share_links" ADD CONSTRAINT "form_table_share_links_created_by_fkey"
      FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
```

---

## 7. Ordem de Execução

Para criar o banco do zero, execute os blocos SQL na seguinte ordem:

| Passo | Seção | Descrição |
|-------|-------|-----------|
| 1 | 4.1 | Criar todos os ENUMs |
| 2 | 4.2 | Tabelas core (users, sectors, forms, etc.) |
| 3 | 4.5 | Departamentos e centros de custo |
| 4 | 4.3 | Permissões e acesso |
| 5 | 4.4 | Módulo de pagamentos |
| 6 | 4.6 | Governança e auditoria |
| 7 | 4.7 | Manutenção de veículos |
| 8 | 4.8 | Gestão de assinaturas |
| 9 | 4.9 | V2 - ACL e Share Links |
| 10 | 6 | Foreign Keys (todas) |

> **Importante:** As foreign keys devem ser executadas por último, pois dependem de todas as tabelas já existirem.

---

## 8. Comandos Úteis do Prisma

```bash
# Gerar o Prisma Client (necessário após alterar schema.prisma)
npx prisma generate

# Rodar migrações em dev (cria migration SQL automaticamente)
npx prisma migrate dev

# Aplicar migrações em produção
npx prisma migrate deploy

# Resetar banco (CUIDADO: apaga todos os dados)
npx prisma migrate reset

# Visualizar banco no navegador
npx prisma studio

# Introspectar banco existente para gerar schema
npx prisma db pull

# Empurrar schema direto para o banco (sem criar migration)
npx prisma db push

# Rodar seed
npx prisma db seed
```

### Diagrama de Relacionamentos (resumo)

```
users ─┬── forms ──── form_submissions
       │              ├── files
       │              └── approval_workflows ── approval_steps
       ├── permissions
       ├── form_permissions
       ├── app_access
       ├── module_permissions
       ├── notifications
       ├── activity_logs
       ├── department_users ── departments ── cost_centers ── cost_center_balances
       │                                   │                 └── budget_transactions
       │                                   ├── budget_alerts
       │                                   ├── expense_items
       │                                   └── vehicles ── maintenances ── maintenance_items
       │                                                                 └── maintenance_warranties
       ├── payment_requests ─┬── payment_budget_checks
       │                     ├── payment_compliance_reviews
       │                     ├── payment_compliance_views
       │                     ├── payment_schedules
       │                     ├── payment_status_history
       │                     ├── payment_installments
       │                     ├── payment_request_items
       │                     └── budget_transactions
       ├── cards ── subscriptions ─┬── subscription_renewals
       │                           └── exchange_rate_history
       ├── governance_audit
       ├── governance_requests
       ├── liquidity_policies
       ├── form_table_access
       └── form_table_share_links
```

---

## Resumo das Tabelas

| # | Tabela | Módulo |
|---|--------|--------|
| 1 | `users` | Core |
| 2 | `sectors` | Core |
| 3 | `forms` | Core |
| 4 | `form_submissions` | Core |
| 5 | `permissions` | Permissões |
| 6 | `activity_logs` | Core |
| 7 | `system_settings` | Core |
| 8 | `files` | Core |
| 9 | `notifications` | Core |
| 10 | `approval_workflows` | Core |
| 11 | `approval_steps` | Core |
| 12 | `form_permissions` | Permissões |
| 13 | `form_integrations` | Core |
| 14 | `app_access` | Permissões |
| 15 | `module_permissions` | Permissões |
| 16 | `payment_requests` | Pagamentos |
| 17 | `expense_items` | Pagamentos |
| 18 | `expense_units` | Pagamentos |
| 19 | `payment_installments` | Pagamentos |
| 20 | `payment_request_items` | Pagamentos |
| 21 | `payment_budget_checks` | Pagamentos |
| 22 | `payment_compliance_reviews` | Pagamentos |
| 23 | `payment_compliance_views` | Pagamentos |
| 24 | `payment_schedules` | Pagamentos |
| 25 | `payment_status_history` | Pagamentos |
| 26 | `departments` | Organizacional |
| 27 | `department_users` | Organizacional |
| 28 | `cost_centers` | Orçamento |
| 29 | `cost_center_balances` | Orçamento |
| 30 | `budget_transactions` | Orçamento |
| 31 | `governance_audit` | Governança |
| 32 | `budget_alerts` | Governança |
| 33 | `liquidity_policies` | Governança |
| 34 | `governance_requests` | Governança |
| 35 | `vehicles` | Manutenção |
| 36 | `maintenances` | Manutenção |
| 37 | `maintenance_items` | Manutenção |
| 38 | `maintenance_warranties` | Manutenção |
| 39 | `cards` | Assinaturas |
| 40 | `subscriptions` | Assinaturas |
| 41 | `subscription_renewals` | Assinaturas |
| 42 | `exchange_rate_history` | Assinaturas |
| 43 | `form_table_access` | V2 ACL |
| 44 | `form_table_share_links` | V2 ACL |

**Total: 44 tabelas | 11 enums**
