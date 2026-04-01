/**
 * Adapter Resend para disparo automático de e-mails da régua de cobrança (Fase 1).
 * Substitui Marketing Cloud nas etapas AUTO (D-7, D-3, D0, D+1, D+5).
 * WhatsApp fica bloqueado nesta fase — sendWhatsApp retorna erro explícito.
 */

import { Resend } from 'resend';
import { logger } from '../../utils/logger';
import { getTemplateByEtapa, hasTemplate } from './emailTemplates';
import type {
  IMarketingCloudDispatchService,
  DispatchPayload,
  DispatchResult,
} from './marketingCloudDispatchService';

export class ResendDispatchAdapter implements IMarketingCloudDispatchService {
  private readonly resend: Resend;
  private readonly from: string;

  constructor() {
    const apiKey = process.env['RESEND_API_KEY'];
    if (!apiKey) throw new Error('RESEND_API_KEY não configurado');
    this.resend = new Resend(apiKey);
    this.from = process.env['RESEND_FROM_EMAIL'] || 'JAPReceive <cobranca@japura.com.br>';
  }

  async sendEmail(payload: DispatchPayload): Promise<DispatchResult> {
    try {
      if (!payload.destinatario) {
        return { success: false, error: 'Destinatário vazio' };
      }

      let subject: string;
      let html: string;

      if (hasTemplate(payload.etapaCode) && payload.variaveis) {
        const template = getTemplateByEtapa(payload.etapaCode, {
          nome: payload.variaveis['nome'] ?? '--',
          valor: payload.variaveis['valor'] ?? '--',
          vencimento: payload.variaveis['vencimento'] ?? '--',
          diasAtraso: payload.variaveis['diasAtraso'] ?? '0',
          numeroTitulo: payload.variaveis['numeroTitulo'] ?? '--',
          nomeEmpresa: payload.variaveis['nomeEmpresa'] ?? '--',
          linkPagamento: payload.variaveis['linkPagamento'] ?? '',
        });
        subject = template.subject;
        html = template.html;
      } else {
        subject = `Cobrança — etapa ${payload.etapaCode}`;
        html = `<p>Notificação de cobrança referente à etapa ${payload.etapaCode}.</p>`;
      }

      const response = await this.resend.emails.send({
        from: this.from,
        to: [payload.destinatario],
        subject,
        html,
        headers: {
          'X-Entity-Ref-ID': payload.idempotencyKey,
        },
        tags: [
          { name: 'etapa', value: payload.etapaCode },
          { name: 'titulo', value: payload.tituloId },
        ],
      });

      if (response.error) {
        logger.warn('[Resend] Envio falhou', {
          etapaCode: payload.etapaCode,
          tituloId: payload.tituloId,
          error: response.error.message,
        });
        return { success: false, error: response.error.message };
      }

      const providerMessageId = response.data?.id;
      logger.info('[Resend] E-mail enviado', {
        etapaCode: payload.etapaCode,
        tituloId: payload.tituloId,
        to: payload.destinatario,
        providerMessageId,
      });

      return {
        success: true,
        ...(providerMessageId ? { providerMessageId } : {}),
      };
    } catch (err: any) {
      logger.error('[Resend] Erro inesperado no envio', {
        etapaCode: payload.etapaCode,
        tituloId: payload.tituloId,
        err: err?.message,
      });
      return { success: false, error: err?.message ?? 'Erro inesperado no Resend' };
    }
  }

  async sendWhatsApp(_payload: DispatchPayload): Promise<DispatchResult> {
    logger.warn('[Resend] WhatsApp bloqueado na Fase 1 — tentativa ignorada', {
      etapaCode: _payload.etapaCode,
      tituloId: _payload.tituloId,
    });
    return { success: false, error: 'WhatsApp bloqueado na Fase 1 — somente e-mail via Resend' };
  }
}

export function isResendConfigured(): boolean {
  return !!process.env['RESEND_API_KEY'];
}
