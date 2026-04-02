import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import { prisma } from '../lib/prisma';

interface AuthenticatedRequest extends Request {
  user?: { id: string; email: string; role: string };
}

const router = Router();
router.use(authenticateToken);

// GET /api/budget/summary
router.get('/summary', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const month = req.query['month'] ? Number(req.query['month']) : undefined;
    const period = (req.query['period'] as string) || 'year';
    const costCenterIdsRaw = req.query['costCenterIds'];
    const costCenterIds = costCenterIdsRaw
      ? Array.isArray(costCenterIdsRaw) ? costCenterIdsRaw as string[] : [costCenterIdsRaw as string]
      : undefined;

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

    let spentByCC: Record<string, number> = {};
    if (needsPeriodFilter) {
      const ccIds = balances.map((b) => b.costCenterId);
      if (ccIds.length > 0) {
        const prWhere: any = {
          costCenterId: { in: ccIds },
          dueDate: { gte: dateStart, lt: dateEnd },
          status: { notIn: ['DRAFT', 'CANCELED'] },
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

    let totalOrcado = 0;
    let totalRealizado = 0;

    const byCostCenter = balances.map((b) => {
      const orcado = Number(b.budgetTotal);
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
router.get('/lines', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();

    const costCenters = await prisma.costCenter.findMany({
      where: { budgetYear: year },
      select: { id: true, code: true, metadata: true, balances: { where: { budgetYear: year } } },
    });

    const lines: any[] = [];

    for (const cc of costCenters) {
      const meta = cc.metadata as any;
      const items: any[] = meta?.items ?? [];
      const balance = cc.balances[0];
      const totalOrcado = balance ? Number(balance.budgetTotal) : 0;
      const totalRealizado = balance ? Number(balance.budgetSpent) : 0;

      for (const item of items) {
        const orcado = Number(item.totalAnual ?? item.value ?? 0);
        const proporcao = totalOrcado > 0 ? orcado / totalOrcado : 0;
        const realizado = totalRealizado * proporcao;
        const saldo = orcado - realizado;
        const pct = orcado > 0 ? (realizado / orcado) * 100 : 0;

        lines.push({
          itemNome: item.item || item.itemNome || '—',
          codigoCentroCusto: cc.code,
          categoria: item.category || item.categoria || '—',
          orcadoAcumulado: orcado,
          realizadoAcumulado: Math.round(realizado * 100) / 100,
          saldo: Math.round(saldo * 100) / 100,
          pctConsumido: Math.round(pct * 10) / 10,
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
router.get('/payments', async (req: AuthenticatedRequest, res: Response) => {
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
      where.costCenterId = costCenterId;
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
router.get('/top-items', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const requests = await prisma.paymentRequest.groupBy({
      by: ['item', 'itemCategory'],
      where: {
        status: { notIn: ['DRAFT', 'CANCELED'] },
        dueDate: { gte: startDate, lt: endDate },
        item: { not: null },
      },
      _sum: { grossAmount: true },
      _count: true,
      orderBy: { _sum: { grossAmount: 'desc' } },
      take: 20,
    });

    const data = requests.map((r) => ({
      itemNome: r.item || '—',
      categoria: r.itemCategory || '—',
      orcadoAcumulado: 0,
      realizadoAcumulado: Number(r._sum.grossAmount ?? 0),
      desvioR: Number(r._sum.grossAmount ?? 0),
      desvioPct: 100,
    }));

    return res.json({ success: true, data });
  } catch (error) {
    logger.error('Erro ao buscar top items:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar top items' });
  }
});

// GET /api/budget/top-suppliers
router.get('/top-suppliers', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const requests = await prisma.paymentRequest.groupBy({
      by: ['supplierName', 'supplierCnpj', 'itemCategory'],
      where: {
        status: { notIn: ['DRAFT', 'CANCELED'] },
        dueDate: { gte: startDate, lt: endDate },
        supplierName: { not: null },
      },
      _sum: { grossAmount: true },
      _count: true,
      orderBy: { _sum: { grossAmount: 'desc' } },
      take: 20,
    });

    const data = requests.map((r) => ({
      supplierName: r.supplierName || '—',
      supplierCnpj: r.supplierCnpj,
      category: r.itemCategory,
      valorTotal: Number(r._sum.grossAmount ?? 0),
      numeroPagamentos: r._count,
      ultimoPagamento: null,
    }));

    return res.json({ success: true, data });
  } catch (error) {
    logger.error('Erro ao buscar top fornecedores:', error);
    return res.status(500).json({ success: false, message: 'Erro interno ao buscar top fornecedores' });
  }
});

// GET /api/budget/alerts
router.get('/alerts', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const alerts = await prisma.budgetAlert.findMany({
      where: {
        createdAt: { gte: startDate, lt: endDate },
      },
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
router.patch('/alerts/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const userId = req.user?.id ?? null;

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
router.get('/department-stats', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year + 1, 0, 1);

    const departments = await prisma.department.findMany({
      where: { isActive: true },
      select: { id: true, name: true, description: true },
    });

    const costCenters = await prisma.costCenter.findMany({
      where: { budgetYear: year },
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
          status: { notIn: ['DRAFT', 'CANCELED'] },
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

      const paid = statuses['PAID'] || { count: 0, amount: 0 };
      const closed = statuses['CLOSED'] || { count: 0, amount: 0 };
      const scheduled = statuses['SCHEDULED'] || { count: 0, amount: 0 };
      const awaitingScheduling = statuses['AWAITING_SCHEDULING'] || { count: 0, amount: 0 };
      const canceled = statuses['CANCELED'] || { count: 0, amount: 0 };
      const submitted = statuses['SUBMITTED'] || { count: 0, amount: 0 };
      const compliancePending = statuses['COMPLIANCE_PENDING'] || { count: 0, amount: 0 };
      const budgetApproved = statuses['BUDGET_APPROVED'] || { count: 0, amount: 0 };

      const cardExpenses = (methods['CREDIT_CARD'] || { count: 0, amount: 0 });
      const pixExpenses = (methods['PIX'] || { count: 0, amount: 0 });
      const boletoExpenses = (methods['BOLETO'] || { count: 0, amount: 0 });
      const tedExpenses = (methods['TED'] || { count: 0, amount: 0 });

      const totalRequests = Object.values(statuses).reduce((s, v) => s + v.count, 0);
      const totalAmount = Object.values(statuses).reduce((s, v) => s + v.amount, 0);

      return {
        departmentId: dept.id,
        departmentName: dept.name,
        description: dept.description,
        budget: balance,
        summary: {
          totalRequests,
          totalAmount,
          pago: { count: paid.count + closed.count, amount: paid.amount + closed.amount },
          programado: { count: scheduled.count + awaitingScheduling.count, amount: scheduled.amount + awaitingScheduling.amount },
          emAprovacao: { count: submitted.count + compliancePending.count + budgetApproved.count, amount: submitted.amount + compliancePending.amount + budgetApproved.amount },
          cancelado: canceled,
        },
        byMethod: {
          cartao: cardExpenses,
          pix: pixExpenses,
          boleto: boletoExpenses,
          ted: tedExpenses,
        },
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
