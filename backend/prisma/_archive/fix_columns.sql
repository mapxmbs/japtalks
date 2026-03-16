-- Script SQL para corrigir colunas faltantes no banco de dados
-- Execute este script no Supabase SQL Editor

-- 1. Adicionar coluna items_data na tabela cost_centers (se não existir)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'cost_centers' 
        AND column_name = 'items_data'
    ) THEN
        ALTER TABLE cost_centers ADD COLUMN items_data JSONB;
        RAISE NOTICE 'Coluna items_data adicionada à tabela cost_centers';
    ELSE
        RAISE NOTICE 'Coluna items_data já existe na tabela cost_centers';
    END IF;
END $$;

-- 2. Verificar/Adicionar coluna sector_id na tabela payment_requests
-- O schema Prisma mapeia departmentId para sector_id
-- IMPORTANTE: departments.id é TEXT (String), não UUID!
DO $$ 
BEGIN
    -- Verificar se sector_id existe
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payment_requests' 
        AND column_name = 'sector_id'
    ) THEN
        -- Verificar se department_id existe (pode ter sido renomeado)
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'payment_requests' 
            AND column_name = 'department_id'
        ) THEN
            -- Se department_id existe, criar sector_id como alias ou renomear
            -- Por enquanto, vamos criar sector_id como uma cópia
            ALTER TABLE payment_requests ADD COLUMN sector_id TEXT;
            -- Copiar dados de department_id para sector_id se existir
            UPDATE payment_requests SET sector_id = department_id::TEXT WHERE department_id IS NOT NULL;
            RAISE NOTICE 'Coluna sector_id criada e dados copiados de department_id';
        ELSE
            -- Criar sector_id do zero (TEXT porque departments.id é TEXT)
            ALTER TABLE payment_requests ADD COLUMN sector_id TEXT;
            RAISE NOTICE 'Coluna sector_id criada na tabela payment_requests';
        END IF;
    ELSE
        RAISE NOTICE 'Coluna sector_id já existe na tabela payment_requests';
    END IF;
END $$;

-- 3. Verificar se há foreign key constraint
-- IMPORTANTE: departments.id é TEXT, então sector_id também deve ser TEXT
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'payment_requests_sector_id_fkey'
        AND table_name = 'payment_requests'
    ) THEN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'departments') THEN
            -- Verificar se o tipo da coluna sector_id é compatível
            IF EXISTS (
                SELECT 1 FROM information_schema.columns 
                WHERE table_name = 'payment_requests' 
                AND column_name = 'sector_id'
                AND data_type = 'text'
            ) THEN
                ALTER TABLE payment_requests 
                ADD CONSTRAINT payment_requests_sector_id_fkey 
                FOREIGN KEY (sector_id) REFERENCES departments(id) ON DELETE SET NULL;
                RAISE NOTICE 'Foreign key constraint adicionada para sector_id';
            ELSE
                RAISE NOTICE 'Coluna sector_id precisa ser do tipo TEXT para criar foreign key';
            END IF;
        END IF;
    ELSE
        RAISE NOTICE 'Foreign key constraint já existe para sector_id';
    END IF;
END $$;

