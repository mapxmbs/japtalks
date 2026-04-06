import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

const SETTING_KEY = 'slack_org_bot_token';

async function getBotToken(): Promise<string | null> {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: SETTING_KEY } });
    const token = (setting?.value as { token?: string } | null)?.token;
    if (!token) {
      const integration = await prisma.formIntegration.findFirst({
        where: { type: 'slack', isActive: true },
        select: { config: true },
      });
      return (integration?.config as any)?.botToken ?? null;
    }
    return token;
  } catch {
    return null;
  }
}

async function postMessage(
  botToken: string,
  channel: string,
  text: string,
  blocks?: object[],
  attachments?: object[],
): Promise<boolean> {
  const body: Record<string, unknown> = { channel, text };
  if (blocks?.length) body['blocks'] = blocks;
  if (attachments?.length) body['attachments'] = attachments;

  try {
    const res = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST',
      headers: { Authorization: `Bearer ${botToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const result = (await res.json()) as { ok: boolean; error?: string };
    if (!result.ok) {
      logger.warn('[JapDailySlack] postMessage falhou', { channel, error: result.error });
      return false;
    }
    return true;
  } catch (err: any) {
    logger.warn('[JapDailySlack] erro de rede', { channel, error: err.message });
    return false;
  }
}

async function logNotification(
  channel: string,
  recipientId: string | null,
  messageType: string,
  payload: object,
  success: boolean,
) {
  try {
    await (prisma as any).slackNotification.create({
      data: { channel, recipientId, messageType, payload, success },
    });
  } catch (err: any) {
    logger.warn('[JapDailySlack] falha ao logar notificação', { error: err.message });
  }
}

// ── Notificação genérica para um usuário JapHub ────────────────────────────

export async function notifyUser(
  userId: string,
  messageType: string,
  text: string,
  blocks?: object[],
): Promise<boolean> {
  const botToken = await getBotToken();
  if (!botToken) return false;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { slackUserId: true, slackNotify: true, email: true },
  });
  if (!user?.slackNotify) return false;

  let slackId = user.slackUserId;
  if (!slackId && user.email) {
    slackId = await lookupAndSave(botToken, userId, user.email);
  }
  if (!slackId) return false;

  const ok = await postMessage(botToken, slackId, text, blocks);
  await logNotification(slackId, userId, messageType, { text }, ok);
  return ok;
}

async function lookupAndSave(botToken: string, userId: string, email: string): Promise<string | null> {
  try {
    const url = `https://slack.com/api/users.lookupByEmail?email=${encodeURIComponent(email)}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${botToken}` } });
    const result = (await res.json()) as { ok: boolean; user?: { id: string } };
    if (!result.ok || !result.user) return null;
    const slackId = result.user.id;
    await prisma.user.update({ where: { id: userId }, data: { slackUserId: slackId } });
    return slackId;
  } catch {
    return null;
  }
}

// ── Notificações específicas do JapDaily ────────────────────────────────────

export async function notifyTaskAssigned(task: {
  id: string;
  title: string;
  priority: string;
  dueDate: Date | null;
  assignedToId: string | null;
  createdById: string;
}) {
  if (!task.assignedToId) return;
  const creator = await prisma.user.findUnique({ where: { id: task.createdById }, select: { name: true } });
  const priority = task.priority === 'URGENTE' ? '🔴 URGENTE' : task.priority === 'ALTA' ? '🟠 Alta' : '';
  const deadline = task.dueDate ? task.dueDate.toLocaleDateString('pt-BR') : 'sem prazo';
  const text = `📋 *Nova tarefa atribuída*\n\n*${task.title}*\n${priority ? priority + ' · ' : ''}Prazo: ${deadline}\nAtribuída por: ${creator?.name ?? 'Sistema'}`;

  await notifyUser(task.assignedToId, 'TASK_ASSIGNED', text);
}

export async function notifyTaskStatusChanged(task: {
  id: string;
  title: string;
  status: string;
  assignedToId: string | null;
  createdById: string;
}, changedByName: string) {
  if (!task.assignedToId) return;

  const statusLabels: Record<string, string> = {
    EM_ANDAMENTO: '▶️ Em Andamento',
    BLOQUEADA: '🚫 Bloqueada',
    AGUARDANDO_APROVACAO: '⏳ Aguardando Aprovação',
    CONCLUIDA: '✅ Concluída',
    CANCELADA: '❌ Cancelada',
    DEVOLVIDA: '↩️ Devolvida',
    REABERTA: '🔄 Reaberta',
  };
  const label = statusLabels[task.status] ?? task.status;
  const text = `📝 *Tarefa atualizada*\n\n*${task.title}*\nNovo status: ${label}\nAlterado por: ${changedByName}`;

  await notifyUser(task.assignedToId, 'TASK_STATUS_CHANGED', text);
}

export async function notifyUrgentTaskStalled(task: {
  id: string;
  title: string;
  assignedToId: string;
}) {
  const text = `🚨 *Tarefa URGENTE sem movimentação há 4h*\n\n*${task.title}*\n\nPor favor, atualize o status ou registre um bloqueio.`;
  await notifyUser(task.assignedToId, 'URGENT_STALLED', text);
}

export async function notifyOverdueTask(task: {
  id: string;
  title: string;
  dueDate: Date;
  assignedToId: string;
}) {
  const text = `⏰ *Lembrete: tarefa vencida*\n\n*${task.title}*\nVenceu em: ${task.dueDate.toLocaleDateString('pt-BR')}\n\nConclua ou atualize o status.`;
  await notifyUser(task.assignedToId, 'OVERDUE_REMINDER', text);
}

export async function notifyLowScoreManager(managerId: string, personName: string, score: number, days: number) {
  const emoji = score < 40 ? '⛔' : '🔴';
  const text = `${emoji} *Alerta de score baixo*\n\n*${personName}* está com score ${score} há ${days} dia(s) seguido(s).\n\nVerifique se há bloqueios ou necessidade de suporte.`;
  await notifyUser(managerId, 'LOW_SCORE_MANAGER', text);
}

export async function notifyLowScoreCOO(cooId: string, personName: string, areaName: string, score: number) {
  const text = `⛔ *Alerta CRÍTICO de score*\n\n*${personName}* (${areaName}) com score ${score} por 2+ dias.\n\nScore abaixo de 40 — requer atenção da diretoria.`;
  await notifyUser(cooId, 'LOW_SCORE_COO', text);
}

export async function notifyBlockedTask(managerId: string, task: { title: string; assignedTo?: string | undefined }) {
  const text = `🚫 *Tarefa bloqueada há 24h+*\n\n*${task.title}*\nResponsável: ${task.assignedTo ?? '—'}\n\nVerifique e desbloqueie se possível.`;
  await notifyUser(managerId, 'BLOCKED_TASK_MANAGER', text);
}

export async function notifyNoDeadline(userId: string, count: number) {
  const text = `⚠️ *Aviso semanal: ${count} tarefa(s) sem prazo*\n\nVocê tem ${count} tarefa(s) abertas sem prazo definido.\n\nDefina prazos para melhorar seu score de produtividade.`;
  await notifyUser(userId, 'NO_DEADLINE_WEEKLY', text);
}

// ── Fluxo de Aprovação Interativo ──────────────────────────────────────────

export async function sendApprovalRequest(task: {
  id: string;
  title: string;
  assignedToId: string;
  assignedToName: string;
  conclusionText?: string | undefined;
}, managerId: string): Promise<boolean> {
  const botToken = await getBotToken();
  if (!botToken) return false;

  const manager = await prisma.user.findUnique({
    where: { id: managerId },
    select: { slackUserId: true, slackNotify: true, email: true },
  });
  if (!manager?.slackNotify) return false;

  let slackId = manager.slackUserId;
  if (!slackId && manager.email) {
    slackId = await lookupAndSave(botToken, managerId, manager.email);
  }
  if (!slackId) return false;

  const authReq = await (prisma as any).authorizationRequest.create({
    data: {
      taskId: task.id,
      requesterId: task.assignedToId,
      approverId: managerId,
    },
  });

  const blocks = [
    {
      type: 'header',
      text: { type: 'plain_text', text: '📋 Pedido de Aprovação', emoji: true },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*${task.title}*\n\nSolicitante: *${task.assignedToName}*${task.conclusionText ? `\n\n_Conclusão:_ ${task.conclusionText.substring(0, 200)}${task.conclusionText.length > 200 ? '...' : ''}` : ''}`,
      },
    },
    {
      type: 'actions',
      block_id: `approval_${authReq.id}`,
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: '✅ Aprovar', emoji: true },
          style: 'primary',
          action_id: 'approve_task',
          value: JSON.stringify({ authReqId: authReq.id, taskId: task.id }),
        },
        {
          type: 'button',
          text: { type: 'plain_text', text: '↩️ Devolver', emoji: true },
          style: 'danger',
          action_id: 'return_task',
          value: JSON.stringify({ authReqId: authReq.id, taskId: task.id }),
        },
      ],
    },
  ];

  const text = `Pedido de aprovação: ${task.title}`;
  const ok = await postMessage(botToken, slackId, text, blocks);
  await logNotification(slackId, managerId, 'APPROVAL_REQUEST', { taskId: task.id, authReqId: authReq.id }, ok);
  return ok;
}

export async function notifyApprovalResult(
  userId: string,
  taskTitle: string,
  approved: boolean,
  managerName: string,
  reason?: string,
) {
  const emoji = approved ? '✅' : '↩️';
  const status = approved ? 'APROVADA' : 'DEVOLVIDA';
  let text = `${emoji} *Tarefa ${status}*\n\n*${taskTitle}*\nPor: ${managerName}`;
  if (reason) text += `\nMotivo: ${reason}`;
  await notifyUser(userId, `APPROVAL_${status}`, text);
}

// ── Envio direto para Slack ID (para testes) ───────────────────────────────

export async function sendDirectToSlackId(slackUserId: string, text: string, blocks?: object[]): Promise<boolean> {
  const botToken = await getBotToken();
  if (!botToken) return false;
  const ok = await postMessage(botToken, slackUserId, text, blocks);
  await logNotification(slackUserId, null, 'DIRECT_TEST', { text }, ok);
  return ok;
}
