-- Adiciona a coluna can_access_jap_receive_admin na tabela module_permissions
-- (permite definir no Sistema Admin quem vê a tela de administração do JAPReceive vs apenas cobrador)
ALTER TABLE module_permissions
ADD COLUMN IF NOT EXISTS can_access_jap_receive_admin BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN module_permissions.can_access_jap_receive_admin IS 'Acesso à tela de administração do JAPReceive; sem isso o usuário é apenas cobrador';
