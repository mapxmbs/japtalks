-- =============================================================================
-- CORREÇÃO DE VALORES - Solicitação Lorena Andrade (11/02/2026)
-- =============================================================================
-- 1) DCI - MSM MANAUS (id: c1c12a52-9502-49d0-adda-1b4263fea269): R$ 239.342,19 → R$ 236.442,56
-- 2) ALUGUEL DJALMA  (id: 56a76e7e-db63-473b-b2bd-78a4446a8cd7): R$ 15.000,00  → R$ 15.800,00
-- =============================================================================
-- ⚠️  Execute no SQL Editor do Supabase (produção).
--     Recomendação: rode os SELECTs primeiro para conferir os registros.
-- =============================================================================

-- =============================================
-- 1) DCI - MSM MANAUS  (239.342,19 → 236.442,56)
-- =============================================

-- 1a) Verificar o registro
SELECT id, supplier_name, gross_amount, due_date, status
FROM payment_requests
WHERE id = 'c1c12a52-9502-49d0-adda-1b4263fea269';

-- 1b) Atualizar gross_amount na payment_requests
UPDATE payment_requests
SET gross_amount = 236442.56,
    updated_at = NOW()
WHERE id = 'c1c12a52-9502-49d0-adda-1b4263fea269';

-- 1c) Atualizar amount na parcela (payment_installments)
UPDATE payment_installments
SET amount = 236442.56,
    updated_at = NOW()
WHERE payment_request_id = 'c1c12a52-9502-49d0-adda-1b4263fea269'
  AND amount = 239342.19;

-- 1d) Atualizar itens da solicitação (payment_request_items)
UPDATE payment_request_items
SET amount = 236442.56,
    updated_at = NOW()
WHERE payment_request_id = 'c1c12a52-9502-49d0-adda-1b4263fea269'
  AND amount = 239342.19;

-- =============================================
-- 2) ALUGUEL DJALMA  (15.000,00 → 15.800,00)
-- =============================================

-- 2a) Verificar o registro
SELECT id, supplier_name, gross_amount, due_date, status
FROM payment_requests
WHERE id = '56a76e7e-db63-473b-b2bd-78a4446a8cd7';

-- 2b) Atualizar gross_amount na payment_requests
UPDATE payment_requests
SET gross_amount = 15800.00,
    updated_at = NOW()
WHERE id = '56a76e7e-db63-473b-b2bd-78a4446a8cd7';

-- 2c) Atualizar amount e paid_amount na parcela (já está PAGO)
UPDATE payment_installments
SET amount = 15800.00,
    paid_amount = 15800.00,
    updated_at = NOW()
WHERE payment_request_id = '56a76e7e-db63-473b-b2bd-78a4446a8cd7'
  AND amount = 15000.00;

-- 2d) Atualizar paid_amount no schedule (pagamento já registrado)
UPDATE payment_schedules
SET paid_amount = 15800.00,
    updated_at = NOW()
WHERE request_id = '56a76e7e-db63-473b-b2bd-78a4446a8cd7'
  AND paid_amount = 15000.00;

-- 2e) Atualizar itens da solicitação (payment_request_items)
UPDATE payment_request_items
SET amount = 15800.00,
    updated_at = NOW()
WHERE payment_request_id = '56a76e7e-db63-473b-b2bd-78a4446a8cd7'
  AND amount = 15000.00;

-- =============================================
-- VERIFICAÇÃO FINAL
-- =============================================
SELECT id, supplier_name, gross_amount, status, due_date
FROM payment_requests
WHERE id IN (
  'c1c12a52-9502-49d0-adda-1b4263fea269',
  '56a76e7e-db63-473b-b2bd-78a4446a8cd7'
);
