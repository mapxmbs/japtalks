import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireModuleAccess, type ModulePermissionRequest } from '../middleware/modulePermission';
import { logger } from '../utils/logger';
import { prisma } from '../lib/prisma';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japfinance'));

async function getAllowedCostCenterIds(req: ModulePermissionRequest, year: number): Promise<string[] | null> {
  const isAdmin = req.user?.role === 'admin';
  const canViewAll = isAdmin || req.modulePermissions?.canViewAllCostCenters;
  if (canViewAll) return null;

  const departmentIds = req.modulePermissions?.departmentIds ?? [];
  if (departmentIds.length === 0) return [];

  const ccs = await prisma.costCenter.findMany({
    where: { departmentId: { in: departmentIds }, budgetYear: year },
    select: { id: true },
  });
  return ccs.map(c => c.id);
}

// GET /api/budget/summary
router.get('/summary', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const month = req.query['month'] ? Number(req.query['month']) : undefined;
    const period = (req.query['period'] as string) || 'year';

    const allowedCcIds = await getAllowedCostCenterIds(mReq, year);
    if (allowedCcIds !== null && allowedCcIds.length === 0) {
      return res.json({ success: true, data: { period, year, month, totalOrcado: 0, totalRealizado: 0, totalSaldo: 0, pctConsumido: 0, byCostCenter: [] } });
    }

    const costCenterIdsRaw = req.query['costCenterIds'];
    let costCenterIds = costCenterIdsRaw
      ? Array.isArray(costCenterIdsRaw) ? costCenterIdsRaw as string[] : [costCenterIdsRaw as string]
      : undefined;

    if (allowedCcIds !== null) {
      const allowed = new Set(allowedCcIds);
      costCenterIds = costCenterIds ? costCenterIds.filter(id => allowed.has(id)) : allowedCcIds;
    }

    const balanceWhere: any = { budgetYear: year };
    if (costCenterIds?.length) {
      balanceWhere.costCenterId = { in: costCenterIds };
    }

    const balances = await prisma.costCenterBalance.findMany({
      where: balanceWhere,
      include: {
        costCenter: { select: { id: true, code: true, description: true } },
      },
    });

    let dateStart: Date | undefined;
    let dateEnd: Date | undefined;

    if (period === 'month' && month) {
      dateStart = new Date(year, month - 1, 1);
      dateEnd = new Date(year, month, 1);
    } else if (period === 'quarter' && month) {
      const quarterStart = Math.floor((month - 1) / 3) * 3;
      dateStart = new Date(year, quarterStart, 1);
      dateEnd = new Date(year, quarterStart + 3, 1);
    }

    const needsPeriodFilter = period !== 'year' && dateStart && dateEnd;

    const COMMITTED_OR_SPENT_STATUSES = [
      'COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED',
    ] as const;

    let spentByCC: Record<string, number> = {};
    if (needsPeriodFilter) {
      const ccIds = balances.map((b) => b.costCenterId);
      if (ccIds.length > 0) {
        const prWhere: any = {
          costCenterId: { in: ccIds },
          dueDate: { gte: dateStart, lt: dateEnd },
          status: { in: [...COMMITTED_OR_SPENT_STATUSES] },
        };
        const grouped = await prisma.paymentRequest.groupBy({
          by: ['costCenterId'],
          where: prWhere,
          _sum: { grossAmount: true },
        });
        grouped.forEach((g) => {
          if (g.costCenterId) {
            spentByCC[g.costCenterId] = Number(g._sum.grossAmount ?? 0);
          }
        });
      }
    }

    let periodMonths = 12;
    if (period === 'month') {
      periodMonths = 1;
    } else if (period === 'quarter') {
      periodMonths = 3;
    }

    let totalOrcado = 0;
    let totalRealizado = 0;

    const byCostCenter = balances.map((b) => {
      const orcadoAnual = Number(b.budgetTotal);
      const orcado = needsPeriodFilter ? (orcadoAnual / 12) * periodMonths : orcadoAnual;
      let realizado: number;
      if (needsPeriodFilter) {
        realizado = spentByCC[b.costCenterId] ?? 0;
      } else {
        realizado = Number(b.budgetCommitted) + Number(b.budgetSpent);
      }
      const saldo = orcado - realizado;
      const pct = orcado > 0 ? (realizado / orcado) * 100 : 0;
      totalOrcado += orcado;
      totalRealizado += realizado;

      return {
        costCenterId: b.costCenterId,
        costCenterCode: b.costCenter.code,
        costCenterName: b.costCenter.description || b.costCenter.code,
        orcadoAcumulado: orcado,
        realizadoAcumulado: realizado,
        saldoDisponivel: saldo,
        pctConsumido: pct,
        status: pct >= 100 ? 'estouro' : pct >= 80 ? 'atencao' : 'ok',
      };
    });

    const totalSaldo = totalOrcado - totalRealizado;
    const pctConsumido = totalOrcado > 0 ? (totalRealizado / totalOrcado) * 100 : 0;

    return res.json({
      success: true,
      data: {
        period,
        year,
        month,
        totalOrcado,
        totalRealizado,
        totalSaldo,
        pctConsumido,
        byCostCenter,
      },
    });
  } catch (error) {
    logger.error('Erro ao buscar resumo orçamentário:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar resumo' });
  }
});

// GET /api/budget/lines
router.get('/lines', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const allowedCcIds = await getAllowedCostCenterIds(mReq, year);
    if (allowedCcIds !== null && allowedCcIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const ccWhere: any = { budgetYear: year };
    if (allowedCcIds !== null) ccWhere.id = { in: allowedCcIds };

    const costCenters = await prisma.costCenter.findMany({
      where: ccWhere,
      select: { id: true, code: true, metadata: true, balances: { where: { budgetYear: year } } },
    });

    const ccIds = costCenters.map(cc => cc.id);
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const COMMITTED_OR_SPENT = ['COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];

    let spentByItemCC: Record<string, number> = {};
    if (ccIds.length > 0) {
      const baseWhere = {
        costCenterId: { in: ccIds },
        dueDate: { gte: startDate, lt: endDate },
        status: { in: COMMITTED_OR_SPENT },
      };

      const [nonBatchPayments, batchItems] = await Promise.all([
        prisma.paymentRequest.groupBy({
          by: ['costCenterId', 'item'],
          where: { ...baseWhere, isBatchRequest: false, item: { not: null } },
          _sum: { grossAmount: true },
        }),
        prisma.paymentRequestItem.findMany({
          where: { paymentRequest: { ...baseWhere, isBatchRequest: true } },
          select: {
            item: true,
            amount: true,
            paymentRequest: { select: { costCenterId: true } },
          },
        }),
      ]);

      for (const p of nonBatchPayments) {
        if (p.costCenterId && p.item) {
          const key = `${p.costCenterId}::${p.item.toLowerCase().trim()}`;
          spentByItemCC[key] = (spentByItemCC[key] ?? 0) + Number(p._sum.grossAmount ?? 0);
        }
      }
      for (const bi of batchItems) {
        const ccId = bi.paymentRequest.costCenterId;
        if (ccId && bi.item) {
          const key = `${ccId}::${bi.item.toLowerCase().trim()}`;
          spentByItemCC[key] = (spentByItemCC[key] ?? 0) + Number(bi.amount ?? 0);
        }
      }
    }

    const lines: any[] = [];

    for (const cc of costCenters) {
      const meta = cc.metadata as any;
      const items: any[] = meta?.items ?? [];

      for (const item of items) {
        const orcado = Number(item.totalAnual ?? item.value ?? 0);
        const itemName = item.item || item.itemNome || '—';
        const key = `${cc.id}::${itemName.toLowerCase().trim()}`;
        const realizado = spentByItemCC[key] ?? 0;
        const saldo = orcado - realizado;
        const pct = orcado > 0 ? (realizado / orcado) * 100 : 0;

        lines.push({
          itemNome: itemName,
          codigoCentroCusto: cc.code,
          categoria: item.category || item.categoria || '—',
          orcadoAcumulado: orcado,
          realizadoAcumulado: Math.trunc(realizado * 100) / 100,
          saldo: Math.trunc(saldo * 100) / 100,
          pctConsumido: Math.trunc(pct * 10) / 10,
          status: pct >= 100 ? 'estouro' : pct >= 80 ? 'atencao' : 'ok',
        });
      }
    }

    return res.json({ success: true, data: lines });
  } catch (error) {
    logger.error('Erro ao buscar linhas orçamentárias:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar linhas' });
  }
});

// GET /api/budget/payments
router.get('/payments', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const page = req.query['page'] ? Number(req.query['page']) : 1;
    const limit = req.query['limit'] ? Number(req.query['limit']) : 50;
    const skip = (page - 1) * limit;
    const year = req.query['year'] ? Number(req.query['year']) : undefined;
    const costCenterId = req.query['costCenterId'] as string | undefined;
    const statusRaw = req.query['status'];
    const statusFilter = statusRaw
      ? Array.isArray(statusRaw) ? statusRaw as string[] : [statusRaw as string]
      : undefined;

    const allowedCcIds = await getAllowedCostCenterIds(mReq, year ?? new Date().getFullYear());
    if (allowedCcIds !== null && allowedCcIds.length === 0) {
      return res.json({ success: true, data: [], pagination: { page, limit, total: 0 } });
    }

    const where: any = {};
    if (statusFilter?.length) {
      where.status = { in: statusFilter };
    }
    if (year) {
      const startDate = new Date(year, 0, 1);
      const endDate = new Date(year + 1, 0, 1);
      where.dueDate = { gte: startDate, lt: endDate };
    }
    if (costCenterId) {
      if (allowedCcIds !== null && !allowedCcIds.includes(costCenterId)) {
        return res.json({ success: true, data: [], pagination: { page, limit, total: 0 } });
      }
      where.costCenterId = costCenterId;
    } else if (allowedCcIds !== null) {
      where.costCenterId = { in: allowedCcIds };
    }

    const [requests, total] = await Promise.all([
      prisma.paymentRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          dueDate: true,
          createdAt: true,
          supplierName: true,
          item: true,
          itemCategory: true,
          grossAmount: true,
          netAmount: true,
          status: true,
          requestType: true,
          paymentMethod: true,
          documentNumber: true,
          costCenter: true,
          costCenterId: true,
        },
      }),
      prisma.paymentRequest.count({ where }),
    ]);

    const data = requests.map((r) => ({
      id: r.id,
      data: r.dueDate ? r.dueDate.toLocaleDateString('pt-BR') : new Date(r.createdAt).toLocaleDateString('pt-BR'),
      fornecedor: r.supplierName || '—',
      item: r.item || '—',
      categoria: r.itemCategory || '—',
      valor: Number(r.grossAmount),
      valorLiquido: Number(r.netAmount),
      status: r.status,
      tipo: r.requestType,
      metodoPagamento: r.paymentMethod,
      numeroDocumento: r.documentNumber,
      costCenterCode: r.costCenter,
    }));

    return res.json({
      success: true,
      data,
      pagination: { page, limit, total },
    });
  } catch (error) {
    logger.error('Erro ao buscar pagamentos:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar pagamentos' });
  }
});

// GET /api/budget/top-items
router.get('/top-items', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const allowedCcIds = await getAllowedCostCenterIds(mReq, year);
    if (allowedCcIds !== null && allowedCcIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const COMMITTED_OR_SPENT_TOP = ['COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];

    const baseWhereTop: any = {
      status: { in: COMMITTED_OR_SPENT_TOP },
      dueDate: { gte: startDate, lt: endDate },
    };
    if (allowedCcIds !== null) baseWhereTop.costCenterId = { in: allowedCcIds };

    const ccWhere: any = { budgetYear: year };
    if (allowedCcIds !== null) ccWhere.id = { in: allowedCcIds };

    const [nonBatchReqs, batchItemsRaw, costCenters] = await Promise.all([
      prisma.paymentRequest.groupBy({
        by: ['item', 'itemCategory'],
        where: { ...baseWhereTop, isBatchRequest: false, item: { not: null } },
        _sum: { grossAmount: true },
        _count: true,
        orderBy: { _sum: { grossAmount: 'desc' } },
        take: 30,
      }),
      prisma.paymentRequestItem.findMany({
        where: { paymentRequest: { ...baseWhereTop, isBatchRequest: true } },
        select: { item: true, itemCategory: true, amount: true },
      }),
      prisma.costCenter.findMany({
        where: ccWhere,
        select: { metadata: true },
      }),
    ]);

    const spentByItem: Record<string, { amount: number; count: number; category: string }> = {};

    for (const r of nonBatchReqs) {
      const key = (r.item || '').toLowerCase().trim();
      if (!key) continue;
      const existing = spentByItem[key] ?? { amount: 0, count: 0, category: r.itemCategory || '—' };
      existing.amount += Number(r._sum.grossAmount ?? 0);
      existing.count += r._count;
      spentByItem[key] = existing;
    }
    for (const bi of batchItemsRaw) {
      const key = (bi.item || '').toLowerCase().trim();
      if (!key) continue;
      const existing = spentByItem[key] ?? { amount: 0, count: 0, category: bi.itemCategory || '—' };
      existing.amount += Number(bi.amount ?? 0);
      existing.count += 1;
      spentByItem[key] = existing;
    }

    const budgetByItem: Record<string, number> = {};
    for (const cc of costCenters) {
      const meta = cc.metadata as any;
      const items: any[] = meta?.items ?? [];
      for (const it of items) {
        const name = (it.item || it.itemNome || '').toLowerCase().trim();
        if (name) budgetByItem[name] = (budgetByItem[name] ?? 0) + Number(it.totalAnual ?? it.value ?? 0);
      }
    }

    const data = Object.entries(spentByItem)
      .sort(([, a], [, b]) => b.amount - a.amount)
      .slice(0, 20)
      .map(([key, val]) => {
        const orcado = budgetByItem[key] ?? 0;
        const desvioR = val.amount - orcado;
        const desvioPct = orcado > 0 ? (desvioR / orcado) * 100 : (val.amount > 0 ? 100 : 0);
        return {
          itemNome: key || '—',
          categoria: val.category,
          orcadoAcumulado: orcado,
          realizadoAcumulado: val.amount,
          desvioR,
          desvioPct: Math.trunc(desvioPct * 10) / 10,
        };
      });

    return res.json({ success: true, data });
  } catch (error) {
    logger.error('Erro ao buscar top items:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar top items' });
  }
});

// GET /api/budget/top-suppliers
router.get('/top-suppliers', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const allowedCcIds = await getAllowedCostCenterIds(mReq, year);
    if (allowedCcIds !== null && allowedCcIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const whereClause: any = {
      status: { notIn: ['DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED'] },
      dueDate: { gte: startDate, lt: endDate },
      supplierName: { not: null },
    };
    if (allowedCcIds !== null) whereClause.costCenterId = { in: allowedCcIds };

    const ccFilter = allowedCcIds !== null
      ? `AND cost_center_id IN (${allowedCcIds.map(id => `'${id}'`).join(',')})`
      : '';

    const [grouped, lastPayments] = await Promise.all([
      prisma.paymentRequest.groupBy({
        by: ['supplierName', 'supplierCnpj'],
        where: whereClause,
        _sum: { grossAmount: true },
        _count: true,
        orderBy: { _sum: { grossAmount: 'desc' } },
        take: 20,
      }),
      prisma.$queryRawUnsafe<Array<{ supplier_name: string; last_date: Date }>>(
        `SELECT supplier_name, MAX(due_date) as last_date
         FROM payment_requests
         WHERE status NOT IN ('DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED')
           AND due_date >= $1 AND due_date < $2
           AND supplier_name IS NOT NULL
           ${ccFilter}
         GROUP BY supplier_name`,
        startDate, endDate
      ),
    ]);

    const lastDateMap: Record<string, string> = {};
    for (const row of lastPayments) {
      if (row.supplier_name && row.last_date) {
        lastDateMap[row.supplier_name] = new Date(row.last_date).toLocaleDateString('pt-BR');
      }
    }

    const data = grouped.map((r) => ({
      supplierName: r.supplierName || '—',
      supplierCnpj: r.supplierCnpj,
      category: null,
      valorTotal: Number(r._sum?.grossAmount ?? 0),
      numeroPagamentos: r._count,
      ultimoPagamento: lastDateMap[r.supplierName || ''] ?? null,
    }));

    return res.json({ success: true, data });
  } catch (error) {
    logger.error('Erro ao buscar top fornecedores:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar top fornecedores' });
  }
});

// GET /api/budget/alerts
router.get('/alerts', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const allowedCcIds = await getAllowedCostCenterIds(mReq, year);
    if (allowedCcIds !== null && allowedCcIds.length === 0) {
      return res.json({ success: true, data: [] });
    }
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const alertWhere: any = { createdAt: { gte: startDate, lt: endDate } };
    if (allowedCcIds !== null) alertWhere.costCenterId = { in: allowedCcIds };

    const alerts = await prisma.budgetAlert.findMany({
      where: alertWhere,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        costCenter: { select: { code: true, description: true } },
      },
    });

    const data = alerts.map((a) => ({
      id: a.id,
      tipo: a.alertType === 'threshold_exceeded' ? 'estouro' :
            a.alertType === 'low_balance' ? 'atencao' :
            a.alertType === 'no_budget' ? 'pagamento_sem_orcamento' :
            a.alertType,
      codigoCentroCusto: a.costCenter?.code,
      itemNome: (a.metadata as any)?.itemNome ?? null,
      valorOrcado: (a.metadata as any)?.valorOrcado ?? null,
      valorRealizado: (a.metadata as any)?.valorRealizado ?? null,
      pct: (a.metadata as any)?.pct ?? null,
      resolvidoEm: a.resolvedAt?.toISOString() ?? null,
      createdAt: a.createdAt.toISOString(),
    }));

    return res.json({ success: true, data });
  } catch (error) {
    logger.error('Erro ao buscar alertas:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar alertas' });
  }
});

// PATCH /api/budget/alerts/:id
router.patch('/alerts/:id', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const id = req.params['id']!;
    const userId = mReq.user?.id ?? null;

    await prisma.budgetAlert.update({
      where: { id },
      data: {
        isResolved: true,
        resolvedBy: userId,
        resolvedAt: new Date(),
      },
    });

    return res.json({ success: true, message: 'Alerta resolvido' });
  } catch (error) {
    logger.error('Erro ao resolver alerta:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao resolver alerta' });
  }
});

// GET /api/budget/department-stats
router.get('/department-stats', async (req: Request, res: Response) => {
  const mReq = req as ModulePermissionRequest;
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const isAdmin = mReq.user?.role === 'admin';
    const canViewAll = isAdmin || mReq.modulePermissions?.canViewAllCostCenters;
    const departmentIds = mReq.modulePermissions?.departmentIds ?? [];
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    if (!canViewAll && departmentIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const deptWhere: any = { isActive: true };
    if (!canViewAll && departmentIds.length > 0) deptWhere.id = { in: departmentIds };

    const departments = await prisma.department.findMany({
      where: deptWhere,
      select: { id: true, name: true, description: true },
    });

    const ccWhere: any = { budgetYear: year };
    if (!canViewAll && departmentIds.length > 0) ccWhere.departmentId = { in: departmentIds };

    const costCenters = await prisma.costCenter.findMany({
      where: ccWhere,
      select: {
        id: true,
        departmentId: true,
        balances: { where: { budgetYear: year } },
      },
    });

    const ccByDept = new Map<string, string[]>();
    const balanceByDept = new Map<string, { total: number; committed: number; spent: number; available: number }>();

    for (const cc of costCenters) {
      const list = ccByDept.get(cc.departmentId) || [];
      list.push(cc.id);
      ccByDept.set(cc.departmentId, list);

      const bal = balanceByDept.get(cc.departmentId) || { total: 0, committed: 0, spent: 0, available: 0 };
      const b = cc.balances[0];
      if (b) {
        bal.total += Number(b.budgetTotal);
        bal.committed += Number(b.budgetCommitted);
        bal.spent += Number(b.budgetSpent);
        bal.available += Number(b.budgetAvailable);
      }
      balanceByDept.set(cc.departmentId, bal);
    }

    const allCcIds = costCenters.map(c => c.id);

    const [statusGroups, methodGroups] = await Promise.all([
      prisma.paymentRequest.groupBy({
        by: ['costCenterId', 'status'],
        where: {
          costCenterId: { in: allCcIds },
          dueDate: { gte: startDate, lt: endDate },
          status: { notIn: ['DRAFT'] },
        },
        _sum: { grossAmount: true },
        _count: true,
      }),
      prisma.paymentRequest.groupBy({
        by: ['costCenterId', 'paymentMethod'],
        where: {
          costCenterId: { in: allCcIds },
          dueDate: { gte: startDate, lt: endDate },
          status: { notIn: ['DRAFT', 'CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED'] },
        },
        _sum: { grossAmount: true },
        _count: true,
      }),
    ]);

    const ccToDept = new Map<string, string>();
    for (const cc of costCenters) {
      ccToDept.set(cc.id, cc.departmentId);
    }

    type StatusEntry = { count: number; amount: number };
    type MethodEntry = { count: number; amount: number };
    const statusByDept = new Map<string, Record<string, StatusEntry>>();
    const methodByDept = new Map<string, Record<string, MethodEntry>>();

    for (const sg of statusGroups) {
      const deptId = ccToDept.get(sg.costCenterId || '');
      if (!deptId) continue;
      const map = statusByDept.get(deptId) || {};
      const existing = map[sg.status] || { count: 0, amount: 0 };
      existing.count += sg._count;
      existing.amount += Number(sg._sum.grossAmount ?? 0);
      map[sg.status] = existing;
      statusByDept.set(deptId, map);
    }

    for (const mg of methodGroups) {
      const deptId = ccToDept.get(mg.costCenterId || '');
      if (!deptId) continue;
      const method = mg.paymentMethod || 'OTHER';
      const map = methodByDept.get(deptId) || {};
      const existing = map[method] || { count: 0, amount: 0 };
      existing.count += mg._count;
      existing.amount += Number(mg._sum.grossAmount ?? 0);
      map[method] = existing;
      methodByDept.set(deptId, map);
    }

    const data = departments.map(dept => {
      const balance = balanceByDept.get(dept.id) || { total: 0, committed: 0, spent: 0, available: 0 };
      const statuses = statusByDept.get(dept.id) || {};
      const methods = methodByDept.get(dept.id) || {};

      const s = (key: string) => statuses[key] || { count: 0, amount: 0 };
      const sum = (...keys: string[]) => keys.reduce(
        (acc, k) => ({ count: acc.count + s(k).count, amount: acc.amount + s(k).amount }),
        { count: 0, amount: 0 },
      );

      const totalRequests = Object.values(statuses).reduce((a, v) => a + v.count, 0);
      const totalAmount = Object.values(statuses).reduce((a, v) => a + v.amount, 0);

      const pago = sum('PAID', 'CLOSED');
      const programado = sum('SCHEDULED', 'AWAITING_SCHEDULING', 'COMPLIANCE_APPROVED');
      const emAprovacao = sum('SUBMITTED', 'COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING');
      const rejeitado = sum('BUDGET_REJECTED', 'COMPLIANCE_REJECTED');
      const cancelado = s('CANCELED');
      const totalGasto = pago.amount + programado.amount + emAprovacao.amount;

      return {
        departmentId: dept.id,
        departmentName: dept.name,
        description: dept.description,
        budget: balance,
        summary: {
          totalRequests,
          totalAmount,
          totalGasto,
          pago,
          programado,
          emAprovacao,
          rejeitado,
          cancelado,
        },
        byMethod: Object.entries(methods).map(([method, val]) => ({ method, ...val })),
        byStatus: Object.entries(statuses).map(([status, val]) => ({ status, ...val })),
      };
    });

    return res.json({ success: true, data });
  } catch (error) {
    logger.error('Erro ao buscar estatísticas de departamentos:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar estatísticas' });
  }
});

export default router;
