/**
 * Rotas de gerenciamento do Slack organizacional (bot token global + sincronização de usuários).
 * POST /api/slack-org/connect          — salva bot token no SystemSetting
 * GET  /api/slack-org/status           — retorna status da conexão
 * POST /api/slack-org/sync-users       — sincroniza emails dos usuários → Slack User IDs
 * PATCH /api/slack-org/me/notify       — toggle slackNotify do usuário autenticado
 */
import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { SlackService } from '../services/integrations/slackService';
import { logger } from '../utils/logger';

const router = Router();
router.use(authenticateToken);

const SETTING_KEY = 'slack_org_bot_token';
let slackColumnsCache: boolean | null = null;

async function hasSlackColumns(): Promise<boolean> {
  if (slackColumnsCache !== null) return slackColumnsCache;
  const rows = await prisma.$queryRaw<Array<{ has_user_id: boolean; has_notify: boolean }>>`
    SELECT
      EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'users'
          AND column_name = 'slack_user_id'
      ) AS has_user_id,
      EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'users'
          AND column_name = 'slack_notify'
      ) AS has_notify
  `;
  slackColumnsCache = !!rows?.[0]?.has_user_id && !!rows?.[0]?.has_notify;
  return slackColumnsCache;
}

async function getSlackProfile(userId: string): Promise<{ slackUserId: string | null; slackNotify: boolean } | null> {
  if (!(await hasSlackColumns())) return null;
  const rows = await prisma.$queryRaw<Array<{ slackUserId: string | null; slackNotify: boolean }>>`
    SELECT
      slack_user_id AS "slackUserId",
      slack_notify AS "slackNotify"
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  `;
  return rows?.[0] ?? null;
}

async function setSlackUserId(userId: string, slackUserId: string): Promise<void> {
  if (!(await hasSlackColumns())) return;
  await prisma.$executeRaw`
    UPDATE users
    SET slack_user_id = ${slackUserId}
    WHERE id = ${userId}
  `;
}

async function setSlackNotify(userId: string, slackNotify: boolean): Promise<void> {
  if (!(await hasSlackColumns())) return;
  await prisma.$executeRaw`
    UPDATE users
    SET slack_notify = ${slackNotify}
    WHERE id = ${userId}
  `;
}

// ── GET /api/slack-org/status ─────────────────────────────────────────────────
router.get('/status', async (_req, res: Response) => {
  try {
    const setting = await prisma.systemSetting.findUnique({ where: { key: SETTING_KEY } });
    const connected = !!(setting?.value as { token?: string } | null)?.token;
    let syncedCount = 0;
    if (connected && (await hasSlackColumns())) {
      const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT COUNT(*)::bigint AS count
        FROM users
        WHERE slack_user_id IS NOT NULL
      `;
      syncedCount = Number(rows?.[0]?.count ?? 0);
    }
    return res.json({ success: true, data: { connected, syncedCount } });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/slack-org/connect ───────────────────────────────────────────────
router.post('/connect', async (req, res: Response) => {
  const { botToken } = req.body as { botToken?: string };
  if (!botToken) {
    return res.status(400).json({ success: false, message: 'botToken é obrigatório' });
  }
  try {
    // Validate token with auth.test
    const authRes = await fetch('https://slack.com/api/auth.test', {
      method: 'POST',
      headers: { Authorization: `Bearer ${botToken}`, 'Content-Type': 'application/json' },
    });
    const authResult = await authRes.json() as { ok: boolean; team?: string; error?: string };
    if (!authResult.ok) {
      return res.status(400).json({ success: false, message: `Token inválido: ${authResult.error}` });
    }
    await prisma.systemSetting.upsert({
      where: { key: SETTING_KEY },
      create: { key: SETTING_KEY, value: { token: botToken }, description: 'Slack org bot token' },
      update: { value: { token: botToken } },
    });
    return res.json({ success: true, data: { team: authResult.team } });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/slack-org/disconnect ────────────────────────────────────────────
router.post('/disconnect', async (_req, res: Response) => {
  try {
    await prisma.systemSetting.deleteMany({ where: { key: SETTING_KEY } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/slack-org/sync-users ────────────────────────────────────────────
router.post('/sync-users', async (_req, res: Response) => {
  try {
    if (!(await hasSlackColumns())) {
      return res.status(400).json({ success: false, message: 'Colunas slack_user_id/slack_notify não existem em users' });
    }
    const setting = await prisma.systemSetting.findUnique({ where: { key: SETTING_KEY } });
    const botToken = (setting?.value as { token?: string } | null)?.token;
    if (!botToken) {
      return res.status(400).json({ success: false, message: 'Bot Slack não conectado' });
    }
    const users = await prisma.user.findMany({
      select: { id: true, email: true },
    });

    let synced = 0;
    let failed = 0;
    for (const user of users) {
      const current = await getSlackProfile(user.id);
      const slackId = await SlackService.lookupUserByEmail(botToken, user.email);
      if (slackId && slackId !== current?.slackUserId) {
        await setSlackUserId(user.id, slackId);
        synced++;
      } else if (!slackId) {
        failed++;
      }
    }
    logger.info('Slack sync-users concluído', { synced, failed });
    return res.json({ success: true, data: { synced, failed, total: users.length } });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/slack-org/me ─────────────────────────────────────────────────────
router.get('/me', async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });
  try {
    const data = await getSlackProfile(userId);
    return res.json({ success: true, data: data ?? { slackUserId: null, slackNotify: false } });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/slack-org/me/notify ───────────────────────────────────────────
router.patch('/me/notify', async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });
  const { slackNotify } = req.body as { slackNotify?: boolean };
  if (typeof slackNotify !== 'boolean') {
    return res.status(400).json({ success: false, message: 'slackNotify deve ser boolean' });
  }
  try {
    if (!(await hasSlackColumns())) {
      return res.status(400).json({ success: false, message: 'Colunas slack_user_id/slack_notify não existem em users' });
    }
    await setSlackNotify(userId, slackNotify);
    const updated = await getSlackProfile(userId);
    return res.json({ success: true, data: { id: userId, ...(updated ?? { slackUserId: null, slackNotify }) } });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/slack-org/test-dm ───────────────────────────────────────────────
router.post('/test-dm', async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });
  try {
    if (!(await hasSlackColumns())) {
      return res.status(400).json({ success: false, message: 'Colunas slack_user_id/slack_notify não existem em users' });
    }
    const [user, setting] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { email: true } }),
      prisma.systemSetting.findUnique({ where: { key: SETTING_KEY } }),
    ]);
    const botToken = (setting?.value as { token?: string })?.token;
    if (!botToken) return res.status(400).json({ success: false, message: 'Bot Slack não conectado' });

    const profile = await getSlackProfile(userId);
    let slackUserId = profile?.slackUserId ?? null;
    if (!slackUserId && user?.email) {
      slackUserId = await SlackService.lookupUserByEmail(botToken, user.email);
      if (slackUserId) {
        await setSlackUserId(userId, slackUserId);
        logger.info('Slack test-dm: slackUserId vinculado', { userId, slackUserId });
      }
    }
    if (!slackUserId) return res.status(404).json({ success: false, message: `Usuário não encontrado no Slack pelo e-mail: ${user?.email}` });

    const ok = await SlackService.sendDirectMessage(botToken, slackUserId, '✅ Teste de notificação JapFleet via Slack funcionando!');
    return res.json({ success: ok, data: { slackUserId } });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export { router as slackOrgRoutes };
