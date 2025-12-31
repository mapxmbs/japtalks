-- Migration: Adicionar restrição única para garantir um centro de custo por departamento
-- Esta migration limpa departamentos com múltiplos centros de custo antes de aplicar a restrição

-- Passo 1: Remover a constraint única se já existir (caso esteja aplicando novamente)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM pg_constraint 
        WHERE conname = 'cost_centers_department_id_key'
    ) THEN
        ALTER TABLE cost_centers DROP CONSTRAINT cost_centers_department_id_key;
        RAISE NOTICE 'Constraint existente removida';
    END IF;
END $$;

-- Passo 2: Identificar e limpar departamentos com múltiplos centros de custo
-- Estratégia: Manter o centro de custo com maior budgetYear (ano mais recente)
-- Se houver empate, manter o mais recente por createdAt
-- Os outros serão deletados (CASCADE cuidará dos relacionamentos)

DO $$
DECLARE
    dept_record RECORD;
    cost_center_to_keep UUID;
    cost_centers_to_delete UUID[];
    dept_id TEXT;
BEGIN
    -- Para cada departamento com múltiplos centros de custo
    FOR dept_record IN 
        SELECT department_id::TEXT as dept_id, COUNT(*) as count
        FROM cost_centers
        GROUP BY department_id
        HAVING COUNT(*) > 1
    LOOP
        dept_id := dept_record.dept_id;
        
        -- Encontrar o centro de custo a manter (maior budgetYear, depois mais recente)
        SELECT id INTO cost_center_to_keep
        FROM cost_centers
        WHERE department_id::TEXT = dept_id
        ORDER BY budget_year DESC, created_at DESC
        LIMIT 1;
        
        -- Verificar se encontrou um centro de custo
        IF cost_center_to_keep IS NULL THEN
            RAISE WARNING 'Nenhum centro de custo encontrado para departamento %', dept_id;
            CONTINUE;
        END IF;
        
        -- Coletar IDs dos centros de custo a deletar
        SELECT ARRAY_AGG(id) INTO cost_centers_to_delete
        FROM cost_centers
        WHERE department_id::TEXT = dept_id
          AND id::TEXT != cost_center_to_keep::TEXT;
        
        -- Log para auditoria
        RAISE NOTICE 'Departamento % tem % centros de custo. Mantendo: %, Deletando: %', 
            dept_id, 
            dept_record.count,
            cost_center_to_keep,
            cost_centers_to_delete;
        
        -- Deletar os centros de custo duplicados
        -- O CASCADE cuidará dos relacionamentos (balances, payment_requests, etc)
        DELETE FROM cost_centers
        WHERE department_id::TEXT = dept_id
          AND id::TEXT != cost_center_to_keep::TEXT;
        
        RAISE NOTICE 'Centros de custo duplicados removidos para departamento %', dept_id;
    END LOOP;
    
    -- Verificar se ainda há duplicados
    IF EXISTS (
        SELECT 1 
        FROM cost_centers 
        GROUP BY department_id 
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Ainda existem departamentos com múltiplos centros de custo após limpeza';
    END IF;
    
    RAISE NOTICE 'Limpeza de duplicados concluída com sucesso';
END $$;

-- Passo 3: Adicionar a constraint única
ALTER TABLE cost_centers 
ADD CONSTRAINT cost_centers_department_id_key UNIQUE (department_id);

-- Verificar se a constraint foi criada com sucesso
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM pg_constraint 
        WHERE conname = 'cost_centers_department_id_key'
    ) THEN
        RAISE NOTICE 'Constraint única criada com sucesso!';
    ELSE
        RAISE EXCEPTION 'Falha ao criar constraint única';
    END IF;
END $$;

-- Verificação final: Confirmar que não há mais duplicados
DO $$
DECLARE
    duplicate_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO duplicate_count
    FROM (
        SELECT department_id, COUNT(*) as cnt
        FROM cost_centers
        GROUP BY department_id
        HAVING COUNT(*) > 1
    ) duplicates;
    
    IF duplicate_count > 0 THEN
        RAISE WARNING 'ATENÇÃO: Ainda existem % departamentos com múltiplos centros de custo', duplicate_count;
    ELSE
        RAISE NOTICE 'Verificação final: Todos os departamentos têm exatamente um centro de custo';
    END IF;
END $$;
