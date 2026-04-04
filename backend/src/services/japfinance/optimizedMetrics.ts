/**
 * Versão Otimizada de getDashboardMetrics
 * 
 * Reduz de 23 queries para ~5 queries usando:
 * - Raw SQL com CTEs para consolidar aggregates
 * - Cache em memória com TTL de 60 segundos
 * - Queries paralelas apenas quando necessário
 * 
 * Performance esperada: < 500ms (vs 4-6s da versão anterior)
 */

import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { metricsCache, withCache, generateCacheKey } from '../../utils/cache';
import { adjustToStartOfDay, adjustToEndOfDay } from '../../utils/dateUtils';
import { DashboardFiltersInput } from '../../validation/japFinanceSchemas';

interface MetricsResult {
  totalRequests: number;
  totalsByType: Array<{ requestType: string; count: number }>;
  totalsByStatus: Array<{ status: string; count: number }>;
  overdueCount: number;
  dueSoonCount: number;
  amounts: {
    gross: number;
    net: number;
    paid: number; // Mantido para compatibilidade (paidFromStatus + paidFromInstallments)
    paidFromStatus: number; // Solicitações completamente concluídas (PAID/CLOSED)
    paidFromInstallments: number; // Parcelas pagas de solicitações parciais
    pending: number;
    inApproval: number;
    submitted: number;
    rejected: number;
  };
  averageAmount: number;
  averageProcessingTime: number;
  conversionRate: number;
  distinctSupplierCount: number;
  topSuppliers: Array<{
    supplierName: string;
    count: number;
    totalAmount: number;
  }>;
  budgetMetrics?: any;
  cashFlowProjection: {
    next7Days: number;
    next30Days: number;
    overdue: number;
    dueSoon: number;
  };
  paymentMethodDistribution: Array<{
    method: string;
    count: number;
    totalAmount: number;
    averageAmount: number;
    percentage: number;
  }>;
}

/**
 * Constrói cláusula WHERE dinâmica para raw SQL
 * 
 * SEGURANÇA: Todos os valores são validados pelo DashboardFiltersSchema (Zod)
 * antes de chegarem aqui. UUIDs, enums, números e datas são tipados e validados.
 * costCenter tem limite de 50 caracteres no schema.
 */
function buildWhereClause(
  filters: DashboardFiltersInput, 
  userId?: string, 
  canViewAllRequests?: boolean,
  canViewAllCostCenters?: boolean,
  departmentIds?: string[]
): string {
  const conditions: string[] = ["pr.status != 'DRAFT'"];

  // Lógica de filtragem por permissões:
  // 1. Se canViewAllRequests = false → ver apenas próprias (requesterId)
  // 2. Se canViewAllRequests = true E canViewAllCostCenters = false → ver dos departamentos OU próprias
  // 3. Se canViewAllRequests = true E canViewAllCostCenters = true → ver todas (sem filtro)
  //
  // IMPORTANTE: O usuário SEMPRE deve poder ver suas próprias solicitações, independente do departamento.
  // Se houver um filtro de departmentId aplicado, ele deve ser combinado com requesterId usando OR
  // para garantir que as solicitações próprias apareçam.
  
  if (userId && !canViewAllRequests) {
    // Caso 1: Ver apenas próprias solicitações
    // CORREÇÃO: Se houver filtro de departmentId, ignorá-lo pois o usuário só pode ver suas próprias
    // solicitações independente do departamento
    conditions.push(`pr.requester_id = '${userId}'`);
    // Nota: O filtro de departmentId abaixo será ignorado neste caso (ver comentário abaixo)
  } else if (userId && canViewAllRequests && !canViewAllCostCenters && departmentIds && departmentIds.length > 0) {
    // Caso 2: Ver solicitações dos departamentos do usuário OU solicitações que ele criou
    // CORREÇÃO: Se houver filtro de departmentId, combiná-lo com a lógica de permissões
    if (filters.departmentId) {
      // Usuário quer filtrar por um departamento específico
      // Mostrar: (solicitações do dept filtrado que estão nos permitidos) OU (próprias)
      const departmentIdsList = departmentIds.map(id => `'${id}'`).join(', ');
      conditions.push(`((pr.department_id = '${filters.departmentId}' AND pr.department_id IN (${departmentIdsList})) OR pr.requester_id = '${userId}')`);
    } else {
      const departmentIdsList = departmentIds.map(id => `'${id}'`).join(', ');
      conditions.push(`(pr.department_id IN (${departmentIdsList}) OR pr.requester_id = '${userId}')`);
    }
  } else if (filters.departmentId && userId && canViewAllRequests && !canViewAllCostCenters) {
    // Caso especial: tem filtro de departamento mas não tem departmentIds
    // Mostrar apenas próprias (o filtro de departamento é ignorado)
    conditions.push(`pr.requester_id = '${userId}'`);
  }
  // Caso 3: canViewAllRequests = true E canViewAllCostCenters = true → sem filtro (ver todas)

  // Filtro por status
  if (filters.status) {
    const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
    const statusList = statuses.map(s => `'${s}'`).join(', ');
    conditions.push(`pr.status IN (${statusList})`);
  }

  // Filtro por requestType
  if (filters.requestType) {
    const types = Array.isArray(filters.requestType) ? filters.requestType : [filters.requestType];
    const typeList = types.map(t => `'${t}'`).join(', ');
    conditions.push(`pr.request_type IN (${typeList})`);
  }

  // Filtro por costCenter
  if (filters.costCenter) {
    conditions.push(`pr.cost_center ILIKE '%${filters.costCenter}%'`);
  }

  // Filtro por departmentId - CORREÇÃO: Só aplicar se o usuário pode ver todas as solicitações
  // OU se canViewAllCostCenters é true. Caso contrário, o filtro já foi tratado acima.
  if (filters.departmentId && (canViewAllCostCenters || (!userId))) {
    conditions.push(`pr.department_id = '${filters.departmentId}'`);
  }

  // Filtro por requesterId (para filtros específicos de usuário)
  if (filters.requesterId) {
    conditions.push(`pr.requester_id = '${filters.requesterId}'`);
  }

  // Filtro por datas de criação
  // Usar utilitário de data que evita problemas de timezone (mesma lógica do frontend)
  if (filters.startDate) {
    const startDateLocal = adjustToStartOfDay(filters.startDate);
    if (startDateLocal) {
      const startDateISO = startDateLocal.toISOString();
      conditions.push(`pr.created_at >= '${startDateISO}'`);
      logger.debug('🔍 Filtro startDate aplicado', { 
        original: filters.startDate, 
        parsed: startDateISO 
      });
    }
  }
  if (filters.endDate) {
    const endDateLocal = adjustToEndOfDay(filters.endDate);
    if (endDateLocal) {
      const endDateISO = endDateLocal.toISOString();
      conditions.push(`pr.created_at <= '${endDateISO}'`);
      logger.debug('🔍 Filtro endDate aplicado', { 
        original: filters.endDate, 
        parsed: endDateISO 
      });
    }
  }

  // Filtro por valor
  if (filters.amountMin !== undefined) {
    conditions.push(`pr.gross_amount >= ${filters.amountMin}`);
  }
  if (filters.amountMax !== undefined) {
    conditions.push(`pr.gross_amount <= ${filters.amountMax}`);
  }

  return conditions.join(' AND ');
}

/**
 * Query otimizada consolidada usando CTE (Common Table Expressions)
 */
async function getConsolidatedMetrics(whereClause: string): Promise<any> {
  const now = new Date().toISOString();

  const result = await prisma.$queryRaw<any[]>`
    WITH base_requests AS (
      SELECT 
        pr.id,
        pr.status,
        pr.request_type,
        pr.gross_amount,
        pr.due_date,
        pr.created_at,
        pr.supplier_name
      FROM payment_requests pr
      WHERE ${Prisma.raw(whereClause)}
    ),
    paid_installments AS (
      SELECT 
        COALESCE(SUM(pi.amount), 0) as total_paid_installments
      FROM payment_installments pi
      INNER JOIN payment_requests pr ON pi.payment_request_id = pr.id
      WHERE pi.paid_at IS NOT NULL
        -- Excluir parcelas de solicitações que já estão totalmente pagas (PAID/CLOSED)
        -- pois o valor total já está sendo contado em paid_amount_from_status
        AND pr.status NOT IN ('PAID', 'CLOSED')
        AND ${Prisma.raw(whereClause)}
    ),
    paid_installments_for_pending AS (
      SELECT 
        COALESCE(SUM(pi.amount), 0) as total_paid_for_pending
      FROM payment_installments pi
      INNER JOIN payment_requests pr ON pi.payment_request_id = pr.id
      WHERE pi.paid_at IS NOT NULL
        AND pr.status IN ('AWAITING_SCHEDULING', 'SCHEDULED')
        AND ${Prisma.raw(whereClause)}
    ),
    aggregated AS (
      SELECT
        COUNT(*) as total_requests,
        -- Contagens por status
        COUNT(*) FILTER (WHERE status IN ('PAID', 'CLOSED')) as paid_count,
        COUNT(*) FILTER (WHERE status IN ('AWAITING_SCHEDULING', 'SCHEDULED')) as pending_count,
        COUNT(*) FILTER (WHERE status IN ('COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING')) as in_approval_count,
        COUNT(*) FILTER (WHERE status = 'SUBMITTED') as submitted_count,
        COUNT(*) FILTER (WHERE status IN ('BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED')) as rejected_count,
        COUNT(*) FILTER (WHERE status = 'BUDGET_WARNING') as budget_warning_count,
        -- Contagens por vencimento
        COUNT(*) FILTER (
          WHERE status IN ('SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED') 
          AND due_date < ${now}::timestamp
        ) as overdue_count,
        COUNT(*) FILTER (
          WHERE status IN ('SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED')
          AND due_date >= ${now}::timestamp 
          AND due_date <= (${now}::timestamp + INTERVAL '3 days')
        ) as due_soon_count,
        -- Valores agregados
        COALESCE(SUM(gross_amount), 0) as total_amount,
        -- Valor pago: soma de solicitações PAID/CLOSED + parcelas pagas de solicitações parciais
        COALESCE(SUM(gross_amount) FILTER (WHERE status IN ('PAID', 'CLOSED')), 0) as paid_amount_from_status,
        -- Valor pendente: soma do gross_amount menos o valor já pago das parcelas (será ajustado depois)
        COALESCE(SUM(gross_amount) FILTER (WHERE status IN ('AWAITING_SCHEDULING', 'SCHEDULED')), 0) as pending_amount_raw,
        COALESCE(SUM(gross_amount) FILTER (WHERE status IN ('COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING')), 0) as in_approval_amount,
        COALESCE(SUM(gross_amount) FILTER (WHERE status = 'SUBMITTED'), 0) as submitted_amount,
        COALESCE(SUM(gross_amount) FILTER (WHERE status IN ('BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED')), 0) as rejected_amount,
        -- Valores por vencimento
        COALESCE(SUM(gross_amount) FILTER (
          WHERE status IN ('SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED')
          AND due_date < ${now}::timestamp
        ), 0) as overdue_amount,
        COALESCE(SUM(gross_amount) FILTER (
          WHERE status IN ('SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED')
          AND due_date >= ${now}::timestamp 
          AND due_date <= (${now}::timestamp + INTERVAL '7 days')
        ), 0) as due_soon_amount,
        -- Média e fornecedores distintos
        COALESCE(AVG(gross_amount), 0) as avg_amount,
        COUNT(DISTINCT supplier_name) FILTER (WHERE supplier_name IS NOT NULL) as distinct_supplier_count
      FROM base_requests
    ),
    by_status AS (
      SELECT 
        json_agg(
          json_build_object(
            'status', status, 
            'count', count
          )
          ORDER BY status
        ) as status_data
      FROM (
        SELECT status, COUNT(*) as count
        FROM base_requests
        GROUP BY status
      ) s
    ),
    by_type AS (
      SELECT 
        json_agg(
          json_build_object(
            'requestType', request_type, 
            'count', count
          )
          ORDER BY request_type
        ) as type_data
      FROM (
        SELECT request_type, COUNT(*) as count
        FROM base_requests
        GROUP BY request_type
      ) t
    ),
    top_suppliers AS (
      SELECT 
        json_agg(
          json_build_object(
            'supplierName', supplier_name,
            'count', count,
            'totalAmount', total_amount
          )
          ORDER BY total_amount DESC
        ) as supplier_data
      FROM (
        SELECT 
          supplier_name, 
          COUNT(*) as count, 
          SUM(gross_amount) as total_amount
        FROM base_requests
        WHERE supplier_name IS NOT NULL
        GROUP BY supplier_name
        ORDER BY total_amount DESC
        LIMIT 10
      ) s
    )
    SELECT 
      a.*,
      COALESCE(bs.status_data, '[]'::json) as status_data,
      COALESCE(bt.type_data, '[]'::json) as type_data,
      COALESCE(ts.supplier_data, '[]'::json) as supplier_data,
      COALESCE(pi.total_paid_installments, 0) as total_paid_installments,
      COALESCE(pip.total_paid_for_pending, 0) as total_paid_for_pending
    FROM aggregated a
    LEFT JOIN by_status bs ON true
    LEFT JOIN by_type bt ON true
    LEFT JOIN top_suppliers ts ON true
    LEFT JOIN paid_installments pi ON true
    LEFT JOIN paid_installments_for_pending pip ON true;
  `;

  return result[0];
}

/**
 * Busca previsão de caixa (queries com schedules)
 * Usa o valor da parcela quando há installmentId, senão usa o gross_amount da solicitação
 */
async function getCashFlowProjection(whereClause: string): Promise<any> {
  const now = new Date().toISOString();

  const result = await prisma.$queryRaw<any[]>`
    SELECT 
      COALESCE(SUM(
        CASE 
          WHEN ps.scheduled_date BETWEEN ${now}::timestamp AND (${now}::timestamp + INTERVAL '7 days')
            AND pr.status IN ('SCHEDULED', 'AWAITING_SCHEDULING')
            AND ps.status IN ('SCHEDULED', 'PAID')
          THEN COALESCE(pi.amount, pr.gross_amount)
          ELSE 0 
        END
      ), 0) as next_7_days,
      COALESCE(SUM(
        CASE 
          WHEN ps.scheduled_date BETWEEN ${now}::timestamp AND (${now}::timestamp + INTERVAL '30 days')
            AND pr.status IN ('SCHEDULED', 'AWAITING_SCHEDULING')
            AND ps.status IN ('SCHEDULED', 'PAID')
          THEN COALESCE(pi.amount, pr.gross_amount)
          ELSE 0 
        END
      ), 0) as next_30_days
    FROM payment_requests pr
    INNER JOIN payment_schedules ps ON ps.request_id = pr.id AND ps.status IN ('SCHEDULED', 'PAID')
    LEFT JOIN payment_installments pi ON pi.id = ps.installment_id
    WHERE ${Prisma.raw(whereClause)};
  `;

  return result[0];
}

/**
 * Busca distribuição por método de pagamento
 * Usa o valor da parcela quando há installmentId, senão usa o gross_amount da solicitação
 */
async function getPaymentMethodDistribution(whereClause: string): Promise<any[]> {
  const result = await prisma.$queryRaw<any[]>`
    SELECT 
      ps.payment_method as method,
      COUNT(*) as count,
      COALESCE(SUM(COALESCE(pi.amount, pr.gross_amount)), 0) as total_amount
    FROM payment_schedules ps
    INNER JOIN payment_requests pr ON pr.id = ps.request_id
    LEFT JOIN payment_installments pi ON pi.id = ps.installment_id
    WHERE ps.status IN ('SCHEDULED', 'PAID')
      AND ${Prisma.raw(whereClause)}
    GROUP BY ps.payment_method
    ORDER BY total_amount DESC;
  `;

  return result;
}

/**
 * Busca métricas de orçamento (apenas para admins)
 */
async function getBudgetMetrics(): Promise<any> {
  const currentYear = new Date().getFullYear();

  const result = await prisma.$queryRaw<any[]>`
    SELECT 
      COALESCE(SUM(ccb.budget_total), 0) as total_budget,
      COALESCE(SUM(ccb.budget_committed + ccb.budget_spent), 0) as used_budget,
      COALESCE(SUM(ccb.budget_available), 0) as available_budget,
      json_agg(
        json_build_object(
          'costCenterCode', cc.code,
          'costCenterName', COALESCE(cc.description, cc.code),
          'utilizationRate', 
            CASE 
              WHEN ccb.budget_total > 0 
              THEN ROUND((ccb.budget_committed + ccb.budget_spent) / ccb.budget_total * 100, 1)
              ELSE 0 
            END,
          'totalAmount', ccb.budget_committed + ccb.budget_spent,
          'budgetTotal', ccb.budget_total
        )
        ORDER BY (ccb.budget_committed + ccb.budget_spent) DESC
      ) FILTER (WHERE ccb.budget_total > 0) as top_cost_centers
    FROM cost_center_balances ccb
    INNER JOIN cost_centers cc ON cc.id = ccb.cost_center_id
    WHERE ccb.budget_year = ${currentYear};
  `;

  const data = result[0];
  
  if (!data) {
    return null;
  }

  const totalBudget = Number(data.total_budget);
  const usedBudget = Number(data.used_budget);
  const utilizationRate = totalBudget > 0 ? (usedBudget / totalBudget) * 100 : 0;

  // Limitar top cost centers a 10
  const topCostCenters = (data.top_cost_centers || []).slice(0, 10);

  return {
    totalBudget,
    usedBudget,
    availableBudget: Number(data.available_budget),
    utilizationRate: Math.round(utilizationRate * 10) / 10,
    topCostCenters
  };
}

/**
 * Função principal otimizada
 */
export async function getDashboardMetricsOptimized(
  filters: DashboardFiltersInput,
  userId?: string,
  canViewAllRequests?: boolean,
  canViewAllCostCenters?: boolean,
  departmentIds?: string[]
): Promise<MetricsResult> {
  // Gerar chave de cache
  const cacheKey = generateCacheKey('dashboard-metrics', {
    filters,
    userId,
    canViewAllRequests,
    canViewAllCostCenters,
    departmentIds
  });

  logger.debug('🔑 Chave de cache gerada', {
    cacheKey: cacheKey.substring(0, 100),
    filters: {
      startDate: filters.startDate,
      endDate: filters.endDate,
      status: filters.status,
      requestType: filters.requestType,
    }
  });

  // Usar cache
  return withCache(metricsCache, cacheKey, async () => {
    const startTime = Date.now();
    
    // Construir WHERE clause
    const whereClause = buildWhereClause(filters, userId, canViewAllRequests, canViewAllCostCenters, departmentIds);
    
    logger.info('🔍 Executando getDashboardMetrics otimizado', {
      filters: {
        startDate: filters.startDate,
        endDate: filters.endDate,
        status: filters.status,
        requestType: filters.requestType,
        costCenter: filters.costCenter,
        departmentId: filters.departmentId,
        amountMin: filters.amountMin,
        amountMax: filters.amountMax,
      },
      whereClause: whereClause.substring(0, 200),
      canViewAllRequests,
      canViewAllCostCenters,
      departmentIdsCount: departmentIds?.length || 0,
      userId
    });

    // Executar queries em paralelo
    const [mainMetrics, cashFlow, paymentMethods, budgetDataRaw] = await Promise.all([
      getConsolidatedMetrics(whereClause),
      getCashFlowProjection(whereClause),
      getPaymentMethodDistribution(whereClause),
      canViewAllRequests ? getBudgetMetrics() : Promise.resolve(null)
    ]);

    // Enriquecer budgetMetrics com warningsCount do mainMetrics
    const budgetData = budgetDataRaw
      ? { ...budgetDataRaw, warningsCount: Number(mainMetrics.budget_warning_count || 0) }
      : null;

    // Processar resultados
    const totalRequests = Number(mainMetrics.total_requests);
    const paidCount = Number(mainMetrics.paid_count);
    const conversionRate = totalRequests > 0 ? (paidCount / totalRequests) * 100 : 0;

    // Processar distribuição por método de pagamento
    const totalPaymentAmount = paymentMethods.reduce(
      (sum, item) => sum + Number(item.total_amount),
      0
    );

    const paymentMethodDistribution = paymentMethods.map(item => {
      const totalAmount = Number(item.total_amount);
      const count = Number(item.count);
      return {
        method: item.method,
        count,
        totalAmount,
        averageAmount: count > 0 ? totalAmount / count : 0,
        percentage: totalPaymentAmount > 0 ? (totalAmount / totalPaymentAmount) * 100 : 0
      };
    });

    // Calcular valor pago: solicitações PAID/CLOSED + parcelas pagas de solicitações parciais
    const paidFromStatus = Number(mainMetrics.paid_amount_from_status || 0);
    const paidFromInstallments = Number(mainMetrics.total_paid_installments || 0);
    const totalPaid = paidFromStatus + paidFromInstallments;

    // Calcular valor pendente: gross_amount das solicitações pendentes menos o valor já pago das parcelas
    const pendingAmountRaw = Number(mainMetrics.pending_amount_raw || 0);
    const paidForPending = Number(mainMetrics.total_paid_for_pending || 0);
    const pendingAmount = Math.max(0, pendingAmountRaw - paidForPending);

    const result: MetricsResult = {
      totalRequests,
      totalsByType: mainMetrics.type_data || [],
      totalsByStatus: mainMetrics.status_data || [],
      overdueCount: Number(mainMetrics.overdue_count),
      dueSoonCount: Number(mainMetrics.due_soon_count),
      amounts: {
        gross: Number(mainMetrics.total_amount),
        net: Number(mainMetrics.total_amount),
        paid: totalPaid, // Mantido para compatibilidade
        paidFromStatus: paidFromStatus,
        paidFromInstallments: paidFromInstallments,
        pending: pendingAmount,
        inApproval: Number(mainMetrics.in_approval_amount),
        submitted: Number(mainMetrics.submitted_amount),
        rejected: Number(mainMetrics.rejected_amount)
      },
      averageAmount: Number(mainMetrics.avg_amount),
      averageProcessingTime: 0,
      conversionRate: Math.round(conversionRate * 10) / 10,
      distinctSupplierCount: Number(mainMetrics.distinct_supplier_count || 0),
      topSuppliers: mainMetrics.supplier_data || [],
      budgetMetrics: budgetData,
      cashFlowProjection: {
        next7Days: Number(cashFlow.next_7_days),
        next30Days: Number(cashFlow.next_30_days),
        overdue: Number(mainMetrics.overdue_amount),
        dueSoon: Number(mainMetrics.due_soon_amount)
      },
      paymentMethodDistribution
    };

    const duration = Date.now() - startTime;
    logger.info('✅ Dashboard metrics otimizado concluído', {
      duration: `${duration}ms`,
      totalRequests,
      queriesExecuted: canViewAllRequests ? 4 : 3
    });

    if (duration > 1000) {
      logger.warn('⚠️ Dashboard metrics ainda lento', { duration, filters });
    }

    return result;
  });
}

