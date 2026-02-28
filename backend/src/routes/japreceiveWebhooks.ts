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
// Payload: { event: 'delivery'|'failure'|'bounce', idempotency_key ou idempotencyKey, provider_message_id? }
router.post('/marketing-cloud', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      event?: string;
      idempotency_key?: string;
      idempotencyKey?: string;
      provider_message_id?: string;
      providerMessageId?: string;
      status?: string;
    };
    const idempotencyKey = body?.idempotency_key ?? body?.idempotencyKey;
    const providerMessageId = body?.provider_message_id ?? body?.providerMessageId;
    logger.info('[Regua Webhook] Marketing Cloud', { event: body?.event, idempotencyKey });
    if (idempotencyKey && (body?.event === 'delivery' || body?.event === 'failure' || body?.event === 'bounce')) {
      const exec = await prisma.japReceiveExecucaoEtapa.findUnique({
        where: { idempotencyKey },
      });
      if (exec) {
        const status = body.event === 'delivery' ? 'ENTREGUE' : 'FALHOU';
        await engine.atualizarStatusExecucao(exec.id, status, providerMessageId);
      }
    }
    res.status(200).json({ received: true });
  } catch {
    res.status(200).json({ received: true });
  }
});

// POST /api/japreceive-webhooks/goto — eventos de chamada (answered, ended, duration)
// Payload esperado: { event: 'ended'|'answered', call_id, titulo_id?, duration_seconds? }
router.post('/goto', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      event?: string;
      call_id?: string;
      callId?: string;
      titulo_id?: string;
      tituloId?: string;
      duration_seconds?: number;
    };
    const callId = body?.call_id ?? body?.callId;
    const tituloId = body?.titulo_id ?? body?.tituloId;
    logger.info('[Regua Webhook] GoTo', { event: body?.event, callId, tituloId });
    if (body?.event === 'ended' || body?.event === 'answered') {
      const where: { tituloId?: string; providerId?: string } = {};
      if (tituloId) where.tituloId = tituloId;
      if (typeof callId === 'string') where.providerId = callId;
      if (Object.keys(where).length > 0) {
        await prisma.japReceiveInteracao.updateMany({
          where,
          data: { status: body?.event === 'ended' ? 'ENCERRADA' : 'EM_ANDAMENTO' },
        });
      }
    }
    res.status(200).json({ received: true });
  } catch {
    res.status(200).json({ received: true });
  }
});

export default router;
