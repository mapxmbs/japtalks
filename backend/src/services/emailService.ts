import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
}

interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: Array<{
    filename: string;
    path?: string;
    content?: string | Buffer;
    contentType?: string;
  }>;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private config: EmailConfig | null = null;

  /**
   * Inicializar o serviço de email com configurações do ambiente
   */
  initialize() {
    const host = process.env['EMAIL_SMTP_HOST'];
    const port = process.env['EMAIL_SMTP_PORT'];
    const user = process.env['EMAIL_SMTP_USER'];
    const password = process.env['EMAIL_SMTP_PASS'];

    if (!host || !port || !user || !password) {
      logger.warn('⚠️ Configurações de email não encontradas. Serviço de email desabilitado.');
      return;
    }

    this.config = {
      host,
      port: parseInt(port, 10),
      secure: port === '465', // SSL para porta 465, TLS para outras
      user,
      password
    };

    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      auth: {
        user: this.config.user,
        pass: this.config.password
      },
      tls: {
        rejectUnauthorized: false // Para desenvolvimento, remover em produção se necessário
      }
    });

    logger.info('✅ Serviço de email inicializado', {
      host: this.config.host,
      port: this.config.port,
      user: this.config.user
    });
  }

  /**
   * Verificar conexão com servidor SMTP
   */
  async verifyConnection(): Promise<boolean> {
    if (!this.transporter) {
      logger.error('❌ Serviço de email não inicializado');
      return false;
    }

    try {
      await this.transporter.verify();
      logger.info('✅ Conexão SMTP verificada com sucesso');
      return true;
    } catch (error: any) {
      logger.error('❌ Erro ao verificar conexão SMTP:', error.message);
      return false;
    }
  }

  /**
   * Enviar email
   */
  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.transporter) {
      logger.error('❌ Serviço de email não inicializado');
      return false;
    }

    try {
      const mailOptions = {
        from: options.from || this.config?.user || 'JAPForm <noreply@japhub.com.br>',
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.htmlToText(options.html),
        cc: options.cc ? (Array.isArray(options.cc) ? options.cc.join(', ') : options.cc) : undefined,
        bcc: options.bcc ? (Array.isArray(options.bcc) ? options.bcc.join(', ') : options.bcc) : undefined,
        attachments: options.attachments
      };

      const info = await this.transporter.sendMail(mailOptions);
      
      logger.info('📧 Email enviado com sucesso', {
        to: options.to,
        subject: options.subject,
        messageId: info.messageId
      });

      return true;
    } catch (error: any) {
      logger.error('❌ Erro ao enviar email:', {
        error: error.message,
        to: options.to,
        subject: options.subject
      });
      return false;
    }
  }

  /**
   * Converter HTML para texto simples (fallback)
   */
  private htmlToText(html: string): string {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim();
  }

  /**
   * Substituir variáveis em template
   */
  replaceVariables(template: string, variables: Record<string, any>): string {
    let result = template;
    
    Object.keys(variables).forEach(key => {
      const value = variables[key] || '';
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, String(value));
    });

    return result;
  }

  /**
   * Acessar propriedade de objeto com index signature de forma segura
   */
  private getVariable(variables: Record<string, any>, key: string): any {
    return variables[key] || '';
  }

  /**
   * Enviar notificação de nova submissão
   */
  async sendSubmissionNotification(
    recipients: string[],
    formTitle: string,
    submitterName: string,
    submitterEmail: string,
    submissionId: string,
    submissionData: Record<string, any>,
    formId?: string
  ): Promise<boolean> {
    const dashboardUrl = process.env['DASHBOARD_APP_URL'] || process.env['FRONTEND_URL'] || 'https://dashboard-app-kappa-six.vercel.app';
    const variables = {
      formTitle,
      submitterName,
      submitterEmail,
      submissionId,
      submissionDate: new Date().toLocaleString('pt-BR'),
      submissionUrl: formId ? `${dashboardUrl}/table/${formId}` : `${dashboardUrl}`
    };

    const html = this.getSubmissionNotificationTemplate(variables, submissionData);
    const subject = `Nova submissão: ${formTitle}`;

    return this.sendEmail({
      to: recipients,
      subject,
      html
    });
  }

  /**
   * Enviar notificação de aprovação
   */
  async sendApprovalNotification(
    recipient: string,
    formTitle: string,
    submissionId: string,
    approved: boolean,
    approverName?: string,
    comments?: string,
    formId?: string
  ): Promise<boolean> {
    const dashboardUrl = process.env['DASHBOARD_APP_URL'] || process.env['FRONTEND_URL'] || 'https://dashboard-app-kappa-six.vercel.app';
    const variables = {
      formTitle,
      submissionId,
      status: approved ? 'aprovada' : 'rejeitada',
      approverName: approverName || 'Sistema',
      comments: comments || 'Nenhum comentário',
      submissionDate: new Date().toLocaleString('pt-BR'),
      submissionUrl: formId ? `${dashboardUrl}/table/${formId}` : `${dashboardUrl}`
    };

    const html = this.getApprovalNotificationTemplate(variables, approved);
    const subject = `Submissão ${approved ? 'aprovada' : 'rejeitada'}: ${formTitle}`;

    return this.sendEmail({
      to: recipient,
      subject,
      html
    });
  }

  /**
   * Enviar lembrete de aprovação pendente
   */
  async sendApprovalReminder(
    recipients: string[],
    formTitle: string,
    submissionId: string,
    hoursPending: number,
    formId?: string
  ): Promise<boolean> {
    const dashboardUrl = process.env['DASHBOARD_APP_URL'] || process.env['FRONTEND_URL'] || 'https://dashboard-app-kappa-six.vercel.app';
    const variables = {
      formTitle,
      submissionId,
      hoursPending,
      submissionDate: new Date().toLocaleString('pt-BR'),
      submissionUrl: formId ? `${dashboardUrl}/table/${formId}` : `${dashboardUrl}`
    };

    const html = this.getApprovalReminderTemplate(variables);
    const subject = `Lembrete: Aprovação pendente - ${formTitle}`;

    return this.sendEmail({
      to: recipients,
      subject,
      html
    });
  }

  /**
   * Template de notificação de nova submissão
   */
  private isFileAttachment(value: any): boolean {
    return Array.isArray(value) && value.length > 0 &&
      typeof value[0] === 'object' && value[0] !== null &&
      ('originalName' in value[0] || 'fileName' in value[0]) &&
      ('mimeType' in value[0] || 'path' in value[0]);
  }

  private isRepeaterValue(value: any): boolean {
    if (!Array.isArray(value) || value.length === 0) return false;
    if (this.isFileAttachment(value)) return false;
    return value.every((item: any) => typeof item === 'object' && item !== null && !Array.isArray(item));
  }

  private static readonly PT_LABEL_MAP: Record<string, string> = {
    cod: 'Código', codigo: 'Código', code: 'Código',
    desc: 'Descrição', descricao: 'Descrição', description: 'Descrição',
    qtd: 'Quantidade', quantidade: 'Quantidade', qty: 'Quantidade', quantity: 'Quantidade',
    valor: 'Valor Unitário', value: 'Valor', preco: 'Preço', price: 'Preço',
    obs: 'Observações', observacao: 'Observações',
    nome: 'Nome', name: 'Nome', data: 'Data', date: 'Data',
    num: 'Número', numero: 'Número', und: 'Unidade', un: 'Unidade', unidade: 'Unidade',
    produto: 'Produto', item: 'Item', total: 'Total', subtotal: 'Subtotal',
    marca: 'Marca', modelo: 'Modelo', tipo: 'Tipo',
  };

  private inferColumnLabel(key: string, commonPrefix: string): string {
    const stripped = commonPrefix ? key.slice(commonPrefix.length) : key;
    const parts = stripped.split('_').filter(Boolean);
    return parts
      .map((p) => EmailService.PT_LABEL_MAP[p.toLowerCase()] || p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(' ') || key.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  private formatRepeaterHtml(rows: any[]): string {
    if (rows.length === 0) return '—';
    const allKeys = new Set<string>();
    rows.forEach((row: any) => Object.keys(row).forEach((k) => allKeys.add(k)));
    const cols = Array.from(allKeys);

    let commonPrefix = '';
    if (cols.length > 1) {
      const segmented = cols.map((k) => k.split('_'));
      const first = segmented[0] || [];
      const minLen = Math.min(...segmented.map((s) => s.length));
      const common: string[] = [];
      for (let i = 0; i < minLen - 1; i++) {
        const seg = first[i] as string;
        if (segmented.every((s) => s[i] === seg)) common.push(seg);
        else break;
      }
      if (common.length > 0) commonPrefix = common.join('_') + '_';
    }

    let html = '<table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:4px;">';
    html += '<tr>';
    cols.forEach((col) => {
      html += `<th style="padding:6px 8px;background:#373850;color:#fff;text-align:left;font-size:11px;border:1px solid #e5e7eb;">${this.inferColumnLabel(col, commonPrefix)}</th>`;
    });
    html += '</tr>';
    rows.forEach((row: any) => {
      html += '<tr>';
      cols.forEach((col) => {
        const val = row[col] == null || row[col] === '' ? '—' : String(row[col]);
        html += `<td style="padding:6px 8px;border:1px solid #e5e7eb;color:#374151;">${val}</td>`;
      });
      html += '</tr>';
    });
    html += '</table>';
    return html;
  }

  private formatEmailValue(value: any): string {
    if (value == null || value === '') return '—';
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return this.formatEmailValue(parsed);
          }
        } catch {}
      }
      return value;
    }
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (this.isFileAttachment(value)) {
      return value.map((f: any) => {
        const name = f.originalName || f.fileName || 'Arquivo';
        const sizeMb = typeof f.size === 'number' ? (f.size < 1024 * 1024 ? `${(f.size / 1024).toFixed(1)} KB` : `${(f.size / (1024 * 1024)).toFixed(1)} MB`) : '';
        return `📎 ${name}${sizeMb ? ` (${sizeMb})` : ''}`;
      }).join('<br/>');
    }
    if (this.isRepeaterValue(value)) {
      return this.formatRepeaterHtml(value);
    }
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object' && value !== null && 'name' in value) return String(value.name);
    return String(value);
  }

  private getSubmissionNotificationTemplate(variables: Record<string, any>, submissionData: Record<string, any>): string {
    const submissionDataHtml = Object.keys(submissionData)
      .map(key => {
        const value = submissionData[key];
        const displayValue = this.formatEmailValue(value);
        return `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: 600; color: #374151;">${key}:</td>
            <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">${displayValue}</td>
          </tr>
        `;
      })
      .join('');

    const formTitle = this.getVariable(variables, 'formTitle');
    const submitterName = this.getVariable(variables, 'submitterName');
    const submitterEmail = this.getVariable(variables, 'submitterEmail');
    const submissionDate = this.getVariable(variables, 'submissionDate');
    const submissionId = this.getVariable(variables, 'submissionId');
    const submissionUrl = this.getVariable(variables, 'submissionUrl');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #374151; background-color: #f9fafb; margin: 0; padding: 0;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 24px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <h1 style="color: #111827; font-size: 24px; font-weight: 700; margin: 0;">Nova Submissão Recebida</h1>
            </div>
            
            <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
              <h2 style="color: #111827; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 16px;">Detalhes da Submissão</h2>
              
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Formulário:</strong> ${formTitle}
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Submetido por:</strong> ${submitterName} (${submitterEmail})
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Data:</strong> ${submissionDate}
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">ID:</strong> ${submissionId}
              </p>
            </div>

            <div style="margin-bottom: 24px;">
              <h2 style="color: #111827; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 16px;">Respostas</h2>
              <table style="width: 100%; border-collapse: collapse; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                ${submissionDataHtml}
              </table>
            </div>

            <div style="text-align: center; margin-top: 32px;">
              <a href="${submissionUrl}" 
                 style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600;">
                Ver Submissão Completa
              </a>
            </div>

            <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px;">
              <p style="margin: 0;">Este é um email automático do JAPForm. Por favor, não responda.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Template de notificação de aprovação/rejeição
   */
  private getApprovalNotificationTemplate(variables: Record<string, any>, approved: boolean): string {
    const statusColor = approved ? '#10b981' : '#ef4444';
    const statusText = approved ? 'Aprovada' : 'Rejeitada';
    const statusIcon = approved ? '✅' : '❌';

    const formTitle = this.getVariable(variables, 'formTitle');
    const approverName = this.getVariable(variables, 'approverName');
    const submissionDate = this.getVariable(variables, 'submissionDate');
    const submissionUrl = this.getVariable(variables, 'submissionUrl');
    const comments = this.getVariable(variables, 'comments');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #374151; background-color: #f9fafb; margin: 0; padding: 0;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 24px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <div style="font-size: 48px; margin-bottom: 16px;">${statusIcon}</div>
              <h1 style="color: #111827; font-size: 24px; font-weight: 700; margin: 0;">Submissão ${statusText}</h1>
            </div>
            
            <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
              <h2 style="color: #111827; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 16px;">Detalhes</h2>
              
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Formulário:</strong> ${formTitle}
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Status:</strong> 
                <span style="color: ${statusColor}; font-weight: 600;">${statusText}</span>
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Aprovado por:</strong> ${approverName}
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Data:</strong> ${submissionDate}
              </p>
              ${comments && comments !== 'Nenhum comentário' ? `
                <div style="margin-top: 16px; padding: 12px; background-color: #ffffff; border-left: 4px solid ${statusColor}; border-radius: 4px;">
                  <p style="margin: 0; color: #374151;"><strong>Comentários:</strong></p>
                  <p style="margin: 8px 0 0 0; color: #6b7280;">${comments}</p>
                </div>
              ` : ''}
            </div>

            <div style="text-align: center; margin-top: 32px;">
              <a href="${submissionUrl}" 
                 style="display: inline-block; background-color: ${statusColor}; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600;">
                Ver Submissão
              </a>
            </div>

            <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px;">
              <p style="margin: 0;">Este é um email automático do JAPForm. Por favor, não responda.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Template de lembrete de aprovação pendente
   */
  private getApprovalReminderTemplate(variables: Record<string, any>): string {
    const formTitle = this.getVariable(variables, 'formTitle');
    const submissionDate = this.getVariable(variables, 'submissionDate');
    const submissionId = this.getVariable(variables, 'submissionId');
    const submissionUrl = this.getVariable(variables, 'submissionUrl');
    const hoursPending = this.getVariable(variables, 'hoursPending');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #374151; background-color: #f9fafb; margin: 0; padding: 0;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 24px;">
            <div style="text-align: center; margin-bottom: 32px;">
              <div style="font-size: 48px; margin-bottom: 16px;">⏰</div>
              <h1 style="color: #111827; font-size: 24px; font-weight: 700; margin: 0;">Aprovação Pendente</h1>
            </div>
            
            <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
              <p style="margin: 0; color: #92400e; font-weight: 600;">
                Uma submissão está aguardando sua aprovação há ${hoursPending} hora(s).
              </p>
            </div>
            
            <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
              <h2 style="color: #111827; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 16px;">Detalhes</h2>
              
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Formulário:</strong> ${formTitle}
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">Data da submissão:</strong> ${submissionDate}
              </p>
              <p style="margin: 8px 0; color: #6b7280;">
                <strong style="color: #374151;">ID:</strong> ${submissionId}
              </p>
            </div>

            <div style="text-align: center; margin-top: 32px;">
              <a href="${submissionUrl}" 
                 style="display: inline-block; background-color: #f59e0b; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600;">
                Revisar Submissão
              </a>
            </div>

            <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px;">
              <p style="margin: 0;">Este é um email automático do JAPForm. Por favor, não responda.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }
}

// Instância singleton
export const emailService = new EmailService();

// Inicializar automaticamente quando o módulo for carregado
emailService.initialize();
