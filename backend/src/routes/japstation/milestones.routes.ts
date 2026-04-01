import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
import { validateMilestoneProgression, JapStationRulesError } from '../../services/japstation/rules.service';
import type { JapMilestoneStatus } from '@prisma/client';
import { logActivity } from '../../services/japstation/activityLog.service';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

// PATCH /api/japstation/milestones/:id — atualizar (valida regra sequencial)
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const body = req.body as Record<string, unknown>;
    const milestone = await prisma.japMilestone.findUnique({ where: { id } });
    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Marco não encontrado' });
    }
    const newStatus = body['status'];
    if (newStatus && newStatus !== milestone['status']) {
      await validateMilestoneProgression(id);
    }
    const data: Record<string, unknown> = {};
    const allowed = ['nome', 'ordem', 'paraleloComId', 'dataInicio', 'dataFim', 'status'];
    for (const k of allowed) {
      const v = body[k];
      if (v !== undefined) {
        if (k === 'dataInicio' || k === 'dataFim') {
          data[k] = v ? new Date((v as string).length === 10 ? (v as string) + 'T12:00:00' : (v as string)) : null;
        } else {
          data[k] = v;
        }
      }
    }
    const updated = await prisma.japMilestone.update({
      where: { id },
      data: data as { nome?: string; ordem?: number; paraleloComId?: string | null; dataInicio?: Date | null; dataFim?: Date | null; status?: JapMilestoneStatus },
    });
    const userId = req.user!.id;
    logActivity({
      autorId: userId,
      tipoAcao: newStatus && newStatus !== milestone.status ? 'mudou status' : 'atualizou',
      refTipo: 'milestone',
      refId: id,
      projetoId: milestone.projetoId,
      valorAnterior: { nome: milestone.nome, status: milestone.status, dataFim: milestone.dataFim },
      valorNovo: { ...data },
    });
    return res.json({ success: true, data: updated });
  } catch (e: any) {
    if (e instanceof JapStationRulesError) {
      return res.status(e.statusCode).json({ success: false, message: e.message, code: e.code, details: e.details });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar marco' });
  }
});

// PATCH /api/japstation/milestones/:id/reorder — reordenar (body: { novaOrdem: number })
router.patch('/:id/reorder', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const novaOrdem = (req.body as { novaOrdem?: number })['novaOrdem'];
    if (typeof novaOrdem !== 'number') {
      return res.status(400).json({ success: false, message: 'novaOrdem (número) é obrigatório' });
    }
    const milestone = await prisma.japMilestone.findUnique({ where: { id } });
    if (!milestone) {
      return res.status(404).json({ success: false, message: 'Marco não encontrado' });
    }
    const others = await prisma.japMilestone.findMany({
      where: { projetoId: milestone.projetoId, id: { not: id } },
      orderBy: { ordem: 'asc' },
    });
    const newOrder = [...others.map((m) => m.id)];
    newOrder.splice(novaOrdem - 1, 0, id);
    await prisma.$transaction(
      newOrder.map((mid, i) =>
        prisma.japMilestone.update({ where: { id: mid }, data: { ordem: i + 1 } })
      )
    );
    const updated = await prisma.japMilestone.findUnique({ where: { id } });
    return res.json({ success: true, data: updated });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao reordenar' });
  }
});

// POST /api/japstation/milestones/:id/reopen — reabrir (exige justificativa no body)
router.post('/:id/reopen', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const justificativa = (req.body as { justificativa?: string })['justificativa'];
    if (!justificativa || typeof justificativa !== 'string' || !justificativa.trim()) {
      return res.status(400).json({ success: false, message: 'justificativa é obrigatória' });
    }
    const milestone = await prisma.japMilestone.findUnique({ where: { id }, select: { status: true, projetoId: true, nome: true } });
    const updated = await prisma.japMilestone.update({
      where: { id },
      data: { status: 'EM_ANDAMENTO' as JapMilestoneStatus },
    });
    const userId = req.user!.id;
    logActivity({
      autorId: userId,
      tipoAcao: 'reabriu',
      refTipo: 'milestone',
      refId: id,
      projetoId: milestone?.projetoId ?? null,
      valorAnterior: milestone ? { status: milestone.status } : null,
      valorNovo: { status: 'EM_ANDAMENTO', nome: milestone?.nome },
    });
    return res.json({ success: true, data: updated });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Marco não encontrado' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao reabrir marco' });
  }
});

export const japStationMilestonesRoutes = router;
