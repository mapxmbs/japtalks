import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
import { randomBytes } from 'crypto';
import { logger } from '../../utils/logger';
import { isJapStationTableMissingError, warnJapStationSchemaMissing } from '../../utils/japstationDb';

const router = Router();

// GET /api/japstation/reports/share/:token — rota pública (sem auth)
router.get('/share/:token', async (_req: AuthRequest, res: Response) => {
  try {
    const token = _req.params['token'];
    if (!token) return res.status(400).json({ success: false, message: 'token obrigatório' });
    const link = await prisma.japShareLink.findUnique({
      where: { token },
    });
    if (!link || link.expiresAt < new Date()) {
      return res.status(404).json({ success: false, message: 'Link inválido ou expirado' });
    }
    if (link.tipo === 'executive') {
      const projects = await prisma.japProject.findMany({
        where: { status: { not: 'CANCELADO' } },
        include: {
          pm: { select: { name: true } },
          _count: { select: { tarefas: true, milestones: true } },
        },
      });
      const totalTasks = await prisma.japTask.count({
        where: { projeto: { status: { not: 'CANCELADO' } } },
      });
      const completedTasks = await prisma.japTask.count({
        where: { status: 'CONCLUIDA', projeto: { status: { not: 'CANCELADO' } } },
      });
      return res.json({
        success: true,
        data: {
          projects,
          totalTasks,
          completedTasks,
          progressPercent: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
        },
      });
    }
    if (link.tipo === 'project' && link.refId) {
      const project = await prisma.japProject.findUnique({
        where: { id: link.refId },
        include: {
          pm: { select: { name: true } },
          milestones: { orderBy: { ordem: 'asc' } },
          tarefas: {
            include: {
              responsavel: { select: { name: true } },
              milestone: { select: { nome: true } },
            },
          },
        },
      });
      if (!project) {
        return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
      }
      return res.json({ success: true, data: project });
    }
    return res.status(404).json({ success: false, message: 'Recurso não encontrado' });
  } catch (e: any) {
    logger.error('JapStation report share', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao carregar relatório' });
  }
});

router.use(authenticateToken);
router.use(requireJapStationAccess);

// GET /api/japstation/reports/executive — dados do dashboard executivo
router.get('/executive', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const accessibleIds = isAdmin
      ? undefined
      : (await prisma.japProjectMember.findMany({ where: { userId }, select: { projetoId: true } })).map(m => m.projetoId);

    const projects = await prisma.japProject.findMany({
      where: {
        status: { not: 'CANCELADO' },
        ...(accessibleIds ? { id: { in: accessibleIds } } : {}),
      },
      include: {
        pm: { select: { id: true, name: true } },
        _count: { select: { tarefas: true, milestones: true } },
      },
    });
    const projectIdFilter = accessibleIds ? { in: accessibleIds } : undefined;
    const totalTasks = await prisma.japTask.count({
      where: { projeto: { status: { not: 'CANCELADO' }, ...(projectIdFilter ? { id: projectIdFilter } : {}) } },
    });
    const completedTasks = await prisma.japTask.count({
      where: { status: 'CONCLUIDA', projeto: { status: { not: 'CANCELADO' }, ...(projectIdFilter ? { id: projectIdFilter } : {}) } },
    });
    const progressPercent = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const tarefasEntreguesNoMes = await prisma.japTask.count({
      where: {
        status: 'CONCLUIDA',
        projeto: { status: { not: 'CANCELADO' }, ...(projectIdFilter ? { id: projectIdFilter } : {}) },
        atualizadoEm: { gte: startOfMonth },
      },
    });
    let projetosNoPrazo = 0;
    let projetosAtrasados = 0;
    const projectsWithMeta = await Promise.all(
      projects.map(async (p) => {
        const concluidas = await prisma.japTask.count({
          where: { projetoId: p.id, status: 'CONCLUIDA' },
        });
        const total = p._count.tarefas || 1;
        const progress = Math.round((concluidas / total) * 100);
        const prazo = p.dataTerminoPlanejada ?? p.prazoHard;
        let diasRestantes: number | null = null;
        if (prazo) {
          const diff = Math.ceil((prazo.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
          diasRestantes = diff;
          if (p.status === 'MONITORAMENTO_MELHORIAS') {
            // no-op
          } else if (diasRestantes < 0) projetosAtrasados++;
          else projetosNoPrazo++;
        }
        return { ...p, progress, diasRestantes };
      })
    );
    return res.json({
      success: true,
      data: {
        projetosAtivos: projectsWithMeta.filter((p) => p.status !== 'CANCELADO' && p.status !== 'MONITORAMENTO_MELHORIAS').length,
        progressPercent,
        projetosNoPrazo,
        projetosAtrasados,
        tarefasEntreguesNoMes,
        projects: projectsWithMeta,
        totalTasks,
        completedTasks,
      },
    });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/reports/executive');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({
        success: true,
        data: {
          projetosAtivos: 0,
          progressPercent: 0,
          projetosNoPrazo: 0,
          projetosAtrasados: 0,
          tarefasEntreguesNoMes: 0,
          projects: [],
          totalTasks: 0,
          completedTasks: 0,
        },
      });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter dashboard' });
  }
});

// GET /api/japstation/reports/project/:id — relatório do projeto
router.get('/project/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const project = await prisma.japProject.findUnique({
      where: { id },
      include: {
        pm: { select: { name: true } },
        milestones: { orderBy: { ordem: 'asc' } },
        tarefas: {
          include: {
            responsavel: { select: { name: true } },
            milestone: { select: { nome: true } },
          },
        },
      },
    });
    if (!project) {
      return res.status(404).json({ success: false, message: 'Projeto não encontrado' });
    }
    return res.json({ success: true, data: project });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/reports/project/:id');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.status(404).json({ success: false, message: 'JapStation: tabelas não criadas no banco' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter relatório' });
  }
});

// GET /api/japstation/reports/team — desempenho do time (query: period=week|month|3months)
router.get('/team', async (req: AuthRequest, res: Response) => {
  try {
    const period = (req.query['period'] as string) || 'month';
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = isAdmin
      ? (await prisma.japProject.findMany({ select: { id: true } })).map((p) => p.id)
      : (
          await prisma.japProjectMember.findMany({
            where: { userId },
            select: { projetoId: true },
          })
        ).map((m) => m.projetoId);
    const now = new Date();
    const start = new Date(now);
    if (period === 'week') start.setDate(start.getDate() - 7);
    else if (period === '3months') start.setMonth(start.getMonth() - 3);
    else start.setMonth(start.getMonth() - 1);
    const tasks = await prisma.japTask.findMany({
      where: {
        projetoId: { in: projectIds },
        atualizadoEm: { gte: start },
        responsavelId: { not: null },
      },
      include: {
        responsavel: { select: { id: true, name: true } },
      },
    });
    const byUser = new Map<string, { name: string; concluidas: number; noPrazo: number; comAtraso: number; horasEst: number; horasReais: number }>();
    for (const t of tasks) {
      const uid = t.responsavelId ?? 'unassigned';
      const name = t.responsavel?.name ?? 'Sem responsável';
      if (!byUser.has(uid)) {
        byUser.set(uid, { name, concluidas: 0, noPrazo: 0, comAtraso: 0, horasEst: 0, horasReais: 0 });
      }
      const rec = byUser.get(uid)!;
      rec.horasEst += t.estimativaHoras ?? 0;
      rec.horasReais += t.horasRealizadas ?? 0;
      if (t.status === 'CONCLUIDA') {
        rec.concluidas++;
        const prazo = t.prazo?.getTime() ?? 0;
        const atualizado = t.atualizadoEm.getTime();
        if (prazo && atualizado <= prazo) rec.noPrazo++;
        else if (prazo && atualizado > prazo) rec.comAtraso++;
      }
    }
    const data = Array.from(byUser.entries()).map(([uid, v]) => {
      const totalEntregues = v.concluidas;
      const pontualidade = totalEntregues > 0 ? Math.round((v.noPrazo / totalEntregues) * 100) : 100;
      return {
        userId: uid,
        ...v,
        horasEst: Math.round(v.horasEst * 10) / 10,
        horasReais: Math.round((v.horasReais || 0) * 10) / 10,
        pontualidade,
      };
    });
    return res.json({ success: true, data, period });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/reports/team');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, data: [], period: (req.query['period'] as string) || 'month' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter desempenho' });
  }
});

// POST /api/japstation/reports/share-link — gerar link somente leitura
router.post('/share-link', async (req: AuthRequest, res: Response) => {
  try {
    const { tipo, refId, expiresInDays } = req.body as {
      tipo: string;
      refId?: string;
      expiresInDays?: number;
    };
    if (!tipo) {
      return res.status(400).json({ success: false, message: 'tipo é obrigatório' });
    }
    const token = randomBytes(24).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (expiresInDays ?? 7));
    const link = await prisma.japShareLink.create({
      data: { token, tipo, refId: refId ?? '', expiresAt },
    });
    return res.status(201).json({
      success: true,
      data: {
        token: link.token,
        url: `/api/japstation/reports/share/${link.token}`,
        expiresAt: link.expiresAt,
      },
    });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('POST /japstation/reports/share-link');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.status(503).json({
        success: false,
        message: 'JapStation: crie as tabelas no banco (prisma db push) antes de gerar links.',
      });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao gerar link' });
  }
});

export const japStationReportsRoutes = router;
