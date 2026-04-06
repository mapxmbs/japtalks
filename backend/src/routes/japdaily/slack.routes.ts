import { Router, Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import {
  notifyUser,
  sendApprovalRequest,
  notifyApprovalResult,
  sendDirectToSlackId,
} from '../../services/japdaily/slackService';

const router = Router();

// ── POST /notify — enviar notificação para um usuário ─────────────────────

router.post('/notify', authenticateToken, requireModuleAccess('japdaily'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId, text, messageType } = req.body;
    if (!userId || !text) {
      res.status(400).json({ success: false, message: 'userId e text são obrigatórios' });
      return;
    }
    const ok = await notifyUser(userId, messageType ?? 'MANUAL', text);
    res.json({ success: ok, message: ok ? 'Notificação enviada' : 'Falha ao enviar (usuário sem Slack ou notificações desativadas)' });
  } catch (err: any) {
    logger.error('[Slack/notify]', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /notify-direct — enviar direto por Slack ID (admin/test) ─────────

router.post('/notify-direct', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Apenas admins podem usar envio direto' });
      return;
    }
    const { slackUserId, text } = req.body;
    if (!slackUserId || !text) {
      res.status(400).json({ success: false, message: 'slackUserId e text são obrigatórios' });
      return;
    }
    const ok = await sendDirectToSlackId(slackUserId, text);
    res.json({ success: ok });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /authorize — criar pedido de aprovação interativo ────────────────

router.post('/authorize', authenticateToken, requireModuleAccess('japdaily'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { taskId } = req.body;
    if (!taskId) {
      res.status(400).json({ success: false, message: 'taskId é obrigatório' });
      return;
    }

    const task = await prisma.dailyTask.findUnique({
      where: { id: taskId },
      include: {
        assignedTo: { select: { id: true, name: true } },
        area: { select: { managerId: true } },
      },
    });
    if (!task) {
      res.status(404).json({ success: false, message: 'Tarefa não encontrada' });
      return;
    }
    if (!task.area?.managerId) {
      res.status(400).json({ success: false, message: 'Área sem gestor definido' });
      return;
    }

    const ok = await sendApprovalRequest(
      {
        id: task.id,
        title: task.title,
        assignedToId: task.assignedToId!,
        assignedToName: task.assignedTo?.name ?? '—',
        conclusionText: task.conclusionText || undefined,
      },
      task.area.managerId,
    );
    res.json({ success: ok, message: ok ? 'Pedido de aprovação enviado ao gestor via Slack' : 'Falha ao enviar' });
  } catch (err: any) {
    logger.error('[Slack/authorize]', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /webhook — receber respostas interativas do Slack ────────────────

router.post('/webhook', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawPayload = req.body?.payload;
    if (!rawPayload) {
      res.status(400).json({ success: false, message: 'Payload ausente' });
      return;
    }
    const payload = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
    const { type, actions, user: slackUser } = payload;

    if (type !== 'block_actions' || !actions?.length) {
      res.json({ success: true });
      return;
    }

    const action = actions[0];
    const actionId = action.action_id;
    const value = JSON.parse(action.value || '{}');
    const { authReqId, taskId } = value;

    if (!authReqId || !taskId) {
      res.json({ success: true });
      return;
    }

    const authReq = await (prisma as any).authorizationRequest.findUnique({ where: { id: authReqId } });
    if (!authReq || authReq.status !== 'PENDENTE') {
      res.json({ success: true, message: 'Já processado' });
      return;
    }

    const approver = await prisma.user.findFirst({
      where: { slackUserId: slackUser?.id },
      select: { id: true, name: true },
    });
    if (!approver) {
      logger.warn('[Slack/webhook] Usuário Slack não encontrado no JapHub', { slackUserId: slackUser?.id });
      res.json({ success: false });
      return;
    }

    const task = await prisma.dailyTask.findUnique({ where: { id: taskId }, select: { assignedToId: true, title: true } });
    if (!task) {
      res.json({ success: false });
      return;
    }

    if (actionId === 'approve_task') {
      await prisma.$transaction([
        (prisma as any).authorizationRequest.update({
          where: { id: authReqId },
          data: { status: 'APROVADO', decidedAt: new Date() },
        }),
        prisma.dailyTask.update({
          where: { id: taskId },
          data: { status: 'CONCLUIDA', completedAt: new Date() },
        }),
      ]);

      if (task.assignedToId) {
        await notifyApprovalResult(task.assignedToId, task.title, true, approver.name);
      }
      logger.info('[Slack/webhook] Tarefa aprovada via Slack', { taskId, approver: approver.name });
    } else if (actionId === 'return_task') {
      await prisma.$transaction([
        (prisma as any).authorizationRequest.update({
          where: { id: authReqId },
          data: { status: 'RECUSADO', decidedAt: new Date() },
        }),
        prisma.dailyTask.update({
          where: { id: taskId },
          data: { status: 'EM_ANDAMENTO' },
        }),
      ]);

      if (task.assignedToId) {
        await notifyApprovalResult(task.assignedToId, task.title, false, approver.name);
      }
      logger.info('[Slack/webhook] Tarefa devolvida via Slack', { taskId, approver: approver.name });
    }

    res.json({ success: true });
  } catch (err: any) {
    logger.error('[Slack/webhook] erro', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
