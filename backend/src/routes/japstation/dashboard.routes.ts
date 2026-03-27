import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
import { logger } from '../../utils/logger';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

async function getProjectIdsForUser(userId: string, isAdmin: boolean): Promise<string[]> {
  if (isAdmin) {
    const projects = await prisma.japProject.findMany({ select: { id: true } });
    return projects.map((p) => p.id);
  }
  const projects = await prisma.japProject.findMany({
    where: {
      OR: [{ pmId: userId }, { membros: { some: { userId } } }],
    },
    select: { id: true },
  });
  return projects.map((p) => p.id);
}

// GET /api/japstation/dashboard
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const projectIds = await getProjectIdsForUser(userId, isAdmin);
    // #region agent log
    fetch('http://127.0.0.1:7773/ingest/de758d4a-329f-432a-814a-c79f616a38f6',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'19b26c'},body:JSON.stringify({sessionId:'19b26c',location:'dashboard.routes.ts:GET/',message:'dashboard',data:{userId,isAdmin,projectIdsCount:projectIds.length},timestamp:Date.now(),hypothesisId:'H3'})}).catch(()=>{});
    // #endregion

    if (projectIds.length === 0) {
      return res.json({
        success: true,
        data: {
          cards: {
            projetosAtivos: 0,
            projetosAtrasados: 0,
            tarefasAbertas: 0,
            prazosVencidos: 0,
            tarefasBloqueadas: 0,
            membrosSobrecarregados: 0,
            marcosProximos: 0,
            projetosQueParticipo: 0,
          },
          projetosEmRisco: [],
          feedAtividade: [],
          proximosMarcos: [],
        },
      });
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const in14Days = new Date(todayStart);
    in14Days.setDate(in14Days.getDate() + 14);

    const [
      projetosAtivos,
      projetosAtrasados,
      tarefasAbertas,
      prazosVencidos,
      tarefasBloqueadas,
      taskCountsByUser,
      marcosProximosCount,
      projetosEmRisco,
      feedAtividade,
      proximosMarcos,
    ] = await Promise.all([
      prisma.japProject.count({
        where: {
          id: { in: projectIds },
          status: { notIn: ['CANCELADO', 'MONITORAMENTO_MELHORIAS'] },
        },
      }),
      prisma.japProject.count({
        where: {
          id: { in: projectIds },
          status: { notIn: ['CANCELADO', 'MONITORAMENTO_MELHORIAS'] },
          OR: [
            { prazoHard: { lt: now } },
            { dataTerminoPlanejada: { lt: todayStart } },
          ],
        },
      }),
      prisma.japTask.count({
        where: {
          projetoId: { in: projectIds },
          status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
        },
      }),
      prisma.japTask.count({
        where: {
          projetoId: { in: projectIds },
          prazo: { lt: now },
          status: { not: 'CONCLUIDA' },
        },
      }),
      prisma.japTask.count({
        where: {
          projetoId: { in: projectIds },
          status: 'BLOQUEADA',
        },
      }),
      prisma.japTask.groupBy({
        by: ['responsavelId'],
        where: {
          projetoId: { in: projectIds },
          status: { in: ['NAO_INICIADA', 'EM_ANDAMENTO', 'EM_REVISAO', 'BLOQUEADA'] },
        },
        _count: true,
      }),
      prisma.japMilestone.count({
        where: {
          projetoId: { in: projectIds },
          dataFim: { gte: todayStart, lte: in14Days },
          status: { not: 'CONCLUIDO' },
        },
      }),
      prisma.japProject.findMany({
        where: {
          id: { in: projectIds },
          status: { notIn: ['CANCELADO', 'MONITORAMENTO_MELHORIAS'] },
          OR: [
            { saude: 'EM_RISCO' },
            { AND: [{ dataTerminoPlanejada: { lt: todayStart } }] },
            { AND: [{ prazoHard: { lt: now } }] },
          ],
        },
        include: {
          pm: { select: { id: true, name: true, email: true } },
          _count: { select: { tarefas: true } },
        },
        orderBy: { atualizadoEm: 'desc' },
        take: 5,
      }),
      prisma.japActivityLog.findMany({
        where: { projetoId: { in: projectIds } },
        include: { autor: { select: { id: true, name: true, email: true } } },
        orderBy: { criadoEm: 'desc' },
        take: 20,
      }),
      prisma.japMilestone.findMany({
        where: {
          projetoId: { in: projectIds },
          dataFim: { gte: todayStart, lte: in14Days },
        },
        include: {
          projeto: { select: { id: true, nome: true, codigoInterno: true } },
          _count: { select: { tarefas: true } },
        },
        orderBy: { dataFim: 'asc' },
      }),
    ]);

    const SOBRECARGA_THRESHOLD = 5;
    const membrosSobrecarregados = taskCountsByUser.filter(
      (t) => t.responsavelId && t._count >= SOBRECARGA_THRESHOLD
    ).length;

    type MilestoneWithCount = (typeof proximosMarcos)[number];
    const milestonesWithProgress = await Promise.all(
      proximosMarcos.map(async (m: MilestoneWithCount) => {
        const concluidas = await prisma.japTask.count({
          where: { milestoneId: m.id, status: 'CONCLUIDA' },
        });
        const total = (m as { _count?: { tarefas: number } })._count?.tarefas ?? 0;
        const progress = total > 0 ? Math.round((concluidas / total) * 100) : 0;
        const { _count, ...rest } = m as MilestoneWithCount & { _count?: { tarefas: number } };
        return { ...rest, progress, totalTarefas: total };
      })
    );

    type ProjectWithCount = (typeof projetosEmRisco)[number];
    const projetosEmRiscoComProgresso = await Promise.all(
      projetosEmRisco.map(async (p: ProjectWithCount) => {
        const total = (p as { _count?: { tarefas: number } })._count?.tarefas ?? 0;
        const concluidas = total
          ? await prisma.japTask.count({
              where: { projetoId: p.id, status: 'CONCLUIDA' },
            })
          : 0;
        const progress = total > 0 ? Math.round((concluidas / total) * 100) : 0;
        let motivoRisco = 'Saúde em risco';
        if (p.saude === 'EM_RISCO') motivoRisco = 'Saúde em risco';
        else if (p.prazoHard && p.prazoHard < now) motivoRisco = 'Atrasado';
        else if (p.dataTerminoPlanejada && p.dataTerminoPlanejada < todayStart) motivoRisco = 'Atrasado';
        const { _count, ...rest } = p as ProjectWithCount & { _count?: { tarefas: number } };
        return { ...rest, progress, totalTarefas: total, motivoRisco };
      })
    );

    return res.json({
      success: true,
      data: {
        cards: {
          projetosAtivos,
          projetosAtrasados,
          tarefasAbertas,
          prazosVencidos,
          tarefasBloqueadas,
          membrosSobrecarregados,
          marcosProximos: marcosProximosCount,
          projetosQueParticipo: projectIds.length,
        },
        projetosEmRisco: projetosEmRiscoComProgresso,
        feedAtividade,
        proximosMarcos: milestonesWithProgress,
      },
    });
  } catch (e: any) {
    logger.error('JapStation dashboard', { error: e?.message });
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao carregar dashboard' });
  }
});

export const japStationDashboardRoutes = router;
