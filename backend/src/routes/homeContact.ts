/**
 * Rotas públicas para Feedback e Suporte da home JAPHub.
 * Feedback é persistido no banco; e-mail é enviado como notificação (não-bloqueante).
 */
import { Router, Request, Response } from 'express';
import { emailService } from '../services/emailService';
import { logger } from '../utils/logger';
import { prisma } from '../lib/prisma';

const router = Router();

const FEEDBACK_TO = ['maira.dpi@japura.com.br', 'marcos.dpi@japura.com.br'];
const SUPORTE_TO = 'dpi@japura.com.br';
const FROM_JAPHUB = 'JAPHub <japhub@japura.com.br>';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * POST /api/home/feedback
 * Body: { message: string, rating: number (1-5), anonymous: boolean, userName?: string, userEmail?: string }
 */
router.post('/feedback', async (req: Request, res: Response) => {
  try {
    const { message = '', rating, anonymous, userName, userEmail } = req.body as {
      message?: string;
      rating?: number;
      anonymous?: boolean;
      userName?: string;
      userEmail?: string;
    };

    const safeRating = Math.min(5, Math.max(1, Number(rating) || 1));
    const isAnonymous = !!anonymous;

    const feedback = await prisma.feedback.create({
      data: {
        rating: safeRating,
        message: message ? String(message).slice(0, 5000) : null,
        anonymous: isAnonymous,
        userName: isAnonymous ? null : (userName ? String(userName).slice(0, 200) : null),
        userEmail: isAnonymous ? null : (userEmail ? String(userEmail).slice(0, 200) : null),
      },
    });

    // Tenta enviar e-mail em background (não bloqueia a resposta)
    const safeMessage = escapeHtml(String(message || '').slice(0, 5000));
    const ident = isAnonymous
      ? 'Enviado de forma anônima'
      : `Nome: ${escapeHtml(String(userName || '').slice(0, 200))}<br/>E-mail: ${escapeHtml(String(userEmail || '').slice(0, 200))}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"/></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151; max-width: 560px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #111827; font-size: 20px; margin-bottom: 16px;">Novo feedback – JAPHub</h1>
          <p><strong>Avaliação (pneus):</strong> ${safeRating} de 5</p>
          <p><strong>Identificação:</strong><br/>${ident}</p>
          <p><strong>Mensagem:</strong></p>
          <div style="background: #f3f4f6; padding: 12px; border-radius: 8px; white-space: pre-wrap;">${safeMessage || '(sem texto)'}</div>
          <p style="margin-top: 24px; color: #6b7280; font-size: 12px;">Enviado em ${new Date().toLocaleString('pt-BR')}.</p>
        </body>
      </html>
    `;

    emailService.sendEmail({
      from: FROM_JAPHUB,
      to: FEEDBACK_TO,
      subject: `[JAPHub] Feedback – ${safeRating} pneus${isAnonymous ? ' (anônimo)' : ''}`,
      html,
    }).then(sent => {
      if (sent) {
        prisma.feedback.update({ where: { id: feedback.id }, data: { emailSent: true } }).catch(() => {});
      }
    }).catch(err => {
      logger.warn('Falha ao enviar e-mail de feedback (salvo no banco):', err);
    });

    res.json({ success: true });
  } catch (e) {
    logger.error('Erro ao enviar feedback:', e);
    res.status(500).json({ success: false, message: 'Erro ao enviar feedback.' });
  }
});

/**
 * POST /api/home/suporte
 * Body: { where: string, type: string, urgency: string, message?: string, userName?: string, userEmail?: string }
 */
router.post('/suporte', async (req: Request, res: Response) => {
  try {
    const { where = '', type = '', urgency = '', message = '', userName = '', userEmail = '' } = req.body as {
      where?: string;
      type?: string;
      urgency?: string;
      message?: string;
      userName?: string;
      userEmail?: string;
    };

    const supportRequest = await prisma.supportRequest.create({
      data: {
        where: String(where).slice(0, 500),
        type: String(type).slice(0, 500),
        urgency: String(urgency).slice(0, 500),
        message: message ? String(message).slice(0, 3000) : null,
        userName: userName ? String(userName).slice(0, 200) : null,
        userEmail: userEmail ? String(userEmail).slice(0, 200) : null,
      },
    });

    const safe = (s: string, max = 500) => escapeHtml(String(s).slice(0, max));
    const html = `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"/></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #374151; max-width: 560px; margin: 0 auto; padding: 24px;">
          <h1 style="color: #111827; font-size: 20px; margin-bottom: 16px;">Nova solicitação de suporte – JAPHub</h1>
          <p><strong>Onde precisa de suporte:</strong> ${safe(where)}</p>
          <p><strong>Tipo:</strong> ${safe(type)}</p>
          <p><strong>Nível de urgência:</strong> ${safe(urgency)}</p>
          <p><strong>Nome:</strong> ${safe(userName)}</p>
          <p><strong>E-mail:</strong> ${safe(userEmail)}</p>
          <p><strong>Mensagem:</strong></p>
          <div style="background: #f3f4f6; padding: 12px; border-radius: 8px; white-space: pre-wrap;">${safe(message, 3000) || '(sem mensagem)'}</div>
          <p style="margin-top: 24px; color: #6b7280; font-size: 12px;">Enviado em ${new Date().toLocaleString('pt-BR')}.</p>
        </body>
      </html>
    `;

    emailService.sendEmail({
      from: FROM_JAPHUB,
      to: SUPORTE_TO,
      subject: `[JAPHub] Suporte – ${safe(urgency)} – ${safe(type, 50)}`,
      html,
    }).then(sent => {
      if (sent) {
        prisma.supportRequest.update({ where: { id: supportRequest.id }, data: { emailSent: true } }).catch(() => {});
      }
    }).catch(err => {
      logger.warn('Falha ao enviar e-mail de suporte (salvo no banco):', err);
    });

    res.json({ success: true });
  } catch (e) {
    logger.error('Erro ao enviar suporte:', e);
    res.status(500).json({ success: false, message: 'Erro ao enviar solicitação.' });
  }
});

export default router;
