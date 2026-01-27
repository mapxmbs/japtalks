-- Migration: Adicionar campo paid_amount na tabela payment_schedules
-- Data: 2026-01-22
-- Descrição: Adiciona campo paid_amount para armazenar o valor pago diretamente no schedule
--             seguindo a prática recomendada de Single Source of Truth

-- Adicionar coluna paid_amount na tabela payment_schedules
ALTER TABLE payment_schedules 
ADD COLUMN paid_amount DECIMAL(14, 2) NULL;

-- Comentário na coluna para documentação
COMMENT ON COLUMN payment_schedules.paid_amount IS 'Valor efetivamente pago nesta execução do pagamento. Armazenado diretamente no schedule seguindo a prática de Single Source of Truth.';

-- Para schedules já executados (PAID), popular o paid_amount com o valor do installment vinculado (se houver)
-- ou com o valor do request (para pagamentos únicos)
UPDATE payment_schedules ps
SET paid_amount = (
  CASE 
    -- Se tem installment vinculado, usar o paidAmount do installment
    WHEN ps.installment_id IS NOT NULL THEN (
      SELECT pi.paid_amount 
      FROM payment_installments pi 
      WHERE pi.id = ps.installment_id 
      AND pi.paid_at IS NOT NULL
    )
    -- Se não tem installment, usar o valor do request (pagamento único)
    WHEN ps.installment_id IS NULL THEN (
      SELECT pr.gross_amount 
      FROM payment_requests pr 
      WHERE pr.id = ps.request_id
    )
    ELSE NULL
  END
)
WHERE ps.status = 'PAID' 
AND ps.executed_date IS NOT NULL
AND paid_amount IS NULL;
