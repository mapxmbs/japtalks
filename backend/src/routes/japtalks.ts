import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();

const MAX_THREAD_ID = 128;
const MAX_BODY = 32_000;

router.get('/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const threadId = String(req.query['threadId'] ?? '').trim();
    if (!threadId || threadId.length > MAX_THREAD_ID) {
      res.status(400).json({ success: false, message: 'threadId inválido' });
      return;
    }

    const rows = await prisma.japTalkMessage.findMany({
      where: { threadId },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { id: true, name: true, apelido: true } } },
    });

    const uid = req.user!.id;
    const messages = rows.map((m) => ({
      id: m.id,
      threadId: m.threadId,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
      authorName: m.user.apelido?.trim() || m.user.name,
      isSelf: m.userId === uid,
    }));

    res.json({ success: true, messages });
  } catch (error) {
    logger.error('[JapTalks] GET /messages', { error });
    res.status(500).json({ success: false, message: 'Erro ao carregar mensagens' });
  }
});

router.post('/messages', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const raw = req.body as { threadId?: unknown; body?: unknown };
    const threadId = String(raw['threadId'] ?? '').trim();
    const body = String(raw['body'] ?? '').trim();

    if (!threadId || threadId.length > MAX_THREAD_ID) {
      res.status(400).json({ success: false, message: 'threadId inválido' });
      return;
    }
    if (!body) {
      res.status(400).json({ success: false, message: 'Mensagem vazia' });
      return;
    }
    if (body.length > MAX_BODY) {
      res.status(400).json({ success: false, message: 'Mensagem muito longa' });
      return;
    }

    const userId = req.user!.id;
    const created = await prisma.japTalkMessage.create({
      data: { threadId, body, userId },
      include: { user: { select: { id: true, name: true, apelido: true } } },
    });

    res.status(201).json({
      success: true,
      message: {
        id: created.id,
        threadId: created.threadId,
        body: created.body,
        createdAt: created.createdAt.toISOString(),
        authorName: created.user.apelido?.trim() || created.user.name,
        isSelf: true,
      },
    });
  } catch (error) {
    logger.error('[JapTalks] POST /messages', { error });
    res.status(500).json({ success: false, message: 'Erro ao enviar mensagem' });
  }
});

export default router;
