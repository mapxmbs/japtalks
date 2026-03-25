import { logger } from '../../utils/logger';
import { N8NIntegrationConfig } from './integrationService';
import { prisma } from '../../lib/prisma';
import { getSupabase, FILES_BUCKET } from '../../lib/supabase';

export class N8NService {
  /**
   * Formatar valor de campo repeater (array de objetos) em texto legível.
   * Usa os labels dos subFields definidos no schema do formulário.
   */
  private static formatRepeaterValue(
    value: any[],
    formFields: any[],
    uniqueName: string
  ): string {
    if (!Array.isArray(value) || value.length === 0) return '';

    const field = formFields.find((f: any) => f.name === uniqueName || f.id === uniqueName);
    const subFields: Array<{ id: string; label: string }> = field?.properties?.subFields || [];

    return value.map((row: Record<string, any>, idx: number) => {
      if (subFields.length > 0) {
        const parts = subFields.map(sf => `${sf.label}: ${row[sf.id] ?? ''}`);
        return `${idx + 1}. ${parts.join(' | ')}`;
      }
      const parts = Object.entries(row).map(([k, v]) => `${k}: ${v ?? ''}`);
      return `${idx + 1}. ${parts.join(' | ')}`;
    }).join('\n');
  }

  /**
   * Verifica se um valor é um array de objetos (dado de repeater)
   */
  private static isRepeaterValue(value: any): boolean {
    return Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && value[0] !== null && !Array.isArray(value[0]);
  }

  /**
   * Converter IDs de arquivos em signed URLs
   * @param fileIds - String com ID único ou array de IDs
   * @returns Array de signed URLs (expiração: 7 dias)
   */
  private static async convertFileIdsToUrls(fileIds: string | string[]): Promise<string[]> {
    try {
      // Normalizar para array
      const ids = Array.isArray(fileIds) ? fileIds : [fileIds];
      const urls: string[] = [];

      for (const fileId of ids) {
        if (!fileId || typeof fileId !== 'string') {
          logger.warn('ID de arquivo inválido detectado', { fileId });
          continue;
        }

        try {
          // Buscar arquivo no banco
          const file = await prisma.file.findUnique({
            where: { id: fileId },
            select: { path: true, filename: true }
          });

          if (!file) {
            logger.warn('Arquivo não encontrado no banco', { fileId });
            continue;
          }

          // Gerar signed URL com expiração de 7 dias (604800 segundos)
          const { data: signedUrlData, error } = await getSupabase().storage
            .from(FILES_BUCKET)
            .createSignedUrl(file.path, 604800);

          if (error) {
            logger.error('Erro ao gerar signed URL', {
              fileId,
              path: file.path,
              error: error.message
            });
            continue;
          }

          if (signedUrlData?.signedUrl) {
            urls.push(signedUrlData.signedUrl);
            logger.debug('Signed URL gerada com sucesso', {
              fileId,
              filename: file.filename,
              expiresIn: '7 dias'
            });
          }
        } catch (fileError: any) {
          logger.error('Erro ao processar arquivo individual', {
            fileId,
            error: fileError.message
          });
        }
      }

      return urls;
    } catch (error: any) {
      logger.error('Erro ao converter IDs de arquivo em URLs', {
        fileIds,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Enviar webhook para N8N
   */
  static async sendWebhook(
    config: N8NIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<boolean> {
    try {
      const { webhookUrl, method = 'POST', headers = {}, bodyTemplate } = config;
      const { submission, form, submitter, approver, approved } = data;

      if (!webhookUrl) {
        logger.warn('N8N webhook URL não configurado');
        return false;
      }

      logger.debug('🔍 Configuração N8N recebida', {
        hasBodyTemplate: !!bodyTemplate,
        bodyTemplateLength: bodyTemplate?.length || 0,
        bodyTemplatePreview: bodyTemplate?.substring(0, 200) || 'N/A',
        webhookUrl: webhookUrl.substring(0, 50) + '...'
      });

      // Preparar body do webhook
      let body: any = {};
      
      // Se não houver bodyTemplate, tentar gerar um automaticamente usando o mapeamento JotForm
      let finalBodyTemplate = bodyTemplate;
      if (!finalBodyTemplate || !finalBodyTemplate.trim() || finalBodyTemplate === '{}') {
        const jotformQidMapping = form?.formSchema?.metadata?.jotformQidMapping || {};
        if (jotformQidMapping && Object.keys(jotformQidMapping).length > 0) {
          // Gerar template compatível com JotForm
          const { IntegrationImporter } = await import('../jotform/integrationImporter');
          // Garantir que os valores sejam strings (corrigir tipo TypeScript)
          const fieldNameMap = new Map<string, string>();
          Object.entries(jotformQidMapping).forEach(([qid, uniqueName]) => {
            if (typeof uniqueName === 'string') {
              fieldNameMap.set(qid, uniqueName);
            }
          });
          finalBodyTemplate = IntegrationImporter.generateJotFormCompatibleTemplate(fieldNameMap);
          logger.info('📝 BodyTemplate gerado automaticamente (não estava salvo)', {
            fieldCount: fieldNameMap.size,
            templateLength: finalBodyTemplate.length
          });
        }
      }

      // Buscar mapeamentos JotForm (se existirem)
      const jotformQidMapping = form?.formSchema?.metadata?.jotformQidMapping || {};
      // Mapeamento detalhado com nomes originais e tipos: { "30": { uniqueName: "motorista", jotformOriginalName: "motorista", type: "control_textbox" }, ... }
      const jotformFieldMapping = form?.formSchema?.metadata?.jotformFieldMapping || {};
      const hasJotFormMapping = Object.keys(jotformFieldMapping).length > 0 || Object.keys(jotformQidMapping).length > 0;
      
      logger.debug('Processando webhook N8N', {
        hasFormSchema: !!form?.formSchema,
        hasMetadata: !!form?.formSchema?.metadata,
        hasQidMapping: Object.keys(jotformQidMapping).length > 0,
        hasDetailedMapping: Object.keys(jotformFieldMapping).length > 0,
        qidMappingSize: Object.keys(jotformQidMapping).length,
        detailedMappingSample: Object.entries(jotformFieldMapping).slice(0, 3),
        hasBodyTemplate: !!finalBodyTemplate && finalBodyTemplate !== '{}',
        submissionDataKeys: Object.keys(submission.submissionData as Record<string, any> || {})
      });
      
      // Expandir submissionData para incluir campos no formato JotForm (q{QID}_{nomeUnico})
      const submissionData = submission.submissionData as Record<string, any> || {};
      
      // Tipos de campos que são upload de arquivos
      const uploadFieldTypes = ['control_fileupload', 'control_signature', 'control_image'];
      
      if (hasJotFormMapping) {
        // Criar body no formato JotForm (compatível com N8N existente)
        const prettyParts: string[] = [];
        
        // Construir objeto com campos no formato JotForm
        body = {
          formID: submission.formId,
          submissionID: submission.id,
          formTitle: form?.title || 'Formulário',
          username: submitter?.name || 'Usuário',
          event: event,
          type: "WEB",
          action: "",
          customParams: "",
          product: "",
          customTitle: "",
          documentID: "",
          teamID: "",
          subject: "",
          isSilent: "",
          customBody: "",
          fromTable: "",
          appID: "",
          unread: "",
          parent: "",
          ip: ""
        };
        
        // Usar mapeamento detalhado se disponível, senão fallback para mapeamento simples
        const mappingEntries: Array<[string, { uniqueName: string; jotformOriginalName: string; type: string; aliases?: string[] }]> = 
          Object.keys(jotformFieldMapping).length > 0
            ? Object.entries(jotformFieldMapping).map(([qid, mapping]: [string, any]) => [qid, mapping as { uniqueName: string; jotformOriginalName: string; type: string; aliases?: string[] }])
            : Object.entries(jotformQidMapping).map(([qid, uniqueName]: [string, any]) => [qid, { uniqueName: String(uniqueName), jotformOriginalName: String(uniqueName), type: 'text' }]);
        
        const formFields = form?.formSchema?.fields || [];
        
        // Adicionar campos no formato JotForm EXATO: q30_motorista (camelCase preservado!)
        for (const [qid, mapping] of mappingEntries) {
          const uniqueName = mapping.uniqueName;
          const jotformOriginalName = mapping.jotformOriginalName;
          const fieldType = mapping.type;
          
          // IMPORTANTE: Usar nome ORIGINAL do JotForm (preserva camelCase)
          // Ex: q5_numeroDa (não q5_numeroda)
          const jotformFieldName = `q${qid}_${jotformOriginalName}`;
          let value = submissionData[uniqueName] ?? (mapping as any).defaultValue ?? '';

          // Upload ANTES de repeater: arrays de file metadata ({id, path, mimeType, ...})
          // também passam em isRepeaterValue, então precisam ser tratados primeiro
          const isUploadField = uploadFieldTypes.includes(fieldType);
          const looksLikeFileArray = Array.isArray(value) && value.length > 0 
            && typeof value[0] === 'object' && value[0] !== null 
            && ('mimeType' in value[0] || 'originalName' in value[0] || 'filename' in value[0]);

          if (isUploadField || looksLikeFileArray) {
            // Guardar raw para referência
            body[`${jotformFieldName}_raw`] = value;

            // Extrair IDs dos arquivos a partir dos objetos de metadata
            let fileIds: string[] = [];
            if (Array.isArray(value)) {
              fileIds = value.map((item: any) => {
                if (typeof item === 'object' && item !== null && item.id) return item.id;
                if (typeof item === 'string') return item;
                return null;
              }).filter(Boolean) as string[];
            } else if (typeof value === 'string' && value) {
              fileIds = [value];
            }

            const urls = await this.convertFileIdsToUrls(fileIds);
            value = urls;

            body[jotformOriginalName] = value;

            logger.debug(`Campo de upload processado: ${jotformOriginalName}`, {
              qid,
              jotformFieldName,
              fileIdsExtracted: fileIds,
              urlsCount: value.length,
              urls: value
            });
          } else if (this.isRepeaterValue(value)) {
            const formatted = this.formatRepeaterValue(value, formFields, uniqueName);
            body[`${jotformFieldName}_raw`] = value;
            body[`${jotformOriginalName}_formatted`] = formatted;
            value = formatted;
            logger.debug(`Campo repeater formatado: ${jotformOriginalName}`, {
              qid,
              rowCount: (value as any).length || 0
            });
          }
          
          // Se for campo de data, formatar para formato legível
          if (fieldType === 'control_date' || fieldType === 'control_birthdate') {
            // Verificar se value é uma string de data válida
            if (value && typeof value === 'string') {
              try {
                const date = new Date(value);
                // Formatar data para DD/MM/YYYY
                if (!isNaN(date.getTime())) {
                  value = date.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric'
                  });
                }
              } catch (error: any) {
                logger.warn('Erro ao formatar data', { value, error: error.message });
              }
            }
          }
          
          // Se for campo de datetime, formatar para formato legível
          if (fieldType === 'control_datetime') {
            if (value && typeof value === 'string') {
              try {
                const date = new Date(value);
                // Formatar datetime para DD/MM/YYYY HH:MM
                if (!isNaN(date.getTime())) {
                  value = date.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  });
                }
              } catch (error: any) {
                logger.warn('Erro ao formatar datetime', { value, error: error.message });
              }
            }
          }
          
          // Adicionar com prefixo q{QID}_ (formato padrão JotForm)
          body[jotformFieldName] = value;
          
          // Adicionar aliases no body também
          const bodyAliases = (mapping as any).aliases;
          if (Array.isArray(bodyAliases)) {
            for (const alias of bodyAliases) {
              body[`q${qid}_${alias}`] = value;
            }
          }
          
          // Criar pretty format usando nome original
          const label = jotformOriginalName
            .charAt(0)
            .toUpperCase() + 
            jotformOriginalName
              .slice(1)
              .replace(/_/g, ' ')
              .replace(/([A-Z])/g, ' $1')
              .trim();
          
          // Para arrays, mostrar apenas os nomes dos arquivos
          const prettyValue = Array.isArray(value) 
            ? value.map((url: string) => {
                // Extrair nome do arquivo da URL
                const parts = url.split('/');
                return parts[parts.length - 1] || url;
              }).join(', ')
            : value;
          prettyParts.push(`${label}:${prettyValue}`);
        }
        
        // Criar rawRequest no formato JotForm (JSON stringificado)
        const rawRequestData: Record<string, any> = {
          formID: submission.formId,
          submissionID: submission.id,
          formTitle: form?.title || 'Formulário',
          submitter: {
            name: submitter?.name || 'Usuário',
            email: submitter?.email || ''
          },
          createdAt: submission.createdAt,
          updatedAt: submission.updatedAt
        };
        
        // Adicionar campos ao rawRequest (usando nomes ORIGINAIS do JotForm)
        for (const [qid, mapping] of mappingEntries) {
          const uniqueName = mapping.uniqueName;
          const jotformOriginalName = mapping.jotformOriginalName;
          const fieldType = mapping.type;
          const jotformFieldName = `q${qid}_${jotformOriginalName}`;
          
          let value = submissionData[uniqueName] ?? (mapping as any).defaultValue ?? '';
          
          // Upload ANTES de repeater (mesma lógica do body principal)
          const isUploadFieldRaw = uploadFieldTypes.includes(fieldType);
          const looksLikeFileArrayRaw = Array.isArray(value) && value.length > 0 
            && typeof value[0] === 'object' && value[0] !== null 
            && ('mimeType' in value[0] || 'originalName' in value[0] || 'filename' in value[0]);

          if (isUploadFieldRaw || looksLikeFileArrayRaw) {
            rawRequestData[`${jotformFieldName}_raw`] = value;

            let fileIds: string[] = [];
            if (Array.isArray(value)) {
              fileIds = value.map((item: any) => {
                if (typeof item === 'object' && item !== null && item.id) return item.id;
                if (typeof item === 'string') return item;
                return null;
              }).filter(Boolean) as string[];
            } else if (typeof value === 'string' && value) {
              fileIds = [value];
            }

            const urls = await this.convertFileIdsToUrls(fileIds);
            value = urls;
          } else if (this.isRepeaterValue(value)) {
            const formatted = this.formatRepeaterValue(value, formFields, uniqueName);
            rawRequestData[`${jotformFieldName}_raw`] = value;
            rawRequestData[`${jotformOriginalName}_formatted`] = formatted;
            value = formatted;
          }
          
          // Campos de data/datetime no rawRequest: formato universal JotForm
          // Compatível com .date (Saídas) e .day/.month/.year/.hour/.min (Expedição)
          if (fieldType === 'control_date' || fieldType === 'control_birthdate') {
            if (value && typeof value === 'string') {
              try {
                const dateStr = value.split('T')[0] ?? '';
                const dateParts = dateStr.split('-');
                value = {
                  date: value,
                  year: dateParts[0] || '',
                  month: dateParts[1] || '',
                  day: dateParts[2] || ''
                };
              } catch {
                value = { date: value };
              }
            }
          }
          
          if (fieldType === 'control_datetime') {
            if (value && typeof value === 'string') {
              try {
                const [datePart, timePart] = value.split('T');
                const dateParts = (datePart ?? '').split('-');
                const timeComponents = timePart ? timePart.split(':') : [];
                value = {
                  date: value,
                  year: dateParts[0] || '',
                  month: dateParts[1] || '',
                  day: dateParts[2] || '',
                  hour: timeComponents[0] || '',
                  min: timeComponents[1] || '',
                  time: timePart ? `${timeComponents[0] || '00'}:${timeComponents[1] || '00'}` : ''
                };
              } catch {
                value = { date: value, time: '' };
              }
            }
          }
          
          // Adicionar campo com prefixo q{QID}_{nome}
          rawRequestData[jotformFieldName] = value;
          
          // Adicionar aliases (mesmo valor com nomes alternativos) para compatibilidade
          // entre workflows que usam nomes JotForm diferentes para o mesmo campo
          const aliases = (mapping as any).aliases;
          if (Array.isArray(aliases)) {
            for (const alias of aliases) {
              rawRequestData[`q${qid}_${alias}`] = value;
            }
          }
          
          // Sempre incluir nome nativo (sem prefixo) para compatibilidade com
          // workflows adaptados ao formato nativo do JapForm
          if (!(uniqueName in rawRequestData)) {
            rawRequestData[uniqueName] = value;
          }
          
          // Para uploads, adicionar também pelo jotformOriginalName sem prefixo
          if (isUploadFieldRaw || looksLikeFileArrayRaw) {
            rawRequestData[jotformOriginalName] = value;
          }
        }
        
        body.rawRequest = JSON.stringify(rawRequestData);
        body.pretty = prettyParts.join(', ');
        
        logger.info('📝 Body JotForm gerado (formato exato)', {
          fieldCount: mappingEntries.length,
          bodyKeys: Object.keys(body).filter(k => k.startsWith('q')).length,
          uploadFieldsWithoutPrefix: Object.keys(body).filter(k => !k.startsWith('q') && !['formID', 'submissionID', 'formTitle', 'username', 'event', 'type', 'action', 'customParams', 'product', 'customTitle', 'documentID', 'teamID', 'subject', 'isSilent', 'customBody', 'fromTable', 'appID', 'unread', 'parent', 'ip', 'rawRequest', 'pretty'].includes(k)),
          hasRawRequest: !!body.rawRequest,
          hasPretty: !!body.pretty
        });
      } else if (finalBodyTemplate && finalBodyTemplate.trim() && finalBodyTemplate !== '{}') {
        // Se houver template customizado mas SEM mapeamento JotForm, usar substituição simples
        try {
          const variables: Record<string, any> = {
            event,
            submissionId: submission.id,
            formId: submission.formId,
            formTitle: form?.title || 'Formulário',
            submitterName: submitter?.name || 'Usuário',
            submitterEmail: submitter?.email || '',
            approverName: approver?.name || '',
            approved: approved || false,
            status: submission.status,
            submissionData: submissionData,
            createdAt: submission.createdAt,
            updatedAt: submission.updatedAt
          };
          
          // Adicionar campos individuais
          Object.entries(submissionData).forEach(([key, value]) => {
            variables[key] = value;
          });
          
          body = JSON.parse(this.replaceVariables(finalBodyTemplate, variables));
        } catch (error: any) {
          logger.error('Erro ao processar template N8N:', {
            error: error.message,
            bodyTemplate: bodyTemplate?.substring(0, 500)
          });
          body = await this.getDefaultBody(event, data);
        }
      } else {
        // Body padrão (quando não há template ou template está vazio)
        logger.warn('⚠️ Usando body padrão (sem bodyTemplate)', {
          hasBodyTemplate: !!bodyTemplate,
          bodyTemplateValue: bodyTemplate,
          formId: submission.formId,
          hasJotFormMapping: !!form?.formSchema?.metadata?.jotformQidMapping
        });
        body = await this.getDefaultBody(event, data);
      }

      // Fazer requisição HTTP
      const response = await fetch(webhookUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Não foi possível ler resposta');
        logger.error('Erro ao enviar webhook N8N:', {
          status: response.status,
          statusText: response.statusText,
          webhookUrl,
          errorResponse: errorText.substring(0, 500),
          bodySent: JSON.stringify(body).substring(0, 500)
        });
        return false;
      }

      logger.info('✅ Webhook N8N enviado com sucesso', {
        event,
        submissionId: submission.id,
        webhookUrl,
        bodySize: JSON.stringify(body).length,
        hasJotFormFields: Object.keys(body).some(k => k.startsWith('q') && k.includes('_'))
      });

      return true;
    } catch (error: any) {
      logger.error('Erro ao enviar webhook N8N:', {
        error: error.message,
        webhookUrl: config.webhookUrl
      });
      return false;
    }
  }

  /**
   * Detecta se um valor parece ser um array de metadados de arquivo (upload)
   */
  private static looksLikeFileArray(value: any): boolean {
    return Array.isArray(value) && value.length > 0
      && typeof value[0] === 'object' && value[0] !== null
      && ('mimeType' in value[0] || 'originalName' in value[0] || 'filename' in value[0]);
  }

  /**
   * Detecta se um valor é um array de UUIDs (file IDs de formulários nativos)
   */
  private static looksLikeUuidArray(value: any): boolean {
    if (!Array.isArray(value) || value.length === 0) return false;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return value.every((item: any) => typeof item === 'string' && uuidRegex.test(item));
  }

  /**
   * Retorna um Set com os nomes/IDs dos campos de upload no schema do formulário
   */
  private static getUploadFieldNames(formFields: any[]): Set<string> {
    const uploadTypes = new Set(['file', 'signature', 'image', 'control_fileupload', 'control_signature', 'control_image']);
    const names = new Set<string>();
    if (!Array.isArray(formFields)) return names;
    for (const field of formFields) {
      if (uploadTypes.has(field.type)) {
        if (field.name) names.add(field.name);
        if (field.id) names.add(field.id);
      }
    }
    return names;
  }

  /**
   * Processa submissionData para converter file IDs em signed URLs
   * e formatar campos de geolocalização.
   * Retorna uma cópia processada dos dados.
   */
  private static async processSubmissionData(
    submissionData: Record<string, any>,
    formFields?: any[]
  ): Promise<Record<string, any>> {
    const processed: Record<string, any> = {};
    const uploadFieldNames = this.getUploadFieldNames(formFields || []);

    for (const [key, value] of Object.entries(submissionData)) {
      // Pular campos internos duplicados (_field_...)
      if (key.startsWith('_field_')) continue;

      const isKnownUpload = uploadFieldNames.has(key);

      if (this.looksLikeFileArray(value)) {
        const fileIds = (value as any[])
          .map((item: any) => (typeof item === 'object' && item?.id) ? item.id : null)
          .filter(Boolean) as string[];

        const urls = await this.convertFileIdsToUrls(fileIds);

        processed[key] = urls;
        processed[`${key}_metadata`] = value;

        logger.debug(`Campo de upload processado (metadata objects): ${key}`, {
          fileIds,
          urlsCount: urls.length
        });
      } else if (isKnownUpload || this.looksLikeUuidArray(value)) {
        const fileIds = Array.isArray(value) ? value as string[] : (value ? [value as string] : []);
        const urls = await this.convertFileIdsToUrls(fileIds);

        processed[key] = urls;
        processed[`${key}_raw`] = value;

        logger.debug(`Campo de upload processado (UUID array): ${key}`, {
          fileIds,
          urlsCount: urls.length,
          detectedBy: isKnownUpload ? 'schema' : 'uuid-pattern'
        });
      } else if (
        value && typeof value === 'object' && !Array.isArray(value)
        && 'lat' in value && 'lng' in value
      ) {
        processed[key] = value;
        processed[`${key}_url`] = `https://www.google.com/maps?q=${value.lat},${value.lng}`;
      } else {
        processed[key] = value;
      }
    }

    return processed;
  }

  /**
   * Body padrão para webhook N8N (formulários nativos JAPForm)
   * Inclui rawRequest para compatibilidade com N8N Code nodes existentes
   */
  private static async getDefaultBody(
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<any> {
    const { submission, form, submitter, approver, approved } = data;

    const rawData = submission.submissionData as Record<string, any> || {};
    const formFields = form?.formSchema?.fields || [];
    const processedData = await this.processSubmissionData(rawData, formFields);

    // rawRequest com todos os campos processados (URLs de arquivo já resolvidas)
    const rawRequestData: Record<string, any> = {
      formID: submission.formId,
      submissionID: submission.id,
      formTitle: form?.title || 'Formulário',
      submitter: {
        name: submitter?.name || 'Usuário',
        email: submitter?.email || ''
      },
      createdAt: submission.createdAt,
      updatedAt: submission.updatedAt,
      ...processedData
    };

    const body: Record<string, any> = {
      event,
      timestamp: new Date().toISOString(),
      formID: submission.formId,
      submissionID: submission.id,
      formTitle: form?.title || 'Formulário',
      username: submitter?.name || 'Usuário',
      form: {
        id: form?.id || submission.formId,
        title: form?.title || 'Formulário'
      },
      submission: {
        id: submission.id,
        status: submission.status,
        data: processedData,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt
      },
      submitter: {
        id: submitter?.id || submission.submittedBy,
        name: submitter?.name || 'Usuário',
        email: submitter?.email || ''
      },
      // Campos do submission achatados no root para fácil acesso no N8N
      ...processedData,
      rawRequest: JSON.stringify(rawRequestData),
      ...(event !== 'submission' && {
        approver: {
          id: approver?.id || submission.approvedBy,
          name: approver?.name || '',
          email: approver?.email || ''
        },
        approved: approved || false,
        comments: submission.comments || null
      })
    };

    logger.info('📝 Body padrão gerado com rawRequest', {
      fieldCount: Object.keys(processedData).length,
      hasRawRequest: true,
      rootKeys: Object.keys(body).filter(k => !['event', 'timestamp', 'form', 'submission', 'submitter', 'rawRequest', 'formID', 'submissionID', 'formTitle', 'username'].includes(k))
    });

    return body;
  }

  /**
   * Substituir variáveis em template
   * Suporta variáveis simples: {{key}}
   * E propriedades aninhadas: {{key.property}} ou {{key.property.subproperty}}
   * IMPORTANTE: Detecta se a variável está dentro de uma string JSON e ajusta o escape
   */
  private static replaceVariables(template: string, variables: Record<string, any>): string {
    let result = template;
    
    // Função auxiliar para escapar valor para dentro de string JSON
    const escapeForJsonString = (value: any): string => {
      if (value === null || value === undefined) {
        return '';
      }
      if (typeof value === 'string') {
        // Escapar caracteres especiais para dentro de string JSON
        return value
          .replace(/\\/g, '\\\\')
          .replace(/"/g, '\\"')
          .replace(/\n/g, '\\n')
          .replace(/\r/g, '\\r')
          .replace(/\t/g, '\\t');
      }
      return String(value);
    };
    
    // Função auxiliar para obter valor como JSON (para valores fora de strings)
    const getJsonValue = (value: any): string => {
      return JSON.stringify(value);
    };
    
    // Primeiro, substituir propriedades aninhadas dentro de aspas (ex: "{{submissionData.motorista}}")
    const nestedInQuotesPattern = /"\{\{\s*(\w+(?:\.\w+)+)\s*\}\}"/g;
    result = result.replace(nestedInQuotesPattern, (_match, path) => {
      const parts = path.split('.');
      let value: any = variables;
      
      for (const part of parts) {
        if (value && typeof value === 'object' && part in value) {
          value = value[part];
        } else {
          return '""';
        }
      }
      
      // Manter as aspas externas e escapar o valor
      return `"${escapeForJsonString(value)}"`;
    });
    
    // Depois, substituir propriedades aninhadas fora de aspas (ex: {{rawRequest}})
    const nestedPattern = /\{\{\s*(\w+(?:\.\w+)+)\s*\}\}/g;
    result = result.replace(nestedPattern, (_match, path) => {
      const parts = path.split('.');
      let value: any = variables;
      
      for (const part of parts) {
        if (value && typeof value === 'object' && part in value) {
          value = value[part];
        } else {
          return 'null';
        }
      }
      
      return getJsonValue(value);
    });
    
    // Por último, substituir variáveis simples dentro de aspas (ex: "{{formId}}")
    Object.keys(variables).forEach(key => {
      const value = variables[key];
      
      // Tratamento especial para rawRequest: já é uma string JSON, então quando está dentro de aspas,
      // precisamos inserir o valor diretamente (escapando apenas para dentro de string JSON)
      if (key === 'rawRequest' && typeof value === 'string') {
        // Substituir dentro de aspas: "{{rawRequest}}" -> "valor_ja_escapado"
        // O valor já é uma string JSON, então precisamos escapar para dentro de outra string JSON
        const inQuotesPattern = new RegExp(`"\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}"`, 'g');
        result = result.replace(inQuotesPattern, `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
        
        // Substituir fora de aspas: {{rawRequest}} -> "valor_ja_escapado"
        const outQuotesPattern = new RegExp(`\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g');
        result = result.replace(outQuotesPattern, JSON.stringify(value));
      } else {
        const escapedValue = escapeForJsonString(value);
        
        // Substituir dentro de aspas
        const inQuotesPattern = new RegExp(`"\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}"`, 'g');
        result = result.replace(inQuotesPattern, `"${escapedValue}"`);
        
        // Substituir fora de aspas (se ainda não foi substituído)
        const outQuotesPattern = new RegExp(`\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g');
        result = result.replace(outQuotesPattern, getJsonValue(value));
      }
    });

    return result;
  }

  /**
   * Testar conexão com webhook N8N
   */
  static async testConnection(webhookUrl: string, method: string = 'POST'): Promise<boolean> {
    try {
      if (!webhookUrl || !webhookUrl.trim()) {
        logger.warn('N8N webhook URL vazio ou inválido');
        return false;
      }

      const testBody = {
        event: 'test',
        timestamp: new Date().toISOString(),
        message: 'Teste de conexão do JAPForm'
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos de timeout

      try {
        const response = await fetch(webhookUrl, {
          method,
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(testBody),
          signal: controller.signal
        });

        clearTimeout(timeoutId);
        return response.ok;
      } catch (fetchError: any) {
        clearTimeout(timeoutId);
        if (fetchError.name === 'AbortError') {
          logger.error('Timeout ao testar conexão N8N');
          return false;
        }
        throw fetchError;
      }
    } catch (error: any) {
      logger.error('Erro ao testar conexão N8N:', {
        error: error.message,
        webhookUrl: webhookUrl ? 'configurado' : 'não configurado'
      });
      return false;
    }
  }
}
