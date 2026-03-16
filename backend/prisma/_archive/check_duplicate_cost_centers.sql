-- Script para verificar departamentos com múltiplos centros de custo
-- Execute este script ANTES da migration para ver o que será mantido e deletado

-- 1. Listar departamentos com múltiplos centros de custo
SELECT 
    d.id as department_id,
    d.name as department_name,
    COUNT(cc.id) as cost_center_count
FROM departments d
INNER JOIN cost_centers cc ON cc.department_id = d.id
GROUP BY d.id, d.name
HAVING COUNT(cc.id) > 1
ORDER BY cost_center_count DESC;

-- 2. Para cada departamento, mostrar qual será mantido e quais serão deletados
WITH ranked_cost_centers AS (
    SELECT 
        cc.id,
        cc.code,
        cc.department_id,
        d.name as department_name,
        cc.budget_year,
        cc.budget_total,
        cc.created_at,
        ROW_NUMBER() OVER (
            PARTITION BY cc.department_id 
            ORDER BY cc.budget_year DESC, cc.created_at DESC
        ) as rank
    FROM cost_centers cc
    INNER JOIN departments d ON d.id = cc.department_id
    WHERE cc.department_id IN (
        SELECT department_id
        FROM cost_centers
        GROUP BY department_id
        HAVING COUNT(*) > 1
    )
)
SELECT 
    department_id,
    department_name,
    CASE 
        WHEN rank = 1 THEN '✅ MANTER'
        ELSE '❌ DELETAR'
    END as acao,
    id as cost_center_id,
    code as cost_center_code,
    budget_year,
    budget_total,
    created_at
FROM ranked_cost_centers
ORDER BY department_id, rank;

-- 3. Resumo: Quantos centros de custo serão deletados?
SELECT 
    COUNT(*) as total_centers_to_delete,
    COUNT(DISTINCT department_id) as departments_affected
FROM cost_centers cc1
WHERE EXISTS (
    SELECT 1
    FROM cost_centers cc2
    WHERE cc2.department_id = cc1.department_id
    GROUP BY cc2.department_id
    HAVING COUNT(*) > 1
)
AND NOT EXISTS (
    SELECT 1
    FROM cost_centers cc3
    WHERE cc3.department_id = cc1.department_id
    AND (
        cc3.budget_year > cc1.budget_year
        OR (cc3.budget_year = cc1.budget_year AND cc3.created_at > cc1.created_at)
    )
);

