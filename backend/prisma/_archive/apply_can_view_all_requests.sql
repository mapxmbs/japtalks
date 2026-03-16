-- Script SQL para adicionar a coluna can_view_all_requests
-- Execute este script diretamente no banco de dados se a migration não foi aplicada

-- Verificar se a coluna já existe antes de adicionar
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'module_permissions' 
        AND column_name = 'can_view_all_requests'
    ) THEN
        ALTER TABLE "module_permissions" 
        ADD COLUMN "can_view_all_requests" BOOLEAN NOT NULL DEFAULT false;
        
        RAISE NOTICE 'Coluna can_view_all_requests adicionada com sucesso';
    ELSE
        RAISE NOTICE 'Coluna can_view_all_requests já existe';
    END IF;
END $$;




