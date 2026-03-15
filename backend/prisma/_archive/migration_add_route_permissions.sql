-- Migration: Adicionar permissões específicas por rota do JAPPAY
-- Data: 2025-01-30
-- Descrição: Adiciona campos booleanos para controlar acesso a cada rota do módulo JAPPAY

ALTER TABLE module_permissions
ADD COLUMN IF NOT EXISTS can_access_dashboard BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS can_access_compliance BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS can_access_scheduling BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS can_access_accounts_payable BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS can_access_accounts_paid BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS can_access_card_expenses BOOLEAN DEFAULT false;

-- Comentários para documentação
COMMENT ON COLUMN module_permissions.can_access_dashboard IS 'Permite acesso à rota /jappay/dashboard';
COMMENT ON COLUMN module_permissions.can_access_compliance IS 'Permite acesso à rota /jappay/compliance';
COMMENT ON COLUMN module_permissions.can_access_scheduling IS 'Permite acesso à rota /jappay/scheduling';
COMMENT ON COLUMN module_permissions.can_access_accounts_payable IS 'Permite acesso à rota /jappay/accounts-payable';
COMMENT ON COLUMN module_permissions.can_access_accounts_paid IS 'Permite acesso à rota /jappay/accounts-paid';
COMMENT ON COLUMN module_permissions.can_access_card_expenses IS 'Permite acesso à rota /jappay/card-expenses';

