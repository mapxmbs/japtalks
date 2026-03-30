-- ============================================================
-- SQL para criar a estrutura completa do banco de dados
-- Baseado em: backend/prisma/schema.prisma
-- Banco: PostgreSQL
--
-- INSTRUÇÕES:
--   1. Execute em um banco PostgreSQL vazio
--   2. Use no Supabase SQL Editor ou psql
--   3. Revise antes de aplicar em produção!
-- ============================================================

-- ============================================================
-- 1. ENUMS
-- ============================================================

CREATE TYPE "PaymentRequestType" AS ENUM ('INTERNAL', 'SUPPLIER', 'BILLS');

CREATE TYPE "PaymentRequestStatus" AS ENUM (
  'SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'BUDGET_REJECTED',
  'COMPLIANCE_PENDING', 'COMPLIANCE_APPROVED', 'COMPLIANCE_REJECTED',
  'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED', 'CANCELED'
);

CREATE TYPE "PaymentBudgetStatus" AS ENUM ('APPROVED', 'WARNING', 'REJECTED');

CREATE TYPE "PaymentComplianceStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TYPE "PaymentScheduleStatus" AS ENUM ('PENDING', 'SCHEDULED', 'PAID', 'CANCELED');

CREATE TYPE "PaymentMethod" AS ENUM (
  'PIX', 'BOLETO', 'CARD', 'TED', 'TRANSFER', 'TEF',
  'ENCONTRO_DE_CONTAS', 'ARQUIVO_BANCARIO', 'DINHEIRO',
  'DINHEIRO_LOGISTICA', 'DEBITO_AUTOMATICO'
);

CREATE TYPE "CardInvoiceStatus" AS ENUM ('PENDING', 'PAID', 'OVERDUE');

CREATE TYPE "GovernanceRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

CREATE TYPE "MaintenanceType" AS ENUM ('PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'OTHER');

CREATE TYPE "MaintenanceStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- ============================================================
-- 2. TABELAS (ordem respeitando dependências)
-- ============================================================

-- Tabelas base (sem dependências de outras tabelas do projeto)
CREATE TABLE "users" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'user',
  "department" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "google_id" TEXT,
  "picture" TEXT,
  "locale" TEXT,
  "last_login_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "sectors" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "color" TEXT DEFAULT '#3B82F6',
  "icon" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "sectors_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "system_settings" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  "description" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "expense_units" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT,
  "description" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "expense_units_pkey" PRIMARY KEY ("id")
);

-- Departamentos
CREATE TABLE "departments" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "manager_id" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);

-- Formulários
CREATE TABLE "forms" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "form_schema" JSONB NOT NULL,
  "is_published" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_by" TEXT NOT NULL,
  "sector_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "forms_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_submissions" (
  "id" TEXT NOT NULL,
  "form_id" TEXT NOT NULL,
  "submitted_by" TEXT NOT NULL,
  "submission_data" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "is_approved" BOOLEAN NOT NULL DEFAULT false,
  "approved_by" TEXT,
  "approved_at" TIMESTAMP(3),
  "comments" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "form_submissions_pkey" PRIMARY KEY ("id")
);

-- Arquivos (FKs para payment_requests, payment_schedules, maintenances são adicionadas depois)
CREATE TABLE "files" (
  "id" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "original_name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "size" BIGINT NOT NULL,
  "path" TEXT NOT NULL,
  "uploaded_by" TEXT NOT NULL,
  "form_submission_id" TEXT,
  "payment_request_id" TEXT,
  "payment_schedule_id" TEXT,
  "maintenance_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- Centros de custo
CREATE TABLE "cost_centers" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "description" TEXT,
  "department_id" TEXT NOT NULL,
  "budget_year" INTEGER NOT NULL,
  "budget_total" DECIMAL(14,2) NOT NULL,
  "tolerance_percentage" DECIMAL(5,4),
  "priority" INTEGER DEFAULT 1,
  "metadata" JSONB,
  "items_spreadsheet_file_id" TEXT,
  "items_data" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "cost_centers_pkey" PRIMARY KEY ("id")
);

-- Veículos e outras tabelas
CREATE TABLE "vehicles" (
  "id" TEXT NOT NULL,
  "plate" TEXT NOT NULL,
  "brand" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "color" TEXT,
  "chassis_number" TEXT,
  "renavam" TEXT,
  "fuel_type" TEXT,
  "current_mileage" DECIMAL(10,2),
  "department_id" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "maintenances" (
  "id" TEXT NOT NULL,
  "vehicle_id" TEXT NOT NULL,
  "maintenance_type" "MaintenanceType" NOT NULL,
  "status" "MaintenanceStatus" NOT NULL DEFAULT 'SCHEDULED',
  "scheduled_date" TIMESTAMP(3),
  "start_date" TIMESTAMP(3),
  "completed_date" TIMESTAMP(3),
  "mileage_at_service" DECIMAL(10,2),
  "service_provider" TEXT,
  "service_provider_cnpj" TEXT,
  "total_cost" DECIMAL(14,2) NOT NULL,
  "labor_cost" DECIMAL(14,2),
  "parts_cost" DECIMAL(14,2),
  "description" TEXT,
  "performed_by" TEXT,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "maintenances_pkey" PRIMARY KEY ("id")
);

-- Payment requests e relacionadas
CREATE TABLE "payment_requests" (
  "id" TEXT NOT NULL,
  "requester_id" TEXT NOT NULL,
  "request_type" "PaymentRequestType" NOT NULL,
  "expense_type" TEXT,
  "cost_center" TEXT NOT NULL,
  "cost_center_id" TEXT,
  "supplier_name" TEXT,
  "supplier_cnpj" TEXT,
  "document_number" TEXT,
  "gross_amount" DECIMAL(14,2) NOT NULL,
  "net_amount" DECIMAL(14,2),
  "due_date" TIMESTAMP(3) NOT NULL,
  "description" TEXT,
  "status" "PaymentRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
  "priority" TEXT DEFAULT 'normal',
  "budget_required" BOOLEAN NOT NULL DEFAULT true,
  "compliance_notes" TEXT,
  "cancellation_reason" TEXT,
  "department_id" TEXT,
  "item" TEXT,
  "item_id" TEXT,
  "item_code" TEXT,
  "item_category" TEXT,
  "item_company" TEXT,
  "expense_unit_id" TEXT,
  "payment_method" "PaymentMethod",
  "is_unaccounted_expense" BOOLEAN NOT NULL DEFAULT false,
  "bank_name" TEXT,
  "agency" TEXT,
  "account" TEXT,
  "pix_key" TEXT,
  "beneficiary_name" TEXT,
  "card_last_digits" TEXT,
  "card_id" TEXT,
  "card_name" TEXT,
  "card_invoice_due_date" TIMESTAMP(3),
  "card_invoice_status" "CardInvoiceStatus",
  "validate_budget_on_create" BOOLEAN NOT NULL DEFAULT false,
  "invoice_launched" BOOLEAN NOT NULL DEFAULT false,
  "is_batch_request" BOOLEAN NOT NULL DEFAULT false,
  "is_already_paid" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "expense_items" (
  "id" TEXT NOT NULL,
  "item" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "company" TEXT NOT NULL,
  "cost_center_id" TEXT NOT NULL,
  "department_id" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "expense_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_installments" (
  "id" TEXT NOT NULL,
  "payment_request_id" TEXT NOT NULL,
  "installment_number" INTEGER NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "due_date" TIMESTAMP(3) NOT NULL,
  "is_down_payment" BOOLEAN NOT NULL DEFAULT false,
  "paid_at" TIMESTAMP(3),
  "paid_amount" DECIMAL(14,2),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_installments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_request_items" (
  "id" TEXT NOT NULL,
  "payment_request_id" TEXT NOT NULL,
  "item" TEXT NOT NULL,
  "item_id" TEXT,
  "item_code" TEXT,
  "item_category" TEXT,
  "amount" DECIMAL(14,2) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_request_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_budget_checks" (
  "id" TEXT NOT NULL,
  "request_id" TEXT NOT NULL,
  "status" "PaymentBudgetStatus" NOT NULL DEFAULT 'APPROVED',
  "available_budget" DECIMAL(14,2) NOT NULL,
  "committed_budget" DECIMAL(14,2) NOT NULL,
  "pending_budget" DECIMAL(14,2) NOT NULL,
  "requested_amount" DECIMAL(14,2) NOT NULL,
  "threshold_exceeded" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "checked_by" TEXT,
  "checked_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_budget_checks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_compliance_reviews" (
  "id" TEXT NOT NULL,
  "request_id" TEXT NOT NULL,
  "analyst_id" TEXT,
  "status" "PaymentComplianceStatus" NOT NULL DEFAULT 'PENDING',
  "notes" TEXT,
  "invoice_valid" BOOLEAN NOT NULL DEFAULT false,
  "cnpj_valid" BOOLEAN NOT NULL DEFAULT false,
  "contract_attached" BOOLEAN NOT NULL DEFAULT false,
  "documents_complete" BOOLEAN NOT NULL DEFAULT false,
  "policy_compliant" BOOLEAN NOT NULL DEFAULT false,
  "bank_data_verified" BOOLEAN NOT NULL DEFAULT false,
  "reviewed_at" TIMESTAMP(3),
  CONSTRAINT "payment_compliance_reviews_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_compliance_views" (
  "id" TEXT NOT NULL,
  "request_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_compliance_views_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_schedules" (
  "id" TEXT NOT NULL,
  "request_id" TEXT NOT NULL,
  "installment_id" TEXT,
  "payment_method" "PaymentMethod" NOT NULL,
  "bank_name" TEXT,
  "agency" TEXT,
  "account" TEXT,
  "pix_key" TEXT,
  "scheduled_date" TIMESTAMP(3) NOT NULL,
  "executed_date" TIMESTAMP(3),
  "paid_amount" DECIMAL(14,2),
  "status" "PaymentScheduleStatus" NOT NULL DEFAULT 'PENDING',
  "responsible_id" TEXT,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_schedules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payment_status_history" (
  "id" TEXT NOT NULL,
  "request_id" TEXT NOT NULL,
  "from_status" "PaymentRequestStatus",
  "to_status" "PaymentRequestStatus" NOT NULL,
  "changed_by" TEXT,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_status_history_pkey" PRIMARY KEY ("id")
);

-- Demais tabelas
CREATE TABLE "permissions" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "form_id" TEXT NOT NULL,
  "can_view" BOOLEAN NOT NULL DEFAULT false,
  "can_edit" BOOLEAN NOT NULL DEFAULT false,
  "can_approve" BOOLEAN NOT NULL DEFAULT false,
  "can_delete" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "activity_logs" (
  "id" TEXT NOT NULL,
  "user_id" TEXT,
  "action" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "details" JSONB,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'info',
  "is_read" BOOLEAN NOT NULL DEFAULT false,
  "data" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "approval_workflows" (
  "id" TEXT NOT NULL,
  "form_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "approval_workflows_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "approval_steps" (
  "id" TEXT NOT NULL,
  "workflow_id" TEXT NOT NULL,
  "step_order" INTEGER NOT NULL,
  "approver_role" TEXT NOT NULL,
  "is_required" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "approval_steps_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_permissions" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "form_id" TEXT NOT NULL,
  "can_view" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "form_permissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_integrations" (
  "id" TEXT NOT NULL,
  "form_id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "config" JSONB NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "form_integrations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "app_access" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "app_name" TEXT NOT NULL,
  "has_access" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "app_access_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "module_permissions" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "module_name" TEXT NOT NULL,
  "can_access" BOOLEAN NOT NULL DEFAULT false,
  "can_create_requests" BOOLEAN NOT NULL DEFAULT false,
  "can_view_all_cost_centers" BOOLEAN NOT NULL DEFAULT false,
  "can_view_all_requests" BOOLEAN NOT NULL DEFAULT false,
  "can_approve" BOOLEAN NOT NULL DEFAULT false,
  "can_execute_payments" BOOLEAN NOT NULL DEFAULT false,
  "can_access_dashboard" BOOLEAN NOT NULL DEFAULT false,
  "can_access_compliance" BOOLEAN NOT NULL DEFAULT false,
  "can_access_scheduling" BOOLEAN NOT NULL DEFAULT false,
  "can_access_accounts_payable" BOOLEAN NOT NULL DEFAULT false,
  "can_access_accounts_paid" BOOLEAN NOT NULL DEFAULT false,
  "can_access_card_expenses" BOOLEAN NOT NULL DEFAULT false,
  "department_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "can_access_jap_receive" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "module_permissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "department_users" (
  "id" TEXT NOT NULL,
  "department_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "department_users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cost_center_balances" (
  "id" TEXT NOT NULL,
  "cost_center_id" TEXT NOT NULL,
  "budget_year" INTEGER NOT NULL,
  "budget_total" DECIMAL(14,2) NOT NULL,
  "budget_committed" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "budget_spent" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "budget_available" DECIMAL(14,2) NOT NULL,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cost_center_balances_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "budget_transactions" (
  "id" TEXT NOT NULL,
  "cost_center_id" TEXT NOT NULL,
  "request_id" TEXT,
  "transaction_type" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "description" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "budget_transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "governance_audit" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "before" JSONB,
  "after" JSONB,
  "justification" TEXT,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "governance_audit_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "budget_alerts" (
  "id" TEXT NOT NULL,
  "cost_center_id" TEXT,
  "department_id" TEXT,
  "alert_type" TEXT NOT NULL,
  "severity" TEXT NOT NULL DEFAULT 'warning',
  "message" TEXT NOT NULL,
  "is_resolved" BOOLEAN NOT NULL DEFAULT false,
  "resolved_by" TEXT,
  "resolved_at" TIMESTAMP(3),
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "budget_alerts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "liquidity_policies" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "min_cash_reserve" DECIMAL(14,2),
  "max_payment_delay" INTEGER,
  "priority_rules" JSONB,
  "auto_approval_rules" JSONB,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_by" TEXT NOT NULL,
  "updated_by" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "liquidity_policies_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "governance_requests" (
  "id" TEXT NOT NULL,
  "request_type" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "requested_by" TEXT NOT NULL,
  "requested_data" JSONB NOT NULL,
  "justification" TEXT,
  "status" "GovernanceRequestStatus" NOT NULL DEFAULT 'PENDING',
  "approved_by" TEXT,
  "approved_at" TIMESTAMP(3),
  "rejection_reason" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "governance_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "maintenance_items" (
  "id" TEXT NOT NULL,
  "maintenance_id" TEXT NOT NULL,
  "item_type" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "quantity" DECIMAL(10,2) NOT NULL DEFAULT 1,
  "unit_price" DECIMAL(14,2) NOT NULL,
  "total_price" DECIMAL(14,2) NOT NULL,
  "part_number" TEXT,
  "brand" TEXT,
  "warranty_days" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "maintenance_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "maintenance_warranties" (
  "id" TEXT NOT NULL,
  "maintenance_id" TEXT NOT NULL,
  "item_id" TEXT,
  "warranty_type" TEXT NOT NULL,
  "description" TEXT,
  "start_date" TIMESTAMP(3) NOT NULL,
  "end_date" TIMESTAMP(3) NOT NULL,
  "warranty_days" INTEGER NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "maintenance_warranties_pkey" PRIMARY KEY ("id")
);

-- ============================================================
-- 3. ÍNDICES ÚNICOS
-- ============================================================

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "sectors_name_key" ON "sectors"("name");
CREATE UNIQUE INDEX "system_settings_key_key" ON "system_settings"("key");
CREATE UNIQUE INDEX "form_permissions_user_id_form_id_key" ON "form_permissions"("user_id", "form_id");
CREATE UNIQUE INDEX "app_access_user_id_app_name_key" ON "app_access"("user_id", "app_name");
CREATE UNIQUE INDEX "module_permissions_user_id_module_name_key" ON "module_permissions"("user_id", "module_name");
CREATE UNIQUE INDEX "expense_units_name_key" ON "expense_units"("name");
CREATE UNIQUE INDEX "expense_units_code_key" ON "expense_units"("code");
CREATE UNIQUE INDEX "payment_installments_payment_request_id_installment_number_key" ON "payment_installments"("payment_request_id", "installment_number");
CREATE UNIQUE INDEX "payment_compliance_views_request_id_user_id_key" ON "payment_compliance_views"("request_id", "user_id");
CREATE UNIQUE INDEX "departments_name_key" ON "departments"("name");
CREATE UNIQUE INDEX "department_users_department_id_user_id_key" ON "department_users"("department_id", "user_id");
CREATE UNIQUE INDEX "cost_centers_code_key" ON "cost_centers"("code");
CREATE UNIQUE INDEX "cost_centers_items_spreadsheet_file_id_key" ON "cost_centers"("items_spreadsheet_file_id");
CREATE UNIQUE INDEX "cost_centers_department_id_key" ON "cost_centers"("department_id");
CREATE UNIQUE INDEX "cost_center_balances_cost_center_id_budget_year_key" ON "cost_center_balances"("cost_center_id", "budget_year");
CREATE UNIQUE INDEX "liquidity_policies_name_key" ON "liquidity_policies"("name");
CREATE UNIQUE INDEX "vehicles_plate_key" ON "vehicles"("plate");
CREATE UNIQUE INDEX "vehicles_chassis_number_key" ON "vehicles"("chassis_number");
CREATE UNIQUE INDEX "vehicles_renavam_key" ON "vehicles"("renavam");

-- ============================================================
-- 4. ÍNDICES DE PERFORMANCE
-- ============================================================

CREATE INDEX "module_permissions_user_id_idx" ON "module_permissions"("user_id");
CREATE INDEX "module_permissions_module_name_idx" ON "module_permissions"("module_name");

CREATE INDEX "payment_requests_status_idx" ON "payment_requests"("status");
CREATE INDEX "payment_requests_request_type_status_idx" ON "payment_requests"("request_type", "status");
CREATE INDEX "payment_requests_cost_center_id_idx" ON "payment_requests"("cost_center_id");
CREATE INDEX "payment_requests_cost_center_idx" ON "payment_requests"("cost_center");
CREATE INDEX "payment_requests_requester_id_status_idx" ON "payment_requests"("requester_id", "status");
CREATE INDEX "payment_requests_requester_id_status_due_date_idx" ON "payment_requests"("requester_id", "status", "due_date");
CREATE INDEX "payment_requests_due_date_idx" ON "payment_requests"("due_date");
CREATE INDEX "payment_requests_department_id_idx" ON "payment_requests"("department_id");
CREATE INDEX "payment_requests_item_id_idx" ON "payment_requests"("item_id");
CREATE INDEX "payment_requests_expense_unit_id_idx" ON "payment_requests"("expense_unit_id");
CREATE INDEX "payment_requests_gross_amount_idx" ON "payment_requests"("gross_amount");
CREATE INDEX "payment_requests_supplier_name_idx" ON "payment_requests"("supplier_name");
CREATE INDEX "payment_requests_created_at_idx" ON "payment_requests"("created_at");
CREATE INDEX "payment_requests_requester_id_created_at_idx" ON "payment_requests"("requester_id", "created_at");
CREATE INDEX "payment_requests_status_due_date_idx" ON "payment_requests"("status", "due_date");
CREATE INDEX "payment_requests_status_created_at_idx" ON "payment_requests"("status", "created_at");
CREATE INDEX "payment_requests_requester_id_status_created_at_idx" ON "payment_requests"("requester_id", "status", "created_at");

CREATE INDEX "expense_items_cost_center_id_idx" ON "expense_items"("cost_center_id");
CREATE INDEX "expense_items_department_id_idx" ON "expense_items"("department_id");
CREATE INDEX "expense_items_item_idx" ON "expense_items"("item");
CREATE INDEX "expense_items_code_idx" ON "expense_items"("code");
CREATE INDEX "expense_items_is_active_idx" ON "expense_items"("is_active");
CREATE INDEX "expense_items_cost_center_id_is_active_idx" ON "expense_items"("cost_center_id", "is_active");

CREATE INDEX "expense_units_is_active_idx" ON "expense_units"("is_active");

CREATE INDEX "payment_installments_payment_request_id_idx" ON "payment_installments"("payment_request_id");
CREATE INDEX "payment_installments_due_date_idx" ON "payment_installments"("due_date");
CREATE INDEX "payment_installments_paid_at_idx" ON "payment_installments"("paid_at");

CREATE INDEX "payment_request_items_payment_request_id_idx" ON "payment_request_items"("payment_request_id");
CREATE INDEX "payment_request_items_item_id_idx" ON "payment_request_items"("item_id");

CREATE INDEX "payment_budget_checks_request_id_idx" ON "payment_budget_checks"("request_id");

CREATE INDEX "payment_compliance_reviews_request_id_idx" ON "payment_compliance_reviews"("request_id");
CREATE INDEX "payment_compliance_reviews_status_idx" ON "payment_compliance_reviews"("status");

CREATE INDEX "payment_compliance_views_request_id_idx" ON "payment_compliance_views"("request_id");
CREATE INDEX "payment_compliance_views_user_id_idx" ON "payment_compliance_views"("user_id");

CREATE INDEX "payment_schedules_request_id_idx" ON "payment_schedules"("request_id");
CREATE INDEX "payment_schedules_installment_id_idx" ON "payment_schedules"("installment_id");
CREATE INDEX "payment_schedules_status_idx" ON "payment_schedules"("status");
CREATE INDEX "payment_schedules_request_id_status_idx" ON "payment_schedules"("request_id", "status");
CREATE INDEX "payment_schedules_status_scheduled_date_idx" ON "payment_schedules"("status", "scheduled_date");
CREATE INDEX "payment_schedules_scheduled_date_idx" ON "payment_schedules"("scheduled_date");

CREATE INDEX "payment_status_history_request_id_idx" ON "payment_status_history"("request_id");

CREATE INDEX "departments_manager_id_idx" ON "departments"("manager_id");

CREATE INDEX "department_users_department_id_idx" ON "department_users"("department_id");
CREATE INDEX "department_users_user_id_idx" ON "department_users"("user_id");

CREATE INDEX "cost_centers_department_id_idx" ON "cost_centers"("department_id");
CREATE INDEX "cost_centers_code_idx" ON "cost_centers"("code");
CREATE INDEX "cost_centers_budget_year_idx" ON "cost_centers"("budget_year");

CREATE INDEX "cost_center_balances_cost_center_id_idx" ON "cost_center_balances"("cost_center_id");
CREATE INDEX "cost_center_balances_budget_year_idx" ON "cost_center_balances"("budget_year");

CREATE INDEX "budget_transactions_cost_center_id_idx" ON "budget_transactions"("cost_center_id");
CREATE INDEX "budget_transactions_request_id_idx" ON "budget_transactions"("request_id");
CREATE INDEX "budget_transactions_transaction_type_idx" ON "budget_transactions"("transaction_type");
CREATE INDEX "budget_transactions_created_at_idx" ON "budget_transactions"("created_at");

CREATE INDEX "governance_audit_user_id_idx" ON "governance_audit"("user_id");
CREATE INDEX "governance_audit_resource_type_resource_id_idx" ON "governance_audit"("resource_type", "resource_id");
CREATE INDEX "governance_audit_created_at_idx" ON "governance_audit"("created_at");

CREATE INDEX "budget_alerts_cost_center_id_idx" ON "budget_alerts"("cost_center_id");
CREATE INDEX "budget_alerts_department_id_idx" ON "budget_alerts"("department_id");
CREATE INDEX "budget_alerts_alert_type_idx" ON "budget_alerts"("alert_type");
CREATE INDEX "budget_alerts_is_resolved_idx" ON "budget_alerts"("is_resolved");
CREATE INDEX "budget_alerts_created_at_idx" ON "budget_alerts"("created_at");

CREATE INDEX "liquidity_policies_is_active_idx" ON "liquidity_policies"("is_active");

CREATE INDEX "governance_requests_request_type_idx" ON "governance_requests"("request_type");
CREATE INDEX "governance_requests_status_idx" ON "governance_requests"("status");
CREATE INDEX "governance_requests_requested_by_idx" ON "governance_requests"("requested_by");
CREATE INDEX "governance_requests_created_at_idx" ON "governance_requests"("created_at");

CREATE INDEX "vehicles_plate_idx" ON "vehicles"("plate");
CREATE INDEX "vehicles_department_id_idx" ON "vehicles"("department_id");
CREATE INDEX "vehicles_is_active_idx" ON "vehicles"("is_active");

CREATE INDEX "maintenances_vehicle_id_idx" ON "maintenances"("vehicle_id");
CREATE INDEX "maintenances_status_idx" ON "maintenances"("status");
CREATE INDEX "maintenances_maintenance_type_idx" ON "maintenances"("maintenance_type");
CREATE INDEX "maintenances_scheduled_date_idx" ON "maintenances"("scheduled_date");
CREATE INDEX "maintenances_completed_date_idx" ON "maintenances"("completed_date");
CREATE INDEX "maintenances_performed_by_idx" ON "maintenances"("performed_by");

CREATE INDEX "maintenance_items_maintenance_id_idx" ON "maintenance_items"("maintenance_id");
CREATE INDEX "maintenance_items_item_type_idx" ON "maintenance_items"("item_type");

CREATE INDEX "maintenance_warranties_maintenance_id_idx" ON "maintenance_warranties"("maintenance_id");
CREATE INDEX "maintenance_warranties_item_id_idx" ON "maintenance_warranties"("item_id");
CREATE INDEX "maintenance_warranties_is_active_idx" ON "maintenance_warranties"("is_active");
CREATE INDEX "maintenance_warranties_end_date_idx" ON "maintenance_warranties"("end_date");

-- ============================================================
-- 5. CHAVES ESTRANGEIRAS
-- ============================================================

ALTER TABLE "forms" ADD CONSTRAINT "forms_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "forms" ADD CONSTRAINT "forms_sector_id_fkey" FOREIGN KEY ("sector_id") REFERENCES "sectors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "permissions" ADD CONSTRAINT "permissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "permissions" ADD CONSTRAINT "permissions_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "files" ADD CONSTRAINT "files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "files" ADD CONSTRAINT "files_form_submission_id_fkey" FOREIGN KEY ("form_submission_id") REFERENCES "form_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "files" ADD CONSTRAINT "files_payment_request_id_fkey" FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "files" ADD CONSTRAINT "files_payment_schedule_id_fkey" FOREIGN KEY ("payment_schedule_id") REFERENCES "payment_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "files" ADD CONSTRAINT "files_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "approval_workflows" ADD CONSTRAINT "approval_workflows_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "approval_steps" ADD CONSTRAINT "approval_steps_workflow_id_fkey" FOREIGN KEY ("workflow_id") REFERENCES "approval_workflows"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_permissions" ADD CONSTRAINT "form_permissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "form_permissions" ADD CONSTRAINT "form_permissions_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_integrations" ADD CONSTRAINT "form_integrations_form_id_fkey" FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "app_access" ADD CONSTRAINT "app_access_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "module_permissions" ADD CONSTRAINT "module_permissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "expense_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_requests" ADD CONSTRAINT "payment_requests_expense_unit_id_fkey" FOREIGN KEY ("expense_unit_id") REFERENCES "expense_units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "expense_items" ADD CONSTRAINT "expense_items_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "expense_items" ADD CONSTRAINT "expense_items_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payment_installments" ADD CONSTRAINT "payment_installments_payment_request_id_fkey" FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payment_request_items" ADD CONSTRAINT "payment_request_items_payment_request_id_fkey" FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_request_items" ADD CONSTRAINT "payment_request_items_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "expense_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payment_budget_checks" ADD CONSTRAINT "payment_budget_checks_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_budget_checks" ADD CONSTRAINT "payment_budget_checks_checked_by_fkey" FOREIGN KEY ("checked_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payment_compliance_reviews" ADD CONSTRAINT "payment_compliance_reviews_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_compliance_reviews" ADD CONSTRAINT "payment_compliance_reviews_analyst_id_fkey" FOREIGN KEY ("analyst_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payment_compliance_views" ADD CONSTRAINT "payment_compliance_views_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_compliance_views" ADD CONSTRAINT "payment_compliance_views_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payment_schedules" ADD CONSTRAINT "payment_schedules_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_schedules" ADD CONSTRAINT "payment_schedules_installment_id_fkey" FOREIGN KEY ("installment_id") REFERENCES "payment_installments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payment_schedules" ADD CONSTRAINT "payment_schedules_responsible_id_fkey" FOREIGN KEY ("responsible_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payment_status_history" ADD CONSTRAINT "payment_status_history_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_status_history" ADD CONSTRAINT "payment_status_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "departments" ADD CONSTRAINT "departments_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "department_users" ADD CONSTRAINT "department_users_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "department_users" ADD CONSTRAINT "department_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "cost_centers" ADD CONSTRAINT "cost_centers_items_spreadsheet_file_id_fkey" FOREIGN KEY ("items_spreadsheet_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "cost_center_balances" ADD CONSTRAINT "cost_center_balances_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "budget_transactions" ADD CONSTRAINT "budget_transactions_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "budget_transactions" ADD CONSTRAINT "budget_transactions_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "governance_audit" ADD CONSTRAINT "governance_audit_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "budget_alerts" ADD CONSTRAINT "budget_alerts_cost_center_id_fkey" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "budget_alerts" ADD CONSTRAINT "budget_alerts_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "budget_alerts" ADD CONSTRAINT "budget_alerts_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "liquidity_policies" ADD CONSTRAINT "liquidity_policies_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "liquidity_policies" ADD CONSTRAINT "liquidity_policies_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "governance_requests" ADD CONSTRAINT "governance_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "governance_requests" ADD CONSTRAINT "governance_requests_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "maintenances" ADD CONSTRAINT "maintenances_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "maintenances" ADD CONSTRAINT "maintenances_performed_by_fkey" FOREIGN KEY ("performed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "maintenance_items" ADD CONSTRAINT "maintenance_items_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "maintenance_warranties" ADD CONSTRAINT "maintenance_warranties_maintenance_id_fkey" FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "maintenance_warranties" ADD CONSTRAINT "maintenance_warranties_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "maintenance_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ============================================================
-- FIM - Estrutura criada com sucesso
-- ============================================================
