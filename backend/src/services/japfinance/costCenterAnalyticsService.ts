import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';

interface AnalyticsFilters {
  costCenterId: string;
  year?: number;
  dueStart?: Date | string;
  dueEnd?: Date | string;
  itemId?: string;
  category?: string;
  supplierName?: string;
  status?: string[];
  page?: number;
  limit?: number;
}

interface RequestWithItems {
  id: string;
  requestType: string;
  supplierName: string | null;
  grossAmount: number;
  dueDate: string;
  status: string;
  item: string | null;
  itemCategory: string | null;
  isBatchRequest: boolean;
  createdAt: string;
  itemId: string | null;
  costCenterId: string | null;
  departmentId: string | null;
  expenseItem?: {
    id: string;
    item: string;
    code: string;
    category: string;
  } | null;
  items?: Array<{
    id: string;
    item: string;
    amount: number;
    itemCategory: string | null;
    expenseItem?: {
      id: string;
      item: string;
      category: string;
    } | null;
  }>;
}

export class CostCenterAnalyticsService {
  /**
   * Valida se o usuário tem permissão para acessar o centro de custo
   */
  private static async validateAccess(costCenterId: string, userId?: string): Promise<void> {
    const costCenter = await prisma.costCenter.findUnique({
      where: { id: costCenterId },
      select: { departmentId: true }
    });

    if (!costCenter) {
      throw new Error('Centro de custo não encontrado.');
    }

    if (!userId) return;

    const { ModulePermissionService } = await import('../modulePermissionService');
    const departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, 'japfinance');

    if (!departmentIds.includes(costCenter.departmentId)) {
      throw new Error('Você não tem permissão para acessar este centro de custo.');
    }
  }

  /**
   * Constrói o filtro WHERE base para as queries
   */
  private static buildWhereClause(filters: AnalyticsFilters): Prisma.PaymentRequestWhereInput {
    const where: Prisma.PaymentRequestWhereInput = {
      costCenterId: filters.costCenterId,
    };

    // Filtro por período (dueDate)
    const dueDateFilter: Prisma.DateTimeFilter = {};
    
    if (filters.dueStart || filters.dueEnd) {
      // Se dueStart/dueEnd foram fornecidos, usar eles
      if (filters.dueStart) {
        const startDate = typeof filters.dueStart === 'string' 
          ? new Date(filters.dueStart) 
          : filters.dueStart;
        dueDateFilter.gte = startDate;
      }
      if (filters.dueEnd) {
        const endDate = typeof filters.dueEnd === 'string' 
          ? new Date(filters.dueEnd) 
          : filters.dueEnd;
        dueDateFilter.lte = endDate;
      }
    } else if (filters.year) {
      // Se apenas year foi fornecido, usar intervalo do ano
      dueDateFilter.gte = new Date(`${filters.year}-01-01T00:00:00.000Z`);
      dueDateFilter.lte = new Date(`${filters.year}-12-31T23:59:59.999Z`);
    }

    if (Object.keys(dueDateFilter).length > 0) {
      where.dueDate = dueDateFilter;
    }

    // Filtro por status (se não fornecido, usar "pipeline completo")
    if (filters.status && filters.status.length > 0) {
      where.status = { in: filters.status as any[] };
    }

    // Filtro por fornecedor
    if (filters.supplierName) {
      where.supplierName = {
        contains: filters.supplierName,
        mode: 'insensitive'
      };
    }

    return where;
  }

  /**
   * Aplica filtros específicos para item e categoria
   * Esses filtros precisam considerar tanto solicitações não-lote quanto lote
   */
  private static applyItemAndCategoryFilters(
    where: Prisma.PaymentRequestWhereInput,
    filters: AnalyticsFilters
  ): Prisma.PaymentRequestWhereInput {
    const conditions: Prisma.PaymentRequestWhereInput[] = [];

    if (filters.itemId) {
      // Filtro por item: incluir tanto não-lote quanto lote
      conditions.push({
        OR: [
          // Solicitações não-lote com itemId
          { itemId: filters.itemId },
          // Solicitações em lote que contêm o item
          {
            isBatchRequest: true,
            items: {
              some: {
                itemId: filters.itemId
              }
            }
          }
        ]
      });
    }

    if (filters.category) {
      // Filtro por categoria: via ExpenseItem
      conditions.push({
        OR: [
          // Solicitações não-lote
          {
            expenseItem: {
              category: filters.category
            }
          },
          // Solicitações em lote
          {
            isBatchRequest: true,
            items: {
              some: {
                expenseItem: {
                  category: filters.category
                }
              }
            }
          }
        ]
      });
    }

    if (conditions.length > 0) {
      return {
        ...where,
        AND: conditions
      };
    }

    return where;
  }

  /**
   * Lista solicitações com paginação
   */
  static async listRequests(
    filters: AnalyticsFilters,
    userId?: string
  ): Promise<{
    data: RequestWithItems[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
    summaryByStatus: Array<{
      status: string;
      count: number;
      totalAmount: number;
    }>;
    topItems: Array<{
      itemId: string | null;
      itemName: string;
      count: number;
      totalAmount: number;
    }>;
    topCategories: Array<{
      category: string;
      count: number;
      totalAmount: number;
    }>;
    topSuppliers: Array<{
      supplierName: string;
      count: number;
      totalAmount: number;
    }>;
  }> {
    // Validar acesso
    await this.validateAccess(filters.costCenterId, userId);

    // Construir where clause
    let where = this.buildWhereClause(filters);
    where = this.applyItemAndCategoryFilters(where, filters);

    // Paginação
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    // Buscar solicitações com includes
    const [requests, total] = await Promise.all([
      prisma.paymentRequest.findMany({
        where,
        select: {
          id: true,
          requestType: true,
          supplierName: true,
          grossAmount: true,
          dueDate: true,
          status: true,
          item: true,
          itemCategory: true, // ← Campo necessário para fallback
          itemId: true,
          costCenterId: true,
          departmentId: true,
          isBatchRequest: true,
          createdAt: true,
          expenseItem: {
            select: {
              id: true,
              item: true,
              code: true,
              category: true
            }
          },
          items: {
            select: {
              id: true,
              item: true,
              amount: true,
              itemCategory: true, // ← Campo necessário para fallback em lote
              expenseItem: {
                select: {
                  id: true,
                  item: true,
                  category: true
                }
              }
            }
          }
        },
        orderBy: {
          dueDate: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.paymentRequest.count({ where })
    ]);

    // Calcular agregações em paralelo
    const [summaryByStatus, topItems, topCategories, topSuppliers] = await Promise.all([
      this.getSummaryByStatus(where),
      this.getTopItems(where),
      this.getTopCategories(where),
      this.getTopSuppliers(where)
    ]);

    return {
      data: requests.map(r => ({
        ...r,
        grossAmount: Number(r.grossAmount),
        dueDate: r.dueDate.toISOString(),
        createdAt: r.createdAt.toISOString(),
        items: r.items?.map(item => ({
          ...item,
          amount: Number(item.amount)
        }))
      })) as any,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      },
      summaryByStatus,
      topItems,
      topCategories,
      topSuppliers
    };
  }

  /**
   * Agregação por status
   */
  private static async getSummaryByStatus(
    where: Prisma.PaymentRequestWhereInput
  ): Promise<Array<{ status: string; count: number; totalAmount: number }>> {
    const result = await prisma.paymentRequest.groupBy({
      by: ['status'],
      where,
      _count: {
        id: true
      },
      _sum: {
        grossAmount: true
      }
    });

    return result.map(r => ({
      status: r.status,
      count: r._count.id,
      totalAmount: Number(r._sum.grossAmount || 0)
    }));
  }

  /**
   * Top itens por valor
   * Regra: não-lote usa gross_amount, lote usa soma de payment_request_items.amount
   */
  private static async getTopItems(
    where: Prisma.PaymentRequestWhereInput
  ): Promise<Array<{ itemId: string | null; itemName: string; count: number; totalAmount: number }>> {
    // Usar raw SQL para agregação eficiente
    const costCenterId = (where as any).costCenterId;
    
    let dueDateCondition = '';
    if ((where as any).dueDate?.gte) {
      const startDate = (where as any).dueDate.gte.toISOString();
      dueDateCondition += ` AND pr.due_date >= '${startDate}'`;
    }
    if ((where as any).dueDate?.lte) {
      const endDate = (where as any).dueDate.lte.toISOString();
      dueDateCondition += ` AND pr.due_date <= '${endDate}'`;
    }

    const result = await prisma.$queryRaw<Array<{
      item_id: string | null;
      item_name: string;
      count: bigint;
      total_amount: any;
    }>>`
      WITH item_amounts AS (
        -- Solicitações não-lote
        SELECT 
          pr.item_id,
          COALESCE(ei.item, pr.item, 'Sem item') as item_name,
          pr.gross_amount as amount
        FROM payment_requests pr
        LEFT JOIN expense_items ei ON ei.id = pr.item_id
        WHERE pr.cost_center_id = ${costCenterId}
          AND pr.status NOT IN ('DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED')
          AND (pr.is_batch_request = false OR pr.is_batch_request IS NULL)
          ${Prisma.raw(dueDateCondition)}
        
        UNION ALL
        
        -- Solicitações em lote
        SELECT 
          pri.item_id,
          COALESCE(ei.item, pri.item, 'Sem item') as item_name,
          pri.amount
        FROM payment_request_items pri
        INNER JOIN payment_requests pr ON pr.id = pri.payment_request_id
        LEFT JOIN expense_items ei ON ei.id = pri.item_id
        WHERE pr.cost_center_id = ${costCenterId}
          AND pr.status NOT IN ('DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED')
          AND pr.is_batch_request = true
          ${Prisma.raw(dueDateCondition)}
      )
      SELECT 
        item_id,
        item_name,
        COUNT(*) as count,
        SUM(amount) as total_amount
      FROM item_amounts
      GROUP BY item_id, item_name
      ORDER BY total_amount DESC
      LIMIT 10;
    `;

    return result.map(r => ({
      itemId: r.item_id,
      itemName: r.item_name,
      count: Number(r.count),
      totalAmount: Number(r.total_amount)
    }));
  }

  /**
   * Top categorias por valor
   * Usa ExpenseItem.category
   */
  private static async getTopCategories(
    where: Prisma.PaymentRequestWhereInput
  ): Promise<Array<{ category: string; count: number; totalAmount: number }>> {
    const costCenterId = (where as any).costCenterId;
    
    let dueDateCondition = '';
    if ((where as any).dueDate?.gte) {
      const startDate = (where as any).dueDate.gte.toISOString();
      dueDateCondition += ` AND pr.due_date >= '${startDate}'`;
    }
    if ((where as any).dueDate?.lte) {
      const endDate = (where as any).dueDate.lte.toISOString();
      dueDateCondition += ` AND pr.due_date <= '${endDate}'`;
    }

    const result = await prisma.$queryRaw<Array<{
      category: string;
      count: bigint;
      total_amount: any;
    }>>`
      WITH category_amounts AS (
        -- Solicitações não-lote
        SELECT 
          COALESCE(ei.category, pr.item_category, 'Sem categoria') as category,
          pr.gross_amount as amount
        FROM payment_requests pr
        LEFT JOIN expense_items ei ON ei.id = pr.item_id
        WHERE pr.cost_center_id = ${costCenterId}
          AND pr.status NOT IN ('DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED')
          AND (pr.is_batch_request = false OR pr.is_batch_request IS NULL)
          ${Prisma.raw(dueDateCondition)}
        
        UNION ALL
        
        -- Solicitações em lote
        SELECT 
          COALESCE(ei.category, pri.item_category, 'Sem categoria') as category,
          pri.amount
        FROM payment_request_items pri
        INNER JOIN payment_requests pr ON pr.id = pri.payment_request_id
        LEFT JOIN expense_items ei ON ei.id = pri.item_id
        WHERE pr.cost_center_id = ${costCenterId}
          AND pr.status NOT IN ('DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED')
          AND pr.is_batch_request = true
          ${Prisma.raw(dueDateCondition)}
      )
      SELECT 
        category,
        COUNT(*) as count,
        SUM(amount) as total_amount
      FROM category_amounts
      GROUP BY category
      ORDER BY total_amount DESC
      LIMIT 10;
    `;

    return result.map(r => ({
      category: r.category,
      count: Number(r.count),
      totalAmount: Number(r.total_amount)
    }));
  }

  /**
   * Orçado x Realizado: cruza orçamento mensal por item (metadata) com gastos reais (PaymentRequests)
   */
  static async getBudgetVsActual(
    costCenterId: string,
    year: number,
    userId?: string
  ): Promise<{
    items: Array<{
      itemId: string | null;
      itemName: string;
      itemCode: string;
      months: Array<{ month: number; budgeted: number; actual: number; available: number }>;
      totalBudgeted: number;
      totalActual: number;
      totalAvailable: number;
    }>;
    monthlyTotals: Array<{ month: number; budgeted: number; actual: number; available: number }>;
    grandTotal: { budgeted: number; actual: number; available: number };
  }> {
    await this.validateAccess(costCenterId, userId);

    const costCenter = await prisma.costCenter.findUnique({
      where: { id: costCenterId },
      select: { id: true, metadata: true, budgetYear: true },
    });

    if (!costCenter) {
      throw new Error('Centro de custo não encontrado.');
    }

    const metadata = (costCenter.metadata as any) || {};
    const budgetItems: Array<{ item: string; code: string; monthlyValues: number[]; totalAnual: number }> =
      Array.isArray(metadata.items) ? metadata.items : [];

    const startDate = new Date(`${year}-01-01T00:00:00.000Z`);
    const endDate = new Date(`${year}-12-31T23:59:59.999Z`);

    const actualByItemMonth = await prisma.$queryRaw<
      Array<{ item_name: string; item_code: string; month_num: number; total_amount: any }>
    >`
      WITH actual_amounts AS (
        SELECT
          COALESCE(ei.item, pr.item, 'Sem item') AS item_name,
          COALESCE(ei.code, pr.item_code, '') AS item_code,
          EXTRACT(MONTH FROM pr.due_date)::int AS month_num,
          pr.gross_amount AS amount
        FROM payment_requests pr
        LEFT JOIN expense_items ei ON ei.id = pr.item_id
        WHERE pr.cost_center_id = ${costCenterId}
          AND pr.due_date >= ${startDate}
          AND pr.due_date <= ${endDate}
          AND pr.status NOT IN ('DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED')
          AND (pr.is_batch_request = false OR pr.is_batch_request IS NULL)

        UNION ALL

        SELECT
          COALESCE(ei.item, pri.item, 'Sem item') AS item_name,
          COALESCE(ei.code, '', '') AS item_code,
          EXTRACT(MONTH FROM pr.due_date)::int AS month_num,
          pri.amount
        FROM payment_request_items pri
        INNER JOIN payment_requests pr ON pr.id = pri.payment_request_id
        LEFT JOIN expense_items ei ON ei.id = pri.item_id
        WHERE pr.cost_center_id = ${costCenterId}
          AND pr.due_date >= ${startDate}
          AND pr.due_date <= ${endDate}
          AND pr.status NOT IN ('DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED')
          AND pr.is_batch_request = true
      )
      SELECT
        item_name,
        item_code,
        month_num,
        SUM(amount) AS total_amount
      FROM actual_amounts
      GROUP BY item_name, item_code, month_num
      ORDER BY item_name, month_num;
    `;

    const actualMap = new Map<string, number[]>();
    for (const row of actualByItemMonth) {
      const key = row.item_name.toLowerCase().trim();
      if (!actualMap.has(key)) {
        actualMap.set(key, Array(12).fill(0));
      }
      const monthIdx = Number(row.month_num) - 1;
      const arr = actualMap.get(key);
      if (arr && monthIdx >= 0 && monthIdx < 12) {
        arr[monthIdx] = (arr[monthIdx] ?? 0) + (Number(row.total_amount) || 0);
      }
    }

    const monthlyTotals = Array.from({ length: 12 }, (_, i) => ({
      month: i,
      budgeted: 0,
      actual: 0,
      available: 0,
    }));
    let grandBudgeted = 0;
    let grandActual = 0;

    const processedKeys = new Set<string>();

    const items = budgetItems.map((bi) => {
      const key = bi.item.toLowerCase().trim();
      processedKeys.add(key);
      const monthlyActual = actualMap.get(key) || Array(12).fill(0);
      const mv = Array.isArray(bi.monthlyValues) ? bi.monthlyValues : Array(12).fill(0);

      let totalBudgeted = 0;
      let totalActual = 0;

      const months = Array.from({ length: 12 }, (_, i) => {
        const budgeted = Number(mv[i]) || 0;
        const actual = monthlyActual[i] || 0;
        totalBudgeted += budgeted;
        totalActual += actual;
        const mt = monthlyTotals[i];
        if (mt) {
          mt.budgeted += budgeted;
          mt.actual += actual;
        }
        return { month: i, budgeted, actual, available: budgeted - actual };
      });

      grandBudgeted += totalBudgeted;
      grandActual += totalActual;

      return {
        itemId: null as string | null,
        itemName: bi.item,
        itemCode: bi.code || '',
        months,
        totalBudgeted,
        totalActual,
        totalAvailable: totalBudgeted - totalActual,
      };
    });

    for (const [key, monthlyActual] of actualMap.entries()) {
      if (processedKeys.has(key)) continue;
      const originalRow = actualByItemMonth.find((r) => r.item_name.toLowerCase().trim() === key);
      const itemName = originalRow?.item_name || key;
      const itemCode = originalRow?.item_code || '';

      let totalActual = 0;
      const months = Array.from({ length: 12 }, (_, i) => {
        const actual = monthlyActual[i] || 0;
        totalActual += actual;
        const mt = monthlyTotals[i];
        if (mt) {
          mt.actual += actual;
        }
        return { month: i, budgeted: 0, actual, available: -actual };
      });

      grandActual += totalActual;

      items.push({
        itemId: null,
        itemName,
        itemCode,
        months,
        totalBudgeted: 0,
        totalActual,
        totalAvailable: -totalActual,
      });
    }

    for (const mt of monthlyTotals) {
      mt.available = mt.budgeted - mt.actual;
    }

    return {
      items,
      monthlyTotals,
      grandTotal: {
        budgeted: grandBudgeted,
        actual: grandActual,
        available: grandBudgeted - grandActual,
      },
    };
  }

  /**
   * Top fornecedores por valor
   * Usa gross_amount (nível solicitação)
   */
  private static async getTopSuppliers(
    where: Prisma.PaymentRequestWhereInput
  ): Promise<Array<{ supplierName: string; count: number; totalAmount: number }>> {
    const result = await prisma.paymentRequest.groupBy({
      by: ['supplierName'],
      where: {
        ...where,
        supplierName: { not: null },
        status: { notIn: ['DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED'] },
      },
      _count: {
        id: true
      },
      _sum: {
        grossAmount: true
      },
      orderBy: {
        _sum: {
          grossAmount: 'desc'
        }
      },
      take: 10
    });

    return result.map(r => ({
      supplierName: r.supplierName || 'Sem fornecedor',
      count: r._count.id,
      totalAmount: Number(r._sum.grossAmount || 0)
    }));
  }
}
