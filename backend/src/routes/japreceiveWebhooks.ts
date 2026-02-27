/**
 * Webhooks recebidos de integrações da régua (Marketing Cloud, GoTo).
 * Não usam autenticação de usuário; em produção validar X-Webhook-Secret ou similar.
 * Ref.: docs/REGUA_COBRANCA.md §5.2, §5.3
 */

import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { ReguaEngineService } from '../services/japreceive/reguaEngineService';
import { logger } from '../utils/logger';

const router = Router();
const engine = new ReguaEngineService(prisma);

// POST /api/japreceive-webhooks/marketing-cloud — eventos de entrega/falha do MC
router.post('/marketing-cloud', async (req: Request, res: Response) => {
  try {
    const body = req.body as { event?: string; idempotency_key?: string; provider_message_id?: string; status?: string };
    logger.info('[Regua Webhook] Marketing Cloud', { event: body?.event, idempotencyKey: body?.idempotency_key });
    if (body?.idempotency_key && (body?.event === 'delivery' || body?.event === 'failure')) {
      const exec = await prisma.japReceiveExecucaoEtapa.findUnique({
        where: { idempotencyKey: body.idempotency_key },
      });
      if (exec) {
        const status = body.event === 'delivery' ? 'ENTREGUE' : 'FALHOU';
        await engine.atualizarStatusExecucao(exec.id, status, body.provider_message_id);
      }
    }
    res.status(200).json({ received: true });
  } catch {
    res.status(200).json({ received: true });
  }
});

// POST /api/japreceive-webhooks/goto — eventos de chamada (answered, ended, duration)
router.post('/goto', async (req: Request, res: Response) => {
  try {
    const body = req.body as { event?: string; call_id?: string; titulo_id?: string; duration_seconds?: number };
    logger.info('[Regua Webhook] GoTo', { event: body?.event, callId: body?.call_id });
    if (body?.titulo_id && body?.event === 'ended') {
      const where: { tituloId: string; providerId?: string } = { tituloId: body.titulo_id };
      if (typeof body.call_id === 'string') where.providerId = body.call_id;
      await prisma.japReceiveInteracao.updateMany({
        where,
        data: { status: 'ENCERRADA' },
      });
    }
    res.status(200).json({ received: true });
  } catch {
    res.status(200).json({ received: true });
  }
});

export default router;
