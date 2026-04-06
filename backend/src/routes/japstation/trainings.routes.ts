import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

const VALID_STATUSES = ['AGENDADO', 'REALIZADO', 'CANCELADO'] as const;
type TrainingStatus = (typeof VALID_STATUSES)[number];

const blockSelect = {
  id: true,
  titulo: true,
  descricao: true,
  ministranteNome: true,
  dataInicio: true,
  dataFim: true,
  linkGravacao: true,
  gruposConvidados: true,
  lojas: true,
  status: true,
  criadoPorId: true,
  criadoEm: true,
  atualizadoEm: true,
  criadoPor: { select: { id: true, name: true, email: true, picture: true } },
  participantes: {
    select: {
      blocoId: true,
      userId: true,
      presente: true,
      convidadoEm: true,
      user: { select: { id: true, name: true, email: true, picture: true } },
    },
  },
};

function formatBlock(b: any) {
  return {
    id: b.id,
    titulo: b.titulo,
    descricao: b.descricao,
    ministranteNome: b.ministranteNome,
    dataInicio: b.dataInicio?.toISOString?.() ?? b.dataInicio,
    dataFim: b.dataFim?.toISOString?.() ?? b.dataFim ?? null,
    linkGravacao: b.linkGravacao,
    gruposConvidados: b.gruposConvidados ?? [],
    lojas: b.lojas ?? [],
    status: b.status,
    criadoPorNome: b.criadoPor?.name ?? 'Desconhecido',
    criadoPorId: b.criadoPorId,
    criadoEm: b.criadoEm?.toISOString?.() ?? b.criadoEm,
    atualizadoEm: b.atualizadoEm?.toISOString?.() ?? b.atualizadoEm,
    participantes: (b.participantes ?? []).map((p: any) => ({
      userId: p.userId,
      name: p.user?.name ?? 'Sem nome',
      email: p.user?.email ?? null,
      presente: p.presente,
      convidadoEm: p.convidadoEm?.toISOString?.() ?? p.convidadoEm,
    })),
  };
}

// ─── Static routes MUST come before /:id ───────────────────────────

// GET /api/japstation/trainings/engagement
router.get('/engagement', async (_req: AuthRequest, res: Response) => {
  try {
    const blocks = await prisma.japTrainingBlock.findMany({
      select: {
        id: true,
        status: true,
        gruposConvidados: true,
        lojas: true,
        participantes: {
          select: { userId: true, presente: true, user: { select: { id: true, name: true, picture: true } } },
        },
      },
    });

    const realizados = blocks.filter((b: any) => b.status === 'REALIZADO');
    const treinadosSet = new Set<string>();
    const porUsuario: Record<string, { name: string; presencas: number; faltas: number; convites: number }> = {};
    const porLoja: Record<string, { presencas: number; convites: number }> = {};
    const porGrupo: Record<string, { presencas: number; convites: number }> = {};

    for (const b of realizados) {
      for (const p of b.participantes) {
        if (!porUsuario[p.userId]) {
          porUsuario[p.userId] = { name: p.user?.name ?? 'Sem nome', presencas: 0, faltas: 0, convites: 0 };
        }
        const entry = porUsuario[p.userId]!;
        entry.convites += 1;
        if (p.presente === true) {
          entry.presencas += 1;
          treinadosSet.add(p.userId);
        } else if (p.presente === false) {
          entry.faltas += 1;
        }
      }

      const presentes = b.participantes.filter((p: any) => p.presente === true).length;
      const convites = b.participantes.length;

      for (const loja of (Array.isArray(b.lojas) ? b.lojas : []) as string[]) {
        if (!porLoja[loja]) porLoja[loja] = { presencas: 0, convites: 0 };
        porLoja[loja].presencas += presentes;
        porLoja[loja].convites += convites;
      }

      for (const grupo of (Array.isArray(b.gruposConvidados) ? b.gruposConvidados : []) as string[]) {
        if (!porGrupo[grupo]) porGrupo[grupo] = { presencas: 0, convites: 0 };
        porGrupo[grupo].presencas += presentes;
        porGrupo[grupo].convites += convites;
      }
    }

    let somaTaxa = 0;
    let nTaxa = 0;
    for (const b of realizados) {
      const marcados = b.participantes.filter((p: any) => p.presente !== null);
      if (marcados.length === 0) continue;
      somaTaxa += marcados.filter((p: any) => p.presente).length / marcados.length;
      nTaxa += 1;
    }

    return res.json({
      success: true,
      data: {
        kpis: {
          usuariosTreinados: treinadosSet.size,
          taxaMediaPresenca: nTaxa ? Math.round((somaTaxa / nTaxa) * 100) : 0,
          totalBlocosAtivos: blocks.filter((b: any) => b.status === 'AGENDADO').length,
          totalRealizados: realizados.length,
        },
        topParticipantes: Object.entries(porUsuario)
          .filter(([, v]) => v.presencas > 0)
          .map(([userId, v]) => ({ userId, name: v.name, presencas: v.presencas, convites: v.convites }))
          .sort((a, b) => b.presencas - a.presencas)
          .slice(0, 10),
        topFaltosos: Object.entries(porUsuario)
          .filter(([, v]) => v.faltas > 0)
          .map(([userId, v]) => ({ userId, name: v.name, faltas: v.faltas, convites: v.convites }))
          .sort((a, b) => b.faltas - a.faltas)
          .slice(0, 10),
        topLojas: Object.entries(porLoja)
          .map(([name, v]) => ({ name, ...v }))
          .sort((a, b) => b.presencas - a.presencas),
        topGrupos: Object.entries(porGrupo)
          .map(([name, v]) => ({ name, ...v }))
          .sort((a, b) => b.presencas - a.presencas),
      },
    });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message ?? 'Erro ao calcular engajamento' });
  }
});

// GET /api/japstation/trainings/users — diretório de usuários JAPHub para seletor
router.get('/users', async (_req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, picture: true },
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: users });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// ─── Listing ────────────────────────────────────────────────────────

// GET /api/japstation/trainings
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, q } = req.query;
    const where: any = {};
    if (status && VALID_STATUSES.includes(status as TrainingStatus)) {
      where.status = status;
    }
    if (q && typeof q === 'string' && q.trim()) {
      const search = q.trim();
      where.OR = [
        { titulo: { contains: search, mode: 'insensitive' } },
        { descricao: { contains: search, mode: 'insensitive' } },
        { ministranteNome: { contains: search, mode: 'insensitive' } },
      ];
    }
    const blocks = await prisma.japTrainingBlock.findMany({
      where,
      select: blockSelect,
      orderBy: { dataInicio: 'desc' },
    });
    return res.json({ success: true, data: blocks.map(formatBlock) });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message ?? 'Erro ao listar treinamentos' });
  }
});

// ─── Dynamic :id routes ─────────────────────────────────────────────

// GET /api/japstation/trainings/:id
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const block = await prisma.japTrainingBlock.findUnique({
      where: { id: req.params['id']! },
      select: blockSelect,
    });
    if (!block) return res.status(404).json({ success: false, message: 'Treinamento não encontrado' });
    return res.json({ success: true, data: formatBlock(block) });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// POST /api/japstation/trainings
router.post('/', async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });

  const { titulo, descricao, ministranteNome, dataInicio, dataFim, linkGravacao, gruposConvidados, lojas, status, participantUserIds } = req.body;

  if (!titulo?.trim()) return res.status(400).json({ success: false, message: 'Título obrigatório' });
  if (!dataInicio) return res.status(400).json({ success: false, message: 'Data de início obrigatória' });

  const blockStatus: TrainingStatus = VALID_STATUSES.includes(status) ? status : 'AGENDADO';

  try {
    const block = await prisma.japTrainingBlock.create({
      data: {
        titulo: titulo.trim(),
        descricao: (descricao ?? '').trim(),
        ministranteNome: (ministranteNome ?? '').trim(),
        dataInicio: new Date(dataInicio),
        dataFim: dataFim ? new Date(dataFim) : null,
        linkGravacao: (linkGravacao ?? '').trim(),
        gruposConvidados: Array.isArray(gruposConvidados) ? gruposConvidados : [],
        lojas: Array.isArray(lojas) ? lojas : [],
        status: blockStatus,
        criadoPorId: userId,
        participantes: {
          create: Array.isArray(participantUserIds)
            ? participantUserIds.map((uid: string) => ({ userId: uid }))
            : [],
        },
      },
      select: blockSelect,
    });
    return res.status(201).json({ success: true, data: formatBlock(block) });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message ?? 'Erro ao criar treinamento' });
  }
});

// PATCH /api/japstation/trainings/:id
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const blockId = req.params['id']!;
  const { titulo, descricao, ministranteNome, dataInicio, dataFim, linkGravacao, gruposConvidados, lojas, status, addParticipantUserIds, removeParticipantUserIds } = req.body;

  try {
    const existing = await prisma.japTrainingBlock.findUnique({ where: { id: blockId } });
    if (!existing) return res.status(404).json({ success: false, message: 'Treinamento não encontrado' });

    const data: any = {};
    if (titulo !== undefined) data.titulo = titulo.trim();
    if (descricao !== undefined) data.descricao = descricao.trim();
    if (ministranteNome !== undefined) data.ministranteNome = ministranteNome.trim();
    if (dataInicio !== undefined) data.dataInicio = new Date(dataInicio);
    if (dataFim !== undefined) data.dataFim = dataFim ? new Date(dataFim) : null;
    if (linkGravacao !== undefined) data.linkGravacao = linkGravacao.trim();
    if (gruposConvidados !== undefined) data.gruposConvidados = Array.isArray(gruposConvidados) ? gruposConvidados : [];
    if (lojas !== undefined) data.lojas = Array.isArray(lojas) ? lojas : [];
    if (status !== undefined && VALID_STATUSES.includes(status)) data.status = status;

    await prisma.japTrainingBlock.update({ where: { id: blockId }, data });

    if (Array.isArray(removeParticipantUserIds) && removeParticipantUserIds.length > 0) {
      await prisma.japTrainingParticipant.deleteMany({
        where: { blocoId: blockId, userId: { in: removeParticipantUserIds } },
      });
    }

    if (Array.isArray(addParticipantUserIds) && addParticipantUserIds.length > 0) {
      for (const uid of addParticipantUserIds) {
        await prisma.japTrainingParticipant.upsert({
          where: { blocoId_userId: { blocoId: blockId, userId: uid } },
          create: { blocoId: blockId, userId: uid },
          update: {},
        });
      }
    }

    const updated = await prisma.japTrainingBlock.findUnique({ where: { id: blockId }, select: blockSelect });
    return res.json({ success: true, data: updated ? formatBlock(updated) : null });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message ?? 'Erro ao atualizar treinamento' });
  }
});

// DELETE /api/japstation/trainings/:id
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const blockId = req.params['id']!;
  try {
    const existing = await prisma.japTrainingBlock.findUnique({ where: { id: blockId } });
    if (!existing) return res.status(404).json({ success: false, message: 'Treinamento não encontrado' });
    await prisma.japTrainingBlock.delete({ where: { id: blockId } });
    return res.json({ success: true, message: 'Treinamento removido' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message ?? 'Erro ao excluir treinamento' });
  }
});

// PATCH /api/japstation/trainings/:id/participants/:userId/presence
router.patch('/:id/participants/:userId/presence', async (req: AuthRequest, res: Response) => {
  const { id: blockId, userId } = req.params;
  const { presente } = req.body;

  if (!blockId || !userId) return res.status(400).json({ success: false, message: 'Parâmetros inválidos' });

  try {
    const participant = await prisma.japTrainingParticipant.findUnique({
      where: { blocoId_userId: { blocoId: blockId, userId } },
    });
    if (!participant) return res.status(404).json({ success: false, message: 'Participante não encontrado neste bloco' });

    const updated = await prisma.japTrainingParticipant.update({
      where: { blocoId_userId: { blocoId: blockId, userId } },
      data: { presente: presente === null ? null : Boolean(presente) },
    });
    return res.json({ success: true, data: { userId: updated.userId, presente: updated.presente } });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

export const japStationTrainingsRoutes = router;
