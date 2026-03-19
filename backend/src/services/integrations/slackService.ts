import { logger } from '../../utils/logger';
import { SlackIntegrationConfig } from './integrationService';
import { prisma } from '../../lib/prisma';
import { getSupabase, FILES_BUCKET } from '../../lib/supabase';

export class SlackService {
  /**
   * Enviar mensagem para Slack
   */
  static async sendMessage(
    config: SlackIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection' | 'reminder',
    data: any
  ): Promise<boolean> {
    try {
      const { botToken, channel, channels, messageTemplate, selectedFields } = config;
      const { submission, form, submitter, approver, approved } = data;

      // Apenas OAuth é suportado
      if (!botToken) {
        logger.warn('Slack bot token não configurado. É necessário autorizar o Slack primeiro.');
        return false;
      }

      // Preparar mensagem base
      let messageBase: any = {};

      if (messageTemplate) {
        // Se houver template customizado, usar substituição de variáveis
        try {
          const text = this.replaceVariables(messageTemplate, {
            event,
            submissionId: submission.id,
            formId: submission.formId,
            formTitle: form?.title || 'Formulário',
            submitterName: submitter?.name || 'Usuário',
            submitterEmail: submitter?.email || '',
            approverName: approver?.name || '',
            approved: approved || false,
            status: submission.status
          });
          messageBase = { text };
        } catch (error) {
          logger.error('Erro ao processar template Slack:', error);
          // Fallback para mensagem padrão
          messageBase = await this.getDefaultMessage(event, data, selectedFields);
        }
      } else {
        messageBase = await this.getDefaultMessage(event, data, selectedFields);
      }

      // Determinar destinatários (suporta múltiplos canais/usuários)
      const recipients: string[] = [];
      
      // Se channels (novo formato) estiver definido, usar
      if (channels && channels.length > 0) {
        recipients.push(...channels.filter(c => c && c.trim()));
      }
      // Se channel (formato antigo) estiver definido, adicionar para retrocompatibilidade
      else if (channel) {
        recipients.push(channel);
      }
      // Se nenhum destinatário especificado, usar canal padrão
      else {
        recipients.push('#general');
      }

      if (botToken && recipients.length > 0) {
        const sendPromises = recipients.map(async (recipient) => {
          return this.postToRecipient(botToken, recipient.trim(), messageBase, event, submission.id);
        });

        const results = await Promise.all(sendPromises);
        return results.some(result => result === true);
      }

      return false;
    } catch (error: any) {
      logger.error('Erro ao enviar mensagem Slack:', {
        error: error.message
      });
      return false;
    }
  }

  /**
   * Envia mensagem para um destinatário específico.
   * Se falhar com not_in_channel/channel_not_found, tenta conversations.join e reenvia.
   */
  private static async postToRecipient(
    botToken: string,
    recipient: string,
    messageBase: any,
    event: string,
    submissionId: string,
    retried = false
  ): Promise<boolean> {
    const apiMessage: any = {
      channel: recipient,
      text: messageBase.text || undefined,
      ...(messageBase.attachments && { attachments: messageBase.attachments })
    };

    Object.keys(apiMessage).forEach(key => {
      if (apiMessage[key] === undefined) delete apiMessage[key];
    });

    try {
      const response = await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${botToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(apiMessage)
      });

      const result = await response.json() as { ok: boolean; error?: string; warning?: string; response_metadata?: any };

      if (result.ok) {
        logger.info('Mensagem Slack enviada com sucesso', { event, submissionId, recipient });
        return true;
      }

      const slackError = result.error || 'unknown';

      if (!retried && (slackError === 'not_in_channel' || slackError === 'channel_not_found')) {
        logger.warn(`Slack: bot não está no canal "${recipient}" (${slackError}), tentando conversations.join...`);
        const joined = await this.tryJoinChannel(botToken, recipient);
        if (joined) {
          return this.postToRecipient(botToken, recipient, messageBase, event, submissionId, true);
        }
        logger.error(`Slack: não foi possível entrar no canal "${recipient}". Se for um canal privado, o bot precisa ser convidado manualmente com /invite @JAPFORM`);
      } else {
        logger.error('Erro ao enviar mensagem Slack:', {
          recipient,
          error: slackError,
          warning: result.warning,
          hint: slackError === 'channel_not_found'
            ? 'O canal não existe ou é privado e o bot não foi convidado. Use /invite @JAPFORM no canal.'
            : slackError === 'not_in_channel'
            ? 'O bot não é membro deste canal. Use /invite @JAPFORM no canal.'
            : slackError === 'invalid_auth'
            ? 'O token do bot é inválido. Tente re-autorizar o Slack na página de integrações.'
            : slackError === 'token_revoked'
            ? 'O token do bot foi revogado. Re-autorize o Slack na página de integrações.'
            : undefined
        });
      }

      return false;
    } catch (error: any) {
      logger.error('Erro de rede ao enviar mensagem Slack:', { recipient, error: error.message });
      return false;
    }
  }

  /**
   * Tenta fazer o bot entrar em um canal (funciona apenas para canais públicos)
   */
  private static async tryJoinChannel(botToken: string, channel: string): Promise<boolean> {
    try {
      const response = await fetch('https://slack.com/api/conversations.join', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${botToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ channel })
      });

      const result = await response.json() as { ok: boolean; error?: string };
      if (result.ok) {
        logger.info(`Slack: bot entrou no canal "${channel}" com sucesso`);
        return true;
      }

      logger.warn(`Slack: conversations.join falhou para "${channel}":`, { error: result.error });
      return false;
    } catch (error: any) {
      logger.warn(`Slack: erro ao tentar conversations.join para "${channel}":`, { error: error.message });
      return false;
    }
  }

  private static readonly FILE_FIELD_TYPES = new Set(['file', 'signature', 'image', 'camera', 'control_fileupload', 'control_signature', 'control_image']);

  /**
   * Converter IDs de arquivos em signed URLs para exibição
   */
  private static async convertFileIdsToUrls(fileIds: string | string[]): Promise<string[]> {
    try {
      const ids = Array.isArray(fileIds) ? fileIds : [fileIds];
      const urls: string[] = [];

      for (const fileId of ids) {
        if (!fileId || typeof fileId !== 'string') continue;

        try {
          const file = await prisma.file.findUnique({
            where: { id: fileId },
            select: { path: true, filename: true }
          });

          if (!file) continue;

          const { data: signedUrlData, error } = await getSupabase().storage
            .from(FILES_BUCKET)
            .createSignedUrl(file.path, 604800);

          if (!error && signedUrlData?.signedUrl) {
            urls.push(signedUrlData.signedUrl);
          }
        } catch (fileError: any) {
          logger.warn('Slack: erro ao gerar signed URL para arquivo', { fileId, error: fileError.message });
        }
      }

      return urls;
    } catch (error: any) {
      logger.warn('Slack: erro ao converter IDs de arquivo em URLs', { error: error.message });
      return [];
    }
  }

  /**
   * Mensagem padrão formatada para Slack (formato similar ao JotForm)
   */
  private static async getDefaultMessage(
    event: 'submission' | 'approval' | 'rejection' | 'reminder',
    data: any,
    selectedFields?: string[]
  ): Promise<any> {
    const { submission, form, approver } = data;

    const formTitle = form?.title || 'Formulário';
    const submissionId = submission.id;
    const dashboardUrl = process.env['DASHBOARD_APP_URL'] || process.env['FRONTEND_URL'] || 'https://dashboard-app-kappa-six.vercel.app';
    const formId = form?.id || submission.formId;
    const submissionUrl = `${dashboardUrl}/table/${formId}`;

    let color = '#36a64f';
    let emoji = '📝';
    let title = 'Nova Submissão';

    switch (event) {
      case 'submission':
        emoji = '📝';
        title = 'New submission for: ' + formTitle;
        color = '#36a64f';
        break;

      case 'approval':
        emoji = '✅';
        title = 'Submissão Aprovada';
        color = '#36a64f';
        break;

      case 'rejection':
        emoji = '❌';
        title = 'Submissão Rejeitada';
        color = '#ff0000';
        break;

      case 'reminder':
        emoji = '⏰';
        title = 'Aprovação Pendente';
        color = '#ff9900';
        break;
    }

    const fields: Array<{ title: string; value: string; short?: boolean }> = [];
    const imageUrls: string[] = [];
    const submissionData = submission.submissionData || {};
    const formSchema = form?.formSchema;

    let fieldsToInclude: string[] = [];
    
    if (selectedFields && selectedFields.length > 0) {
      fieldsToInclude = selectedFields;
    } else if (formSchema?.fields && Array.isArray(formSchema.fields)) {
      fieldsToInclude = formSchema.fields.map((field: any) => field.id).filter((id: string) => id);
    }

    if (formSchema?.fields && Array.isArray(formSchema.fields)) {
      for (const field of formSchema.fields) {
        if (!fieldsToInclude.includes(field.id)) continue;

        const fieldValue = submissionData[field.id]
          ?? submissionData[field.name]
          ?? submissionData[`_${field.id}`];
        if (fieldValue === undefined || fieldValue === null || fieldValue === '') continue;

        const isFileField = this.FILE_FIELD_TYPES.has(field.type);

        if (isFileField) {
          try {
            const fileIds = Array.isArray(fieldValue) ? fieldValue : [fieldValue];
            const stringIds = fileIds.map((v: any) => {
              if (typeof v === 'string') return v;
              if (v && typeof v === 'object' && v.id) return v.id;
              if (v && typeof v === 'object' && v.url) return null;
              return null;
            }).filter(Boolean) as string[];

            const directUrls = fileIds
              .filter((v: any) => v && typeof v === 'object' && v.url && typeof v.url === 'string')
              .map((v: any) => v.url);

            const signedUrls = stringIds.length > 0 ? await this.convertFileIdsToUrls(stringIds) : [];
            const allUrls = [...signedUrls, ...directUrls];

            if (allUrls.length > 0) {
              imageUrls.push(...allUrls);
              const linkTexts = allUrls.map((url, i) => `<${url}|📎 Anexo ${i + 1}>`);
              fields.push({
                title: field.label || field.name || `Campo ${field.type}`,
                value: linkTexts.join('\n'),
                short: false
              });
            } else {
              fields.push({
                title: field.label || field.name || `Campo ${field.type}`,
                value: '(arquivo não disponível)',
                short: false
              });
            }
          } catch (err: any) {
            logger.warn('Slack: erro ao processar campo de arquivo', { fieldId: field.id, error: err.message });
            fields.push({
              title: field.label || field.name || `Campo ${field.type}`,
              value: '(erro ao carregar arquivo)',
              short: false
            });
          }
        } else {
          fields.push({
            title: field.label || field.name || `Campo ${field.type}`,
            value: this.formatFieldValue(fieldValue, field.type, field),
            short: false
          });
        }
      }
    }

    if (event !== 'submission') {
      fields.unshift(
        {
          title: 'ID da Submissão',
          value: submissionId,
          short: true
        },
        {
          title: 'Status',
          value: submission.status,
          short: true
        },
        {
          title: 'Data',
          value: new Date(submission.createdAt).toLocaleString('pt-BR'),
          short: true
        }
      );
    }

    let text = '';
    if (event !== 'submission') {
      text = `*${formTitle}*`;
      if (event === 'approval') {
        text += `\nAprovado por: ${approver?.name || 'Sistema'}`;
        const comments = submission.comments || submission.reviewNotes;
        if (comments) {
          text += `\n*Observação:* ${comments}`;
        }
      } else if (event === 'rejection') {
        text += `\nRejeitado por: ${approver?.name || 'Sistema'}`;
        const comments = submission.comments || submission.reviewNotes;
        if (comments) {
          text += `\n*Observação:* ${comments}`;
        }
      } else if (event === 'reminder') {
        const hoursPending = Math.floor(
          (Date.now() - new Date(submission.createdAt).getTime()) / (1000 * 60 * 60)
        );
        text += `\nAguardando aprovação há ${hoursPending} hora(s)`;
      }
    }

    const mainAttachment: any = {
      color,
      text: text || undefined,
      ...(fields.length > 0 ? { fields } : {}),
      actions: [
        {
          type: 'button',
          text: 'Ver Submissão',
          url: submissionUrl,
          style: 'primary'
        }
      ],
      footer: 'JAPForm',
      ts: Math.floor(new Date().getTime() / 1000)
    };

    if (imageUrls.length > 0) {
      mainAttachment.image_url = imageUrls[0];
    }

    const attachments = [mainAttachment];

    for (let i = 1; i < imageUrls.length; i++) {
      attachments.push({
        color,
        image_url: imageUrls[i],
        text: undefined,
        footer: undefined,
        ts: undefined
      } as any);
    }

    return {
      text: `${emoji} ${title}`,
      attachments
    };
  }

  /**
   * Formatar valor do campo baseado no tipo (campos não-arquivo)
   */
  private static formatFieldValue(value: any, fieldType?: string, field?: any): string {
    if (value === null || value === undefined) {
      return '';
    }

    if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && value[0] !== null && !Array.isArray(value[0])) {
      const subFields: Array<{ id: string; label: string }> = field?.properties?.subFields || [];
      const sfLabelMap: Record<string, string> = {};
      subFields.forEach(sf => { sfLabelMap[sf.id] = sf.label; });

      return value
        .filter(row => Object.values(row).some(v => v != null && v !== ''))
        .map((row, idx) => {
          if (subFields.length > 0) {
            const parts = subFields.map(sf => `${sf.label}: ${row[sf.id] ?? '—'}`);
            return `${idx + 1}. ${parts.join(' | ')}`;
          }
          const parts = Object.entries(row).map(([k, v]) => `${sfLabelMap[k] || k}: ${v ?? '—'}`);
          return `${idx + 1}. ${parts.join(' | ')}`;
        })
        .join('\n');
    }

    if (Array.isArray(value)) {
      return value.map(v => typeof v === 'object' && v !== null ? (v.label || v.name || v.value || JSON.stringify(v)) : String(v)).join(', ');
    }

    if (typeof value === 'object') {
      return value.label || value.name || value.value || JSON.stringify(value);
    }

    if (fieldType === 'date' && typeof value === 'string') {
      try {
        const date = new Date(value);
        return date.toLocaleDateString('pt-BR');
      } catch {
        return String(value);
      }
    }

    return String(value);
  }

  /**
   * Substituir variáveis em template
   */
  private static replaceVariables(template: string, variables: Record<string, any>): string {
    let result = template;
    
    Object.keys(variables).forEach(key => {
      const value = variables[key];
      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, stringValue);
    });

    return result;
  }

  /**
   * Enviar DM direta para um usuário Slack pelo seu Slack User ID
   */
  static async sendDirectMessage(botToken: string, slackUserId: string, text: string, blocks?: object[], attachments?: object[]): Promise<boolean> {
    try {
      const body: Record<string, unknown> = { channel: slackUserId, text };
      if (blocks && blocks.length > 0) body['blocks'] = blocks;
      if (attachments && attachments.length > 0) body['attachments'] = attachments;
      const res = await fetch('https://slack.com/api/chat.postMessage', {
        method: 'POST',
        headers: { Authorization: `Bearer ${botToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const result = await res.json() as { ok: boolean; error?: string };
      if (!result.ok) {
        logger.warn('Slack DM falhou:', { slackUserId, error: result.error });
        return false;
      }
      return true;
    } catch (err: any) {
      logger.warn('Erro ao enviar Slack DM:', { error: err.message });
      return false;
    }
  }

  /**
   * Buscar Slack User ID pelo e-mail via users.lookupByEmail
   */
  static async lookupUserByEmail(botToken: string, email: string): Promise<string | null> {
    try {
      const url = `https://slack.com/api/users.lookupByEmail?email=${encodeURIComponent(email)}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${botToken}` } });
      const result = await res.json() as { ok: boolean; user?: { id: string }; error?: string };
      if (!result.ok || !result.user) return null;
      return result.user.id;
    } catch (err: any) {
      logger.warn('Erro ao buscar Slack user por e-mail:', { email, error: err.message });
      return null;
    }
  }

  /**
   * Testar conexão com Slack (OAuth)
   * Envia mensagem de teste formatada como em produção para os canais/usuários configurados
   */
  static async testConnection(
    botToken?: string, 
    channels?: string[],
    formSchema?: any,
    selectedFields?: string[],
    formTitle?: string
  ): Promise<boolean> {
    try {
      if (!botToken) {
        logger.warn('Bot token não fornecido para teste');
        return false;
      }

      // Validar token primeiro
      const authTestResponse = await fetch('https://slack.com/api/auth.test', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${botToken}`,
          'Content-Type': 'application/json'
        }
      });

      const authResult = await authTestResponse.json() as { ok: boolean; error?: string };
      if (!authResult.ok) {
        logger.warn('Falha na validação do token Slack (auth.test)', { error: authResult.error });
        return false;
      }
      logger.info('Token Slack validado com sucesso (auth.test)');

      // Criar dados de teste simulando uma submissão real
      const testSubmissionData: Record<string, any> = {};
      
      // Preencher com dados de exemplo baseados nos campos do formulário
      if (formSchema?.fields && Array.isArray(formSchema.fields)) {
        formSchema.fields.forEach((field: any) => {
          // Só incluir campos selecionados (ou todos se nenhum foi selecionado)
          const shouldInclude = !selectedFields || selectedFields.length === 0 || selectedFields.includes(field.id);
          
          if (shouldInclude && field.id) {
            // Gerar valor de exemplo baseado no tipo do campo
            switch (field.type) {
              case 'text':
              case 'textarea':
                testSubmissionData[field.id] = `[TESTE] ${field.label || 'Campo de texto'}`;
                break;
              case 'email':
                testSubmissionData[field.id] = 'teste@exemplo.com';
                break;
              case 'number':
                testSubmissionData[field.id] = '123';
                break;
              case 'date':
                testSubmissionData[field.id] = new Date().toISOString().split('T')[0];
                break;
              case 'select':
              case 'radio':
                testSubmissionData[field.id] = field.options?.[0] || 'Opção 1';
                break;
              case 'checkbox':
                testSubmissionData[field.id] = field.options?.slice(0, 2) || ['Opção 1', 'Opção 2'];
                break;
              case 'repeater': {
                const subFields = field.properties?.subFields || [];
                const row: Record<string, any> = {};
                subFields.forEach((sf: any) => {
                  row[sf.id] = sf.type === 'number' ? '10' : `[TESTE] ${sf.label}`;
                });
                testSubmissionData[field.id] = [row];
                break;
              }
              default:
                testSubmissionData[field.id] = `[TESTE] Valor de exemplo`;
            }
          }
        });
      }

      // Criar objeto de dados de teste no formato esperado por getDefaultMessage
      const testData = {
        submission: {
          id: 'test-' + Date.now(),
          formId: 'test-form',
          status: 'pending',
          createdAt: new Date().toISOString(),
          submissionData: testSubmissionData
        },
        form: {
          title: formTitle || 'Formulário de Teste',
          formSchema: formSchema
        },
        submitter: {
          name: 'Usuário de Teste',
          email: 'teste@exemplo.com'
        }
      };

      const messageBase = await this.getDefaultMessage('submission', testData, selectedFields);

      if (channels && channels.length > 0) {
        const sendPromises = channels.map(async (channel) => {
          return this.postToRecipient(botToken, channel.trim(), messageBase, 'test', 'test-' + Date.now());
        });

        const results = await Promise.all(sendPromises);
        const success = results.some(result => result === true);
        logger.info('Resultado do envio de mensagens de teste', {
          total: results.length,
          successCount: results.filter(r => r === true).length,
          finalResult: success
        });
        return success;
      }

      // Se não há canais configurados, apenas validar token (já validado acima)
      // Retornar true pois o token é válido
      return true;
    } catch (error: any) {
      logger.error('Erro ao testar conexão Slack:', error);
      return false;
    }
  }
}
