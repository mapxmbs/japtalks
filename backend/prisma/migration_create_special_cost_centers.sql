-- Script para criar os centros de custo especiais: Compras Mercadoria Geral e Importação
-- 
-- IMPORTANTE: Este script é apenas um exemplo. 
-- Os centros de custo devem ser criados através da interface administrativa
-- para garantir que todos os relacionamentos sejam criados corretamente.
--
-- Para usar este script:
-- 1. Ajuste os valores de departmentId, budgetYear e budgetTotal conforme necessário
-- 2. Execute o script no banco de dados
-- 3. Ou use a interface administrativa para criar os centros de custo e configurar o metadata

-- Exemplo: Centro de Custo "Compras Mercadoria Geral"
-- NOTA: Substitua 'DEPARTMENT_ID_AQUI' pelo ID real do departamento
/*
INSERT INTO cost_centers (
  id,
  code,
  description,
  department_id,
  budget_year,
  budget_total,
  tolerance_percentage,
  priority,
  metadata,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'COMPRAS_MG',
  'Compras Mercadoria Geral',
  'DEPARTMENT_ID_AQUI', -- Substitua pelo ID real do departamento
  2024, -- Ajuste o ano conforme necessário
  0.00, -- Ajuste o orçamento conforme necessário
  NULL,
  1,
  '{"skipCompliance": true, "hideExpenseUnit": true, "itemsAreSuppliers": false, "requiresCompanyOnly": true}'::jsonb,
  NOW(),
  NOW()
);

-- Criar saldo inicial para o centro de custo
INSERT INTO cost_center_balances (
  id,
  cost_center_id,
  budget_year,
  budget_total,
  budget_committed,
  budget_spent,
  budget_available,
  updated_at
) 
SELECT 
  gen_random_uuid(),
  cc.id,
  cc.budget_year,
  cc.budget_total,
  0,
  0,
  cc.budget_total,
  NOW()
FROM cost_centers cc
WHERE cc.code = 'COMPRAS_MG'
  AND NOT EXISTS (
    SELECT 1 FROM cost_center_balances ccb 
    WHERE ccb.cost_center_id = cc.id 
      AND ccb.budget_year = cc.budget_year
  );
*/

-- Exemplo: Centro de Custo "Importação"
-- NOTA: Substitua 'DEPARTMENT_ID_AQUI' pelo ID real do departamento
/*
INSERT INTO cost_centers (
  id,
  code,
  description,
  department_id,
  budget_year,
  budget_total,
  tolerance_percentage,
  priority,
  metadata,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  'IMPORTACAO',
  'Importação',
  'DEPARTMENT_ID_AQUI', -- Substitua pelo ID real do departamento
  2024, -- Ajuste o ano conforme necessário
  0.00, -- Ajuste o orçamento conforme necessário
  NULL,
  1,
  '{"skipCompliance": true, "hideExpenseUnit": true, "itemsAreSuppliers": true, "requiresCompanyOnly": true}'::jsonb,
  NOW(),
  NOW()
);

-- Criar saldo inicial para o centro de custo
INSERT INTO cost_center_balances (
  id,
  cost_center_id,
  budget_year,
  budget_total,
  budget_committed,
  budget_spent,
  budget_available,
  updated_at
) 
SELECT 
  gen_random_uuid(),
  cc.id,
  cc.budget_year,
  cc.budget_total,
  0,
  0,
  cc.budget_total,
  NOW()
FROM cost_centers cc
WHERE cc.code = 'IMPORTACAO'
  AND NOT EXISTS (
    SELECT 1 FROM cost_center_balances ccb 
    WHERE ccb.cost_center_id = cc.id 
      AND ccb.budget_year = cc.budget_year
  );
*/

-- INSTRUÇÕES PARA CRIAR OS CENTROS DE CUSTO:
--
-- RECOMENDADO: Use a interface administrativa
-- 1. Acesse o sistema administrativo
-- 2. Vá em "Centros de Custo"
-- 3. Clique em "Novo Centro de Custo"
-- 4. Preencha os dados:
--    - Código: COMPRAS_MG (para Compras Mercadoria Geral) ou IMPORTACAO (para Importação)
--    - Descrição: "Compras Mercadoria Geral" ou "Importação"
--    - Departamento: Selecione o departamento apropriado
--    - Ano: Ano atual
--    - Orçamento Total: Valor do orçamento
-- 5. Na seção "Configurações Especiais", marque:
--    Para Compras Mercadoria Geral:
--      ☑ Pular etapa de Compliance
--      ☑ Ocultar campo "Unidade da despesa"
--      ☐ Itens são fornecedores
--      ☑ Requer apenas seleção de Empresa
--    Para Importação:
--      ☑ Pular etapa de Compliance
--      ☑ Ocultar campo "Unidade da despesa"
--      ☑ Itens são fornecedores
--      ☑ Requer apenas seleção de Empresa
-- 6. Salve o centro de custo


