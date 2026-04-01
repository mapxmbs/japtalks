-- Permissão JAPReceive independente de Centros de Custo (can_access = Centros de Custo)
-- can_access_jap_receive = acesso ao módulo JAPReceive (Cobrança)
ALTER TABLE module_permissions
ADD COLUMN IF NOT EXISTS can_access_jap_receive BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN module_permissions.can_access_jap_receive IS 'Acesso ao módulo JAPReceive (Cobrança); independente de can_access (Centros de Custo)';
