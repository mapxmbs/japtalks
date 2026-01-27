-- ==========================================
-- SCHEMA COMPLETO DO JAPHUB
-- Gerado a partir do schema.prisma
-- PostgreSQL Database
-- ==========================================
-- 
-- IMPORTANTE: Este script é IDEMPOTENTE e pode ser executado múltiplas vezes
-- sem causar erros. Ele usa:
-- - CREATE TABLE IF NOT EXISTS
-- - CREATE INDEX IF NOT EXISTS
-- - DO blocks com EXCEPTION para ENUMs e FKs
-- - DROP TRIGGER IF EXISTS antes de criar triggers
--
-- Isso significa que você pode executá-lo com segurança mesmo se
-- algumas tabelas já existirem no banco de dados.
-- ==========================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- ENUMS (com IF NOT EXISTS)
-- ==========================================

-- Tipos de solicitação de pagamento
DO $$ BEGIN
  CREATE TYPE "PaymentRequestType" AS ENUM ('INTERNAL', 'SUPPLIER', 'BILLS');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Status de solicitação de pagamento
DO $$ BEGIN
  CREATE TYPE "PaymentRequestStatus" AS ENUM (
    'SUBMITTED',
    'BUDGET_APPROVED',
    'BUDGET_WARNING',
    'BUDGET_REJECTED',
    'COMPLIANCE_PENDING',
    'COMPLIANCE_APPROVED',
    'COMPLIANCE_REJECTED',
    'AWAITING_SCHEDULING',
    'SCHEDULED',
    'PAID',
    'CLOSED',
    'CANCELED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Status de verificação orçamentária
DO $$ BEGIN
  CREATE TYPE "PaymentBudgetStatus" AS ENUM ('APPROVED', 'WARNING', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Status de compliance
DO $$ BEGIN
  CREATE TYPE "PaymentComplianceStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Status de programação de pagamento
DO $$ BEGIN
  CREATE TYPE "PaymentScheduleStatus" AS ENUM ('PENDING', 'SCHEDULED', 'PAID', 'CANCELED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Métodos de pagamento
DO $$ BEGIN
  CREATE TYPE "PaymentMethod" AS ENUM (
    'PIX',
    'BOLETO',
    'CARD',
    'TED',
    'TRANSFER',
    'TEF',
    'ENCONTRO_DE_CONTAS',
    'ARQUIVO_BANCARIO',
    'DINHEIRO',
    'DINHEIRO_LOGISTICA',
    'DEBITO_AUTOMATICO'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Status de fatura de cartão
DO $$ BEGIN
  CREATE TYPE "CardInvoiceStatus" AS ENUM ('PENDING', 'PAID', 'OVERDUE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Tipos de manutenção
DO $$ BEGIN
  CREATE TYPE "MaintenanceType" AS ENUM ('PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'OTHER');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Status de manutenção
DO $$ BEGIN
  CREATE TYPE "MaintenanceStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Status de solicitação de governança
DO $$ BEGIN
  CREATE TYPE "GovernanceRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ==========================================
-- TABELAS - USUÁRIOS E PERMISSÕES
-- ==========================================

-- Tabela de usuários
CREATE TABLE IF NOT EXISTS "users" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "email" TEXT UNIQUE NOT NULL,
  "password_hash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" TEXT DEFAULT 'user' NOT NULL,
  "department" TEXT,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "google_id" TEXT,
  "picture" TEXT,
  "locale" TEXT,
  "last_login_at" TIMESTAMP,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Tabela de setores
CREATE TABLE IF NOT EXISTS "sectors" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "name" TEXT UNIQUE NOT NULL,
  "description" TEXT,
  "color" TEXT DEFAULT '#3B82F6',
  "icon" TEXT,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Tabela de formulários
CREATE TABLE IF NOT EXISTS "forms" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "form_schema" JSONB NOT NULL,
  "is_published" BOOLEAN DEFAULT false NOT NULL,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "created_by" TEXT NOT NULL,
  "sector_id" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("created_by") REFERENCES "users"("id"),
  FOREIGN KEY ("sector_id") REFERENCES "sectors"("id")
);

-- Tabela de submissões de formulários
CREATE TABLE IF NOT EXISTS "form_submissions" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "form_id" TEXT NOT NULL,
  "submitted_by" TEXT NOT NULL,
  "submission_data" JSONB NOT NULL,
  "status" TEXT DEFAULT 'pending' NOT NULL,
  "is_approved" BOOLEAN DEFAULT false NOT NULL,
  "approved_by" TEXT,
  "approved_at" TIMESTAMP,
  "comments" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE,
  FOREIGN KEY ("submitted_by") REFERENCES "users"("id"),
  FOREIGN KEY ("approved_by") REFERENCES "users"("id")
);

-- Tabela de permissões
CREATE TABLE IF NOT EXISTS "permissions" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id" TEXT NOT NULL,
  "form_id" TEXT NOT NULL,
  "can_view" BOOLEAN DEFAULT false NOT NULL,
  "can_edit" BOOLEAN DEFAULT false NOT NULL,
  "can_approve" BOOLEAN DEFAULT false NOT NULL,
  "can_delete" BOOLEAN DEFAULT false NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE
);

-- Tabela de logs de atividade
CREATE TABLE IF NOT EXISTS "activity_logs" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id" TEXT,
  "action" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "details" JSONB,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
);

-- Tabela de configurações do sistema
CREATE TABLE IF NOT EXISTS "system_settings" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "key" TEXT UNIQUE NOT NULL,
  "value" JSONB NOT NULL,
  "description" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Tabela de arquivos
CREATE TABLE IF NOT EXISTS "files" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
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
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("uploaded_by") REFERENCES "users"("id"),
  FOREIGN KEY ("form_submission_id") REFERENCES "form_submissions"("id") ON DELETE CASCADE
);

-- Tabela de notificações
CREATE TABLE IF NOT EXISTS "notifications" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT DEFAULT 'info' NOT NULL,
  "is_read" BOOLEAN DEFAULT false NOT NULL,
  "data" JSONB,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

-- Tabela de workflows de aprovação
CREATE TABLE IF NOT EXISTS "approval_workflows" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "form_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE
);

-- Tabela de etapas de aprovação
CREATE TABLE IF NOT EXISTS "approval_steps" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "workflow_id" TEXT NOT NULL,
  "step_order" INTEGER NOT NULL,
  "approver_role" TEXT NOT NULL,
  "is_required" BOOLEAN DEFAULT true NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("workflow_id") REFERENCES "approval_workflows"("id") ON DELETE CASCADE
);

-- Tabela de permissões de formulários
CREATE TABLE IF NOT EXISTS "form_permissions" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id" TEXT NOT NULL,
  "form_id" TEXT NOT NULL,
  "can_view" BOOLEAN DEFAULT false NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE,
  UNIQUE ("user_id", "form_id")
);

-- Tabela de integrações de formulários
CREATE TABLE IF NOT EXISTS "form_integrations" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "form_id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "config" JSONB NOT NULL,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("form_id") REFERENCES "forms"("id") ON DELETE CASCADE
);

-- Tabela de acesso aos apps
CREATE TABLE IF NOT EXISTS "app_access" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id" TEXT NOT NULL,
  "app_name" TEXT NOT NULL,
  "has_access" BOOLEAN DEFAULT false NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  UNIQUE ("user_id", "app_name")
);

-- Tabela de permissões de módulos
CREATE TABLE IF NOT EXISTS "module_permissions" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id" TEXT NOT NULL,
  "module_name" TEXT NOT NULL,
  "can_access" BOOLEAN DEFAULT false NOT NULL,
  "can_create_requests" BOOLEAN DEFAULT false NOT NULL,
  "can_view_all_cost_centers" BOOLEAN DEFAULT false NOT NULL,
  "can_view_all_requests" BOOLEAN DEFAULT false NOT NULL,
  "can_approve" BOOLEAN DEFAULT false NOT NULL,
  "can_execute_payments" BOOLEAN DEFAULT false NOT NULL,
  "can_access_dashboard" BOOLEAN DEFAULT false NOT NULL,
  "can_access_compliance" BOOLEAN DEFAULT false NOT NULL,
  "can_access_scheduling" BOOLEAN DEFAULT false NOT NULL,
  "can_access_accounts_payable" BOOLEAN DEFAULT false NOT NULL,
  "can_access_accounts_paid" BOOLEAN DEFAULT false NOT NULL,
  "can_access_card_expenses" BOOLEAN DEFAULT false NOT NULL,
  "department_ids" TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  UNIQUE ("user_id", "module_name")
);

-- ==========================================
-- TABELAS - DEPARTAMENTOS E CENTROS DE CUSTO
-- ==========================================

-- Tabela de departamentos
CREATE TABLE IF NOT EXISTS "departments" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "name" TEXT UNIQUE NOT NULL,
  "description" TEXT,
  "manager_id" TEXT,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "metadata" JSONB,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("manager_id") REFERENCES "users"("id")
);

-- Tabela de usuários por departamento
CREATE TABLE IF NOT EXISTS "department_users" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "department_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  UNIQUE ("department_id", "user_id")
);

-- Tabela de centros de custo
CREATE TABLE IF NOT EXISTS "cost_centers" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "code" TEXT UNIQUE NOT NULL,
  "description" TEXT,
  "department_id" TEXT NOT NULL,
  "budget_year" INTEGER NOT NULL,
  "budget_total" DECIMAL(14,2) NOT NULL,
  "tolerance_percentage" DECIMAL(5,4),
  "priority" INTEGER DEFAULT 1,
  "metadata" JSONB,
  "items_spreadsheet_file_id" TEXT UNIQUE,
  "items_data" JSONB,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE,
  UNIQUE ("department_id")
);

-- Tabela de saldos de centros de custo
CREATE TABLE IF NOT EXISTS "cost_center_balances" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "cost_center_id" TEXT NOT NULL,
  "budget_year" INTEGER NOT NULL,
  "budget_total" DECIMAL(14,2) NOT NULL,
  "budget_committed" DECIMAL(14,2) DEFAULT 0 NOT NULL,
  "budget_spent" DECIMAL(14,2) DEFAULT 0 NOT NULL,
  "budget_available" DECIMAL(14,2) NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE,
  UNIQUE ("cost_center_id", "budget_year")
);

-- Tabela de transações orçamentárias
CREATE TABLE IF NOT EXISTS "budget_transactions" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "cost_center_id" TEXT NOT NULL,
  "request_id" TEXT,
  "transaction_type" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "description" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE
);

-- ==========================================
-- TABELAS - ITENS DE DESPESA E UNIDADES
-- ==========================================

-- Tabela de itens de despesa
CREATE TABLE IF NOT EXISTS "expense_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "item" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "company" TEXT NOT NULL,
  "cost_center_id" TEXT NOT NULL,
  "department_id" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE,
  FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE
);

-- Tabela de unidades de despesa
CREATE TABLE IF NOT EXISTS "expense_units" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "name" TEXT UNIQUE NOT NULL,
  "code" TEXT UNIQUE,
  "description" TEXT,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- ==========================================
-- TABELAS - SOLICITAÇÕES DE PAGAMENTO
-- ==========================================

-- Tabela de solicitações de pagamento
CREATE TABLE IF NOT EXISTS "payment_requests" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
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
  "due_date" TIMESTAMP NOT NULL,
  "description" TEXT,
  "status" "PaymentRequestStatus" DEFAULT 'SUBMITTED' NOT NULL,
  "priority" TEXT DEFAULT 'normal',
  "budget_required" BOOLEAN DEFAULT true NOT NULL,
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
  "is_unaccounted_expense" BOOLEAN DEFAULT false NOT NULL,
  "bank_name" TEXT,
  "agency" TEXT,
  "account" TEXT,
  "pix_key" TEXT,
  "beneficiary_name" TEXT,
  "card_last_digits" TEXT,
  "card_id" TEXT,
  "card_name" TEXT,
  "card_invoice_due_date" TIMESTAMP,
  "card_invoice_status" "CardInvoiceStatus",
  "validate_budget_on_create" BOOLEAN DEFAULT false NOT NULL,
  "invoice_launched" BOOLEAN DEFAULT false NOT NULL,
  "is_batch_request" BOOLEAN DEFAULT false NOT NULL,
  "is_already_paid" BOOLEAN DEFAULT false NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("requester_id") REFERENCES "users"("id"),
  FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE SET NULL,
  FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL,
  FOREIGN KEY ("item_id") REFERENCES "expense_items"("id") ON DELETE SET NULL,
  FOREIGN KEY ("expense_unit_id") REFERENCES "expense_units"("id") ON DELETE SET NULL
);

-- Tabela de itens de solicitação de pagamento
CREATE TABLE IF NOT EXISTS "payment_request_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "payment_request_id" TEXT NOT NULL,
  "item" TEXT NOT NULL,
  "item_id" TEXT,
  "item_code" TEXT,
  "item_category" TEXT,
  "amount" DECIMAL(14,2) NOT NULL,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("item_id") REFERENCES "expense_items"("id") ON DELETE SET NULL
);

-- Tabela de parcelas de pagamento
CREATE TABLE IF NOT EXISTS "payment_installments" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "payment_request_id" TEXT NOT NULL,
  "installment_number" INTEGER NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "due_date" TIMESTAMP NOT NULL,
  "is_down_payment" BOOLEAN DEFAULT false NOT NULL,
  "paid_at" TIMESTAMP,
  "paid_amount" DECIMAL(14,2),
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE,
  UNIQUE ("payment_request_id", "installment_number")
);

-- Tabela de verificações orçamentárias
CREATE TABLE IF NOT EXISTS "payment_budget_checks" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "request_id" TEXT NOT NULL,
  "status" "PaymentBudgetStatus" DEFAULT 'APPROVED' NOT NULL,
  "available_budget" DECIMAL(14,2) NOT NULL,
  "committed_budget" DECIMAL(14,2) NOT NULL,
  "pending_budget" DECIMAL(14,2) NOT NULL,
  "requested_amount" DECIMAL(14,2) NOT NULL,
  "threshold_exceeded" BOOLEAN DEFAULT false NOT NULL,
  "notes" TEXT,
  "checked_by" TEXT,
  "checked_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("checked_by") REFERENCES "users"("id")
);

-- Tabela de revisões de compliance
CREATE TABLE IF NOT EXISTS "payment_compliance_reviews" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "request_id" TEXT NOT NULL,
  "analyst_id" TEXT,
  "status" "PaymentComplianceStatus" DEFAULT 'PENDING' NOT NULL,
  "notes" TEXT,
  "invoice_valid" BOOLEAN DEFAULT false NOT NULL,
  "cnpj_valid" BOOLEAN DEFAULT false NOT NULL,
  "contract_attached" BOOLEAN DEFAULT false NOT NULL,
  "documents_complete" BOOLEAN DEFAULT false NOT NULL,
  "policy_compliant" BOOLEAN DEFAULT false NOT NULL,
  "bank_data_verified" BOOLEAN DEFAULT false NOT NULL,
  "reviewed_at" TIMESTAMP,
  FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("analyst_id") REFERENCES "users"("id")
);

-- Tabela de visualizações de compliance
CREATE TABLE IF NOT EXISTS "payment_compliance_views" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "request_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "viewed_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
  UNIQUE ("request_id", "user_id")
);

-- Tabela de programação de pagamentos
CREATE TABLE IF NOT EXISTS "payment_schedules" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "request_id" TEXT NOT NULL,
  "installment_id" TEXT,
  "payment_method" "PaymentMethod" NOT NULL,
  "bank_name" TEXT,
  "agency" TEXT,
  "account" TEXT,
  "pix_key" TEXT,
  "scheduled_date" TIMESTAMP NOT NULL,
  "executed_date" TIMESTAMP,
  "paid_amount" DECIMAL(14,2),
  "status" "PaymentScheduleStatus" DEFAULT 'PENDING' NOT NULL,
  "responsible_id" TEXT,
  "notes" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("installment_id") REFERENCES "payment_installments"("id") ON DELETE SET NULL,
  FOREIGN KEY ("responsible_id") REFERENCES "users"("id")
);

-- Tabela de histórico de status de pagamento
CREATE TABLE IF NOT EXISTS "payment_status_history" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "request_id" TEXT NOT NULL,
  "from_status" "PaymentRequestStatus",
  "to_status" "PaymentRequestStatus" NOT NULL,
  "changed_by" TEXT,
  "notes" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE,
  FOREIGN KEY ("changed_by") REFERENCES "users"("id")
);

-- ==========================================
-- TABELAS - GOVERNANÇA E AUDITORIA
-- ==========================================

-- Tabela de auditoria de governança
CREATE TABLE IF NOT EXISTS "governance_audit" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "user_id" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "before" JSONB,
  "after" JSONB,
  "justification" TEXT,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
);

-- Tabela de alertas orçamentários
CREATE TABLE IF NOT EXISTS "budget_alerts" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "cost_center_id" TEXT,
  "department_id" TEXT,
  "alert_type" TEXT NOT NULL,
  "severity" TEXT DEFAULT 'warning' NOT NULL,
  "message" TEXT NOT NULL,
  "is_resolved" BOOLEAN DEFAULT false NOT NULL,
  "resolved_by" TEXT,
  "resolved_at" TIMESTAMP,
  "metadata" JSONB,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE CASCADE,
  FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE CASCADE,
  FOREIGN KEY ("resolved_by") REFERENCES "users"("id")
);

-- Tabela de políticas de liquidez
CREATE TABLE IF NOT EXISTS "liquidity_policies" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "name" TEXT UNIQUE NOT NULL,
  "description" TEXT,
  "min_cash_reserve" DECIMAL(14,2),
  "max_payment_delay" INTEGER,
  "priority_rules" JSONB,
  "auto_approval_rules" JSONB,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "created_by" TEXT NOT NULL,
  "updated_by" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("created_by") REFERENCES "users"("id"),
  FOREIGN KEY ("updated_by") REFERENCES "users"("id")
);

-- Tabela de solicitações de governança
CREATE TABLE IF NOT EXISTS "governance_requests" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "request_type" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "requested_by" TEXT NOT NULL,
  "requested_data" JSONB NOT NULL,
  "justification" TEXT,
  "status" "GovernanceRequestStatus" DEFAULT 'PENDING' NOT NULL,
  "approved_by" TEXT,
  "approved_at" TIMESTAMP,
  "rejection_reason" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("requested_by") REFERENCES "users"("id"),
  FOREIGN KEY ("approved_by") REFERENCES "users"("id")
);

-- ==========================================
-- TABELAS - MÓDULO DE VEÍCULOS
-- ==========================================

-- Tabela de veículos
CREATE TABLE IF NOT EXISTS "vehicles" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "plate" TEXT UNIQUE NOT NULL,
  "brand" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "color" TEXT,
  "chassis_number" TEXT UNIQUE,
  "renavam" TEXT UNIQUE,
  "fuel_type" TEXT,
  "current_mileage" DECIMAL(10,2),
  "department_id" TEXT,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "notes" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL
);

-- Tabela de manutenções
CREATE TABLE IF NOT EXISTS "maintenances" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "vehicle_id" TEXT NOT NULL,
  "maintenance_type" "MaintenanceType" NOT NULL,
  "status" "MaintenanceStatus" DEFAULT 'SCHEDULED' NOT NULL,
  "scheduled_date" TIMESTAMP,
  "start_date" TIMESTAMP,
  "completed_date" TIMESTAMP,
  "mileage_at_service" DECIMAL(10,2),
  "service_provider" TEXT,
  "service_provider_cnpj" TEXT,
  "total_cost" DECIMAL(14,2) NOT NULL,
  "labor_cost" DECIMAL(14,2),
  "parts_cost" DECIMAL(14,2),
  "description" TEXT,
  "performed_by" TEXT,
  "notes" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE,
  FOREIGN KEY ("performed_by") REFERENCES "users"("id")
);

-- Tabela de itens de manutenção
CREATE TABLE IF NOT EXISTS "maintenance_items" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "maintenance_id" TEXT NOT NULL,
  "item_type" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "quantity" DECIMAL(10,2) DEFAULT 1 NOT NULL,
  "unit_price" DECIMAL(14,2) NOT NULL,
  "total_price" DECIMAL(14,2) NOT NULL,
  "part_number" TEXT,
  "brand" TEXT,
  "warranty_days" INTEGER,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE
);

-- Tabela de garantias de manutenção
CREATE TABLE IF NOT EXISTS "maintenance_warranties" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  "maintenance_id" TEXT NOT NULL,
  "item_id" TEXT,
  "warranty_type" TEXT NOT NULL,
  "description" TEXT,
  "start_date" TIMESTAMP NOT NULL,
  "end_date" TIMESTAMP NOT NULL,
  "warranty_days" INTEGER NOT NULL,
  "is_active" BOOLEAN DEFAULT true NOT NULL,
  "notes" TEXT,
  "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE,
  FOREIGN KEY ("item_id") REFERENCES "maintenance_items"("id") ON DELETE CASCADE
);

-- ==========================================
-- FOREIGN KEYS ADICIONAIS (com verificação)
-- ==========================================

-- Adicionar FKs que dependem de tabelas criadas posteriormente
DO $$ BEGIN
  ALTER TABLE "files" 
    ADD CONSTRAINT "fk_files_payment_request" 
    FOREIGN KEY ("payment_request_id") REFERENCES "payment_requests"("id") ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "files" 
    ADD CONSTRAINT "fk_files_payment_schedule" 
    FOREIGN KEY ("payment_schedule_id") REFERENCES "payment_schedules"("id") ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "files" 
    ADD CONSTRAINT "fk_files_maintenance" 
    FOREIGN KEY ("maintenance_id") REFERENCES "maintenances"("id") ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "cost_centers" 
    ADD CONSTRAINT "fk_cost_centers_items_spreadsheet" 
    FOREIGN KEY ("items_spreadsheet_file_id") REFERENCES "files"("id") ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "budget_transactions" 
    ADD CONSTRAINT "fk_budget_transactions_request" 
    FOREIGN KEY ("request_id") REFERENCES "payment_requests"("id") ON DELETE SET NULL;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- ==========================================
-- ÍNDICES PARA PERFORMANCE
-- ==========================================

-- Índices de usuários
CREATE INDEX IF NOT EXISTS "idx_users_email" ON "users"("email");
CREATE INDEX IF NOT EXISTS "idx_users_role" ON "users"("role");
CREATE INDEX IF NOT EXISTS "idx_users_department" ON "users"("department");
CREATE INDEX IF NOT EXISTS "idx_users_is_active" ON "users"("is_active");

-- Índices de formulários
CREATE INDEX IF NOT EXISTS "idx_forms_created_by" ON "forms"("created_by");
CREATE INDEX IF NOT EXISTS "idx_forms_sector_id" ON "forms"("sector_id");
CREATE INDEX IF NOT EXISTS "idx_forms_is_published" ON "forms"("is_published");

-- Índices de submissões
CREATE INDEX IF NOT EXISTS "idx_form_submissions_form_id" ON "form_submissions"("form_id");
CREATE INDEX IF NOT EXISTS "idx_form_submissions_submitted_by" ON "form_submissions"("submitted_by");
CREATE INDEX IF NOT EXISTS "idx_form_submissions_status" ON "form_submissions"("status");

-- Índices de notificações
CREATE INDEX IF NOT EXISTS "idx_notifications_user_id" ON "notifications"("user_id");
CREATE INDEX IF NOT EXISTS "idx_notifications_is_read" ON "notifications"("is_read");

-- Índices de permissões de módulos
CREATE INDEX IF NOT EXISTS "idx_module_permissions_user_id" ON "module_permissions"("user_id");
CREATE INDEX IF NOT EXISTS "idx_module_permissions_module_name" ON "module_permissions"("module_name");

-- Índices de departamentos
CREATE INDEX IF NOT EXISTS "idx_departments_manager_id" ON "departments"("manager_id");
CREATE INDEX IF NOT EXISTS "idx_department_users_department_id" ON "department_users"("department_id");
CREATE INDEX IF NOT EXISTS "idx_department_users_user_id" ON "department_users"("user_id");

-- Índices de centros de custo
CREATE INDEX IF NOT EXISTS "idx_cost_centers_department_id" ON "cost_centers"("department_id");
CREATE INDEX IF NOT EXISTS "idx_cost_centers_code" ON "cost_centers"("code");
CREATE INDEX IF NOT EXISTS "idx_cost_centers_budget_year" ON "cost_centers"("budget_year");

-- Índices de itens de despesa
CREATE INDEX IF NOT EXISTS "idx_expense_items_cost_center_id" ON "expense_items"("cost_center_id");
CREATE INDEX IF NOT EXISTS "idx_expense_items_department_id" ON "expense_items"("department_id");
CREATE INDEX IF NOT EXISTS "idx_expense_items_code" ON "expense_items"("code");
CREATE INDEX IF NOT EXISTS "idx_expense_items_item" ON "expense_items"("item");

-- Índices de solicitações de pagamento (OTIMIZADOS)
CREATE INDEX IF NOT EXISTS "idx_payment_requests_status" ON "payment_requests"("status");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_requester_id" ON "payment_requests"("requester_id");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_cost_center_id" ON "payment_requests"("cost_center_id");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_department_id" ON "payment_requests"("department_id");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_due_date" ON "payment_requests"("due_date");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_created_at" ON "payment_requests"("created_at");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_status_due_date" ON "payment_requests"("status", "due_date");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_status_created_at" ON "payment_requests"("status", "created_at");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_requester_status" ON "payment_requests"("requester_id", "status");
CREATE INDEX IF NOT EXISTS "idx_payment_requests_requester_status_due_date" ON "payment_requests"("requester_id", "status", "due_date");

-- Índices de programação de pagamentos
CREATE INDEX IF NOT EXISTS "idx_payment_schedules_request_id" ON "payment_schedules"("request_id");
CREATE INDEX IF NOT EXISTS "idx_payment_schedules_status" ON "payment_schedules"("status");
CREATE INDEX IF NOT EXISTS "idx_payment_schedules_scheduled_date" ON "payment_schedules"("scheduled_date");
CREATE INDEX IF NOT EXISTS "idx_payment_schedules_request_status" ON "payment_schedules"("request_id", "status");
CREATE INDEX IF NOT EXISTS "idx_payment_schedules_status_scheduled_date" ON "payment_schedules"("status", "scheduled_date");

-- Índices de parcelas
CREATE INDEX IF NOT EXISTS "idx_payment_installments_request_id" ON "payment_installments"("payment_request_id");
CREATE INDEX IF NOT EXISTS "idx_payment_installments_due_date" ON "payment_installments"("due_date");

-- Índices de compliance
CREATE INDEX IF NOT EXISTS "idx_payment_compliance_reviews_request_id" ON "payment_compliance_reviews"("request_id");
CREATE INDEX IF NOT EXISTS "idx_payment_compliance_reviews_status" ON "payment_compliance_reviews"("status");

-- Índices de veículos
CREATE INDEX IF NOT EXISTS "idx_vehicles_plate" ON "vehicles"("plate");
CREATE INDEX IF NOT EXISTS "idx_vehicles_department_id" ON "vehicles"("department_id");
CREATE INDEX IF NOT EXISTS "idx_vehicles_is_active" ON "vehicles"("is_active");

-- Índices de manutenções
CREATE INDEX IF NOT EXISTS "idx_maintenances_vehicle_id" ON "maintenances"("vehicle_id");
CREATE INDEX IF NOT EXISTS "idx_maintenances_status" ON "maintenances"("status");
CREATE INDEX IF NOT EXISTS "idx_maintenances_scheduled_date" ON "maintenances"("scheduled_date");

-- Índices de auditoria
CREATE INDEX IF NOT EXISTS "idx_activity_logs_user_id" ON "activity_logs"("user_id");
CREATE INDEX IF NOT EXISTS "idx_activity_logs_resource_type" ON "activity_logs"("resource_type");
CREATE INDEX IF NOT EXISTS "idx_activity_logs_created_at" ON "activity_logs"("created_at");

CREATE INDEX IF NOT EXISTS "idx_governance_audit_user_id" ON "governance_audit"("user_id");
CREATE INDEX IF NOT EXISTS "idx_governance_audit_resource" ON "governance_audit"("resource_type", "resource_id");
CREATE INDEX IF NOT EXISTS "idx_governance_audit_created_at" ON "governance_audit"("created_at");

-- ==========================================
-- TRIGGERS PARA UPDATED_AT
-- ==========================================

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Aplicar trigger em todas as tabelas com updated_at (com verificação)
DROP TRIGGER IF EXISTS update_users_updated_at ON "users";
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON "users" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_sectors_updated_at ON "sectors";
CREATE TRIGGER update_sectors_updated_at BEFORE UPDATE ON "sectors" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_forms_updated_at ON "forms";
CREATE TRIGGER update_forms_updated_at BEFORE UPDATE ON "forms" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_form_submissions_updated_at ON "form_submissions";
CREATE TRIGGER update_form_submissions_updated_at BEFORE UPDATE ON "form_submissions" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_system_settings_updated_at ON "system_settings";
CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON "system_settings" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_form_integrations_updated_at ON "form_integrations";
CREATE TRIGGER update_form_integrations_updated_at BEFORE UPDATE ON "form_integrations" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_app_access_updated_at ON "app_access";
CREATE TRIGGER update_app_access_updated_at BEFORE UPDATE ON "app_access" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_module_permissions_updated_at ON "module_permissions";
CREATE TRIGGER update_module_permissions_updated_at BEFORE UPDATE ON "module_permissions" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_departments_updated_at ON "departments";
CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON "departments" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_department_users_updated_at ON "department_users";
CREATE TRIGGER update_department_users_updated_at BEFORE UPDATE ON "department_users" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_cost_centers_updated_at ON "cost_centers";
CREATE TRIGGER update_cost_centers_updated_at BEFORE UPDATE ON "cost_centers" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_cost_center_balances_updated_at ON "cost_center_balances";
CREATE TRIGGER update_cost_center_balances_updated_at BEFORE UPDATE ON "cost_center_balances" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_expense_items_updated_at ON "expense_items";
CREATE TRIGGER update_expense_items_updated_at BEFORE UPDATE ON "expense_items" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_expense_units_updated_at ON "expense_units";
CREATE TRIGGER update_expense_units_updated_at BEFORE UPDATE ON "expense_units" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payment_requests_updated_at ON "payment_requests";
CREATE TRIGGER update_payment_requests_updated_at BEFORE UPDATE ON "payment_requests" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payment_request_items_updated_at ON "payment_request_items";
CREATE TRIGGER update_payment_request_items_updated_at BEFORE UPDATE ON "payment_request_items" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payment_installments_updated_at ON "payment_installments";
CREATE TRIGGER update_payment_installments_updated_at BEFORE UPDATE ON "payment_installments" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payment_schedules_updated_at ON "payment_schedules";
CREATE TRIGGER update_payment_schedules_updated_at BEFORE UPDATE ON "payment_schedules" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_liquidity_policies_updated_at ON "liquidity_policies";
CREATE TRIGGER update_liquidity_policies_updated_at BEFORE UPDATE ON "liquidity_policies" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_governance_requests_updated_at ON "governance_requests";
CREATE TRIGGER update_governance_requests_updated_at BEFORE UPDATE ON "governance_requests" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_vehicles_updated_at ON "vehicles";
CREATE TRIGGER update_vehicles_updated_at BEFORE UPDATE ON "vehicles" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_maintenances_updated_at ON "maintenances";
CREATE TRIGGER update_maintenances_updated_at BEFORE UPDATE ON "maintenances" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_maintenance_items_updated_at ON "maintenance_items";
CREATE TRIGGER update_maintenance_items_updated_at BEFORE UPDATE ON "maintenance_items" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_maintenance_warranties_updated_at ON "maintenance_warranties";
CREATE TRIGGER update_maintenance_warranties_updated_at BEFORE UPDATE ON "maintenance_warranties" FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==========================================
-- COMENTÁRIOS NAS TABELAS
-- ==========================================

COMMENT ON TABLE "users" IS 'Tabela de usuários do sistema';
COMMENT ON TABLE "sectors" IS 'Setores organizacionais';
COMMENT ON TABLE "forms" IS 'Formulários dinâmicos';
COMMENT ON TABLE "form_submissions" IS 'Submissões de formulários';
COMMENT ON TABLE "departments" IS 'Departamentos da organização';
COMMENT ON TABLE "cost_centers" IS 'Centros de custo por departamento';
COMMENT ON TABLE "payment_requests" IS 'Solicitações de pagamento';
COMMENT ON TABLE "payment_schedules" IS 'Programação de pagamentos';
COMMENT ON TABLE "vehicles" IS 'Cadastro de veículos';
COMMENT ON TABLE "maintenances" IS 'Registro de manutenções de veículos';

-- ==========================================
-- FIM DO SCHEMA
-- ==========================================
