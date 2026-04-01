/**
 * Webhooks recebidos de integrações da régua (Marketing Cloud, GoTo, Resend).
 * Não usam autenticação de usuário; em produção validar X-Webhook-Secret ou assinatura Svix.
 * Ref.: docs/REGUA_COBRANCA.md §5.2, §5.3
 */

import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { ReguaEngineService } from '../services/japreceive/reguaEngineService';
import { logger } from '../utils/logger';
import { Resend } from 'resend';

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

// POST /api/japreceive-webhooks/resend — eventos de entrega/bounce do Resend
// Payload Resend: { type: 'email.delivered'|'email.bounced'|'email.complained', data: { email_id, ... } }
router.post('/resend', async (req: Request, res: Response) => {
  try {
    const webhookSecret = process.env['RESEND_WEBHOOK_SECRET'];
    if (webhookSecret) {
      const svixId = req.headers['svix-id'] as string | undefined;
      const svixTimestamp = req.headers['svix-timestamp'] as string | undefined;
      const svixSignature = req.headers['svix-signature'] as string | undefined;

      if (!svixId || !svixTimestamp || !svixSignature) {
        logger.warn('[Resend Webhook] Headers Svix ausentes — rejeitando');
        res.status(400).json({ error: 'Missing Svix headers' });
        return;
      }

      try {
        const resendKey = process.env['RESEND_API_KEY'];
        if (resendKey) {
          const resend = new Resend(resendKey);
          const rawBody = typeof (req as any).rawBody === 'string'
            ? (req as any).rawBody
            : JSON.stringify(req.body);
          resend.webhooks.verify({
            payload: rawBody,
            headers: { id: svixId, timestamp: svixTimestamp, signature: svixSignature },
            webhookSecret,
          });
        }
      } catch (verifyErr: any) {
        logger.warn('[Resend Webhook] Assinatura inválida', { err: verifyErr?.message });
        res.status(401).json({ error: 'Invalid signature' });
        return;
      }
    }

    const body = req.body as {
      type?: string;
      data?: {
        email_id?: string;
        from?: string;
        to?: string[];
        subject?: string;
        tags?: Record<string, string>;
        bounce?: { message?: string; subType?: string; type?: string };
      };
    };

    const eventType = body?.type;
    const emailId = body?.data?.email_id;
    logger.info('[Resend Webhook] Evento recebido', { type: eventType, emailId });

    if (emailId && (eventType === 'email.delivered' || eventType === 'email.bounced' || eventType === 'email.complained')) {
      const exec = await prisma.japReceiveExecucaoEtapa.findFirst({
        where: { providerMessageId: emailId },
      });
      if (exec) {
        const status = eventType === 'email.delivered' ? 'ENTREGUE' : 'FALHOU';
        await engine.atualizarStatusExecucao(exec.id, status, emailId);
        logger.info('[Resend Webhook] ExecucaoEtapa atualizada', {
          execucaoId: exec.id,
          status,
          emailId,
          bounceType: body?.data?.bounce?.type,
        });
      } else {
        logger.debug('[Resend Webhook] Nenhuma ExecucaoEtapa encontrada para email_id', { emailId });
      }
    }

    res.status(200).json({ received: true });
  } catch (err: any) {
    logger.error('[Resend Webhook] Erro ao processar', { err: err?.message });
    res.status(200).json({ received: true });
  }
});

export default router;
