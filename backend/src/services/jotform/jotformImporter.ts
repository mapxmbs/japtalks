import * as fs from 'fs';
import * as path from 'path';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { JotFormApiClient } from './jotformApiClient';
import { FieldMapper } from './fieldMapper';
import { ConditionalLogicConverter } from './conditionalLogicConverter';
import { IntegrationImporter } from './integrationImporter';

type MappingEntry = { sector: string; stateIds: string[] };
let _jotformMapping: Record<string, MappingEntry> | null = null;

function loadJotformMapping(): Record<string, MappingEntry> {
  if (_jotformMapping) return _jotformMapping;
  try {
    const raw = fs.readFileSync(
      path.resolve(__dirname, '../../../config/jotform-mapping.json'),
      'utf-8'
    );
    _jotformMapping = JSON.parse(raw);
    return _jotformMapping!;
  } catch {
    logger.warn('jotform-mapping.json não encontrado, mapeamento automático desabilitado');
    _jotformMapping = {};
    return _jotformMapping;
  }
}

const FILLER_WORDS = ['de', 'do', 'da', 'dos', 'das', 'e', 'ou', 'para', 'com', 'em', 'no', 'na', 'nos', 'nas', 'ao', 'a', 'o', 'as', 'os'];

const CITY_STATE_PREFIXES = [
  'para', 'bvb', 'rbo', 'jipa', 'pvh', 'vha', 'msm', 'macapa',
  'rio branco', 'boa vista', 'manaus', 'porto velho', 'rondonia',
  'ro', 'clone of'
];

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripStateFromTitle(normalized: string): string {
  return normalized
    .replace(/\s*[-–—]\s*(?:ac|am|ap|ro|rr|pa)\s*$/i, '')
    .replace(/\s*\((?:ac|am|ap|ro|rr|pa)\)\s*$/i, '')
    .replace(/\s+(?:ac|am|ap|ro|rr|pa)\s*$/i, '')
    .trim();
}

function stripCityPrefix(normalized: string): string {
  let result = normalized;
  for (const prefix of CITY_STATE_PREFIXES) {
    const patterns = [
      new RegExp(`^${prefix}\\s*[-–—]\\s*`, 'i'),
      new RegExp(`^${prefix}\\s*/\\s*\\w+\\s*[-–—]\\s*`, 'i'),
    ];
    for (const pat of patterns) {
      result = result.replace(pat, '');
    }
  }
  return result.trim();
}

function stripFillerWords(normalized: string): string {
  return normalized
    .split(/\s+/)
    .filter(w => !FILLER_WORDS.includes(w))
    .join(' ');
}

function findMappingEntry(
  title: string,
  mapping: Record<string, MappingEntry>
): MappingEntry | null {
  const normalized = normalizeTitle(title);
  const keys = Object.keys(mapping);

  if (mapping[normalized]) return mapping[normalized];

  const withoutState = stripStateFromTitle(normalized);
  if (withoutState !== normalized && mapping[withoutState]) return mapping[withoutState];

  const withoutPrefix = stripCityPrefix(normalized);
  if (withoutPrefix !== normalized && mapping[withoutPrefix]) return mapping[withoutPrefix];

  const withoutPrefixAndState = stripStateFromTitle(withoutPrefix);
  if (withoutPrefixAndState !== withoutPrefix && mapping[withoutPrefixAndState]) return mapping[withoutPrefixAndState];

  const variants = [...new Set([normalized, withoutState, withoutPrefix, withoutPrefixAndState])];
  for (const variant of variants) {
    const noFiller = stripFillerWords(variant);
    for (const key of keys) {
      if (stripFillerWords(key) === noFiller) return mapping[key] ?? null;
    }
  }

  for (const key of keys) {
    for (const variant of variants) {
      if (variant.startsWith(key + ' ') || variant.startsWith(key + ' - ')) {
        return mapping[key] ?? null;
      }
    }
  }

  for (const key of keys) {
    const keyNoFiller = stripFillerWords(key);
    if (keyNoFiller.length < 4) continue;
    for (const variant of variants) {
      const variantNoFiller = stripFillerWords(variant);
      if (variantNoFiller.length < 4) continue;
      if (variantNoFiller.includes(keyNoFiller) || keyNoFiller.includes(variantNoFiller)) {
        return mapping[key] ?? null;
      }
    }
  }

  return null;
}

export interface ImportOptions {
  importIntegrations?: boolean;
  importConditionalLogic?: boolean;
  importAsPublished?: boolean;
  sectorId?: string;
}

export interface ImportResult {
  form: any;
  integrations: any[];
  warnings: string[];
  errors: string[];
}

/**
 * Serviço principal para importar formulários do JotForm para JAPFORM
 */
export class JotFormImporter {
  private apiClient: JotFormApiClient;

  constructor(apiKey: string, customDomain?: string) {
    this.apiClient = new JotFormApiClient(apiKey, customDomain);
  }

  /**
   * Delay helper para evitar rate limiting
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Testar conexão com a API do JotForm
   */
  async testConnection(): Promise<boolean> {
    return await this.apiClient.testConnection();
  }

  /**
   * Listar formulários disponíveis no JotForm
   */
  async listForms(): Promise<any[]> {
    return await this.apiClient.getForms();
  }

  /**
   * Buscar labels (etiquetas) do JotForm com mapeamento formId → labels
   */
  async getLabels(): Promise<Map<string, Array<{ id: string; name: string; color?: string }>>> {
    return await this.apiClient.getLabelsWithResources();
  }

  /**
   * Obter detalhes de um formulário do JotForm (sem importar)
   * Otimizado: faz requisições em grupos pequenos para não sobrecarregar a API
   * O rate limiter global serializa as requisições, mas fazemos em grupos para ser mais eficiente
   */
  async getFormDetails(formId: string): Promise<any> {
    // Fazer todas as requisições em paralelo
    // O rate limiter global serializa automaticamente, então não precisamos de delays manuais
    const [form, questions, conditionalLogic, webhooks, emailSettings] = await Promise.all([
      this.apiClient.getForm(formId),
      this.apiClient.getQuestions(formId),
      this.apiClient.getConditionalLogic(formId),
      this.apiClient.getWebhooks(formId),
      this.apiClient.getEmailSettings(formId)
    ]);

    return {
      form,
      questions,
      conditionalLogic,
      webhooks,
      emailSettings,
      fieldsCount: Object.keys(questions).length,
      integrationsCount: webhooks.length + (emailSettings ? 1 : 0)
    };
  }

  /**
   * Importar um formulário do JotForm para JAPFORM
   */
  async importForm(
    jotformFormId: string,
    targetUserId: string,
    options?: ImportOptions
  ): Promise<ImportResult> {
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      logger.info('Iniciando importação do formulário JotForm', {
        jotformFormId,
        targetUserId
      });

      // 0. Verificar se este formulário já foi importado anteriormente
      const existingForms = await prisma.form.findMany({
        where: { createdBy: targetUserId },
        select: { id: true, title: true, formSchema: true }
      });

      const alreadyImported = existingForms.find((f: any) => {
        const metadata = (f.formSchema as any)?.metadata;
        return metadata?.jotformFormId === jotformFormId;
      });

      if (alreadyImported) {
        warnings.push(`Formulário JotForm ${jotformFormId} já foi importado anteriormente (ID: ${alreadyImported.id}, Título: "${alreadyImported.title}"). Uma nova cópia será criada.`);
        logger.warn('Formulário JotForm já foi importado anteriormente', {
          jotformFormId,
          existingFormId: alreadyImported.id,
          existingTitle: alreadyImported.title
        });
      }

      // 1. Buscar dados críticos primeiro (form + questions), depois opcionais
      const [jotformForm, jotformQuestions] = await Promise.all([
        this.apiClient.getForm(jotformFormId),
        this.apiClient.getQuestions(jotformFormId),
      ]);

      // Endpoints opcionais: falha individual não impede importação
      const [
        jotformConditionalLogic,
        jotformWebhooks,
        jotformEmailSettings,
        jotformAllIntegrations,
        jotformProperties,
      ] = await Promise.all([
        this.apiClient.getConditionalLogic(jotformFormId).catch((e: any) => {
          warnings.push(`Lógica condicional não pôde ser importada: ${e.message}`);
          return {} as Record<string, any>;
        }),
        this.apiClient.getWebhooks(jotformFormId).catch((e: any) => {
          warnings.push(`Webhooks não puderam ser importados: ${e.message}`);
          return [] as any[];
        }),
        this.apiClient.getEmailSettings(jotformFormId).catch((e: any) => {
          warnings.push(`Configurações de email não puderam ser importadas: ${e.message}`);
          return null;
        }),
        this.apiClient.getAllIntegrations(jotformFormId).catch(() => {
          logger.debug('Integrações não disponíveis', { formId: jotformFormId });
          return [] as any[];
        }),
        this.apiClient.getFormProperties(jotformFormId).catch((e: any) => {
          warnings.push(`Propriedades do formulário não puderam ser importadas: ${e.message}`);
          return {} as any;
        }),
      ]);

      // Extrair Google Sheets das integrações gerais
      const jotformGoogleSheets = jotformAllIntegrations.find((i: any) =>
        i.type === 'googlesheets' || i.type === 'google_sheets' || i.type === 'Google Sheets' ||
        i.name?.toLowerCase().includes('google sheets')
      ) || null;

      logger.debug('Integrações encontradas no JotForm', {
        jotformFormId,
        webhooksCount: Array.isArray(jotformWebhooks) ? jotformWebhooks.length : 0,
        hasEmailSettings: !!jotformEmailSettings,
        hasGoogleSheets: !!jotformGoogleSheets,
        allIntegrationsCount: jotformAllIntegrations.length,
        slackCount: jotformAllIntegrations.filter((i: any) =>
          i.type === 'slack' || i.type === 'Slack' || i.name?.toLowerCase().includes('slack')
        ).length
      });

      // 2. Converter campos e preservar nomes únicos
      const { fields, fieldNameMap, fieldMappingDetailed, warnings: fieldWarnings } = FieldMapper.convertJotFormFields(jotformQuestions);
      warnings.push(...fieldWarnings);

      logger.debug('Campos convertidos', {
        count: fields.length,
        fieldNameMapSize: fieldNameMap.size
      });

      // 2.5. Verificar se as condições estão dentro das propriedades
      let conditionsFromProperties: Record<string, any> = {};

      if (jotformProperties) {
        if (jotformProperties.conditions && Array.isArray(jotformProperties.conditions)) {
          logger.debug('Array de condições encontrado nas propriedades', {
            conditionsCount: jotformProperties.conditions.length
          });
          
          // Converter array de condições para o formato esperado
          conditionsFromProperties = ConditionalLogicConverter.convertConditionsArray(
            jotformProperties.conditions,
            fieldNameMap
          );
          
          logger.debug('Condições convertidas do array', {
            convertedCount: Object.keys(conditionsFromProperties).length
          });
        } else if (jotformProperties.conditions && typeof jotformProperties.conditions === 'object' && !Array.isArray(jotformProperties.conditions)) {
          conditionsFromProperties = jotformProperties.conditions;
        } else if (jotformProperties.conditionalLogic && typeof jotformProperties.conditionalLogic === 'object' && !Array.isArray(jotformProperties.conditionalLogic)) {
          conditionsFromProperties = jotformProperties.conditionalLogic;
        }
      }

      // 2.6. Extrair condições das próprias questões
      // O JotForm pode armazenar condições dentro das questões
      const conditionsFromQuestions: Record<string, any> = {};

      Object.entries(jotformQuestions).forEach(([qid, question]: [string, any]) => {
        // Verificar diferentes propriedades onde condições podem estar
        const conditionData = question.showWhen || 
                              question.conditional || 
                              question.visibility ||
                              question.dependents ||
                              (question.properties && question.properties.showWhen);
        
        if (conditionData) {
          logger.debug('Condição encontrada dentro da questão', {
            qid,
            questionLabel: question.text || question.name,
            hasShowWhen: !!question.showWhen,
            hasConditional: !!question.conditional,
            hasVisibility: !!question.visibility,
            hasDependents: !!question.dependents,
            conditionData
          });
          
          // Se já existe condição para este QID, mesclar
          if (!conditionsFromQuestions[qid]) {
            conditionsFromQuestions[qid] = conditionData;
          }
        }
        
        // Verificar se há dependents (campos que dependem desta questão)
        if (question.dependents && Array.isArray(question.dependents) && question.dependents.length > 0) {
          question.dependents.forEach((dependentQid: string) => {
            if (!conditionsFromQuestions[dependentQid]) {
              conditionsFromQuestions[dependentQid] = {
                name: qid,
                action: 'show',
                operator: 'is',
                value: '',
                dependents: [dependentQid]
              };
            }
          });
        }
      });

      // Mesclar todas as fontes de condições
      const allConditionalLogic = {
        ...jotformConditionalLogic,
        ...conditionsFromProperties,
        ...conditionsFromQuestions
      };

      const totalConditions = Object.keys(allConditionalLogic).length;

      // 3. Aplicar lógica condicional (se habilitado nas opções)
      if (options?.importConditionalLogic === false) {
        logger.info('Importação de lógica condicional desabilitada pelo usuário');
      } else if (totalConditions > 0) {
        ConditionalLogicConverter.applyConditionalLogicToFields(
          fields,
          allConditionalLogic,
          fieldNameMap
        );
        logger.info('Lógica condicional aplicada', { totalConditions });
      }

      // 3.5. Buscar setor e stateIds do mapeamento estático (tem prioridade sobre labels)
      const mapping = loadJotformMapping();
      const mappingEntry = findMappingEntry(jotformForm.title || '', mapping);
      let resolvedSectorId = options?.sectorId || null;
      let resolvedStateIds: string[] = [];

      if (mappingEntry) {
        resolvedStateIds = mappingEntry.stateIds;
        try {
          let sector = await prisma.sector.findFirst({
            where: { name: { equals: mappingEntry.sector, mode: 'insensitive' } }
          });
          if (!sector) {
            sector = await prisma.sector.create({
              data: { name: mappingEntry.sector, color: '#202121', isActive: true }
            });
            logger.info('Setor criado via mapeamento estático', { name: sector.name, id: sector.id });
          }
          resolvedSectorId = sector.id;
        } catch (err: any) {
          warnings.push(`Erro ao resolver setor "${mappingEntry.sector}": ${err.message}`);
        }
        logger.info('Mapeamento estático aplicado (prioridade sobre label)', {
          title: jotformForm.title,
          sector: mappingEntry.sector,
          stateIds: mappingEntry.stateIds,
          labelOverridden: !!options?.sectorId && options.sectorId !== resolvedSectorId
        });
      } else {
        logger.debug('Formulário não encontrado no mapeamento estático, usando label/fallback', {
          title: jotformForm.title,
          normalizedTitle: normalizeTitle(jotformForm.title || ''),
          labelSectorId: options?.sectorId || null
        });
      }

      // 4. Criar formulário no JAPFORM
      // Extrair configurações de tema e estilo do JotForm (se disponível)
      const formSettings: any = {
        allowMultipleSubmissions: jotformForm.allowMultipleSubmissions !== false,
        successMessage: jotformForm.successMessage || jotformProperties?.successMessage || 'Formulário enviado com sucesso!',
        successPageDescription: jotformForm.successPageDescription || jotformProperties?.successPageDescription || null,
        stateIds: resolvedStateIds
      };

      // Adicionar propriedades de tema se disponíveis
      if (jotformProperties) {
        if (jotformProperties.theme || jotformProperties.themeID || jotformProperties.defaultTheme) {
          formSettings.theme = jotformProperties.theme || jotformProperties.themeID || jotformProperties.defaultTheme;
        }
        if (jotformProperties.formWidth) {
          formSettings.formWidth = jotformProperties.formWidth;
        }
        if (jotformProperties.backgroundColor || jotformProperties.background) {
          formSettings.backgroundColor = jotformProperties.backgroundColor || jotformProperties.background;
        }
      }

      // Converter mapeamento detalhado para objeto serializável
      // Formato: { "30": { uniqueName: "motorista", jotformOriginalName: "motorista", type: "control_textbox" }, ... }
      const jotformFieldMappingDetailed: Record<string, { uniqueName: string; jotformOriginalName: string; type: string }> = {};
      fieldMappingDetailed.forEach((mapping, qid) => {
        jotformFieldMappingDetailed[qid] = mapping;
      });

      // 4+5. Criar formulário e integrações em transação atômica
      const { form, integrations } = await prisma.$transaction(async (tx) => {
        const createdForm = await tx.form.create({
          data: {
            title: jotformForm.title || `Formulário Importado ${Date.now()}`,
            description: jotformForm.description || null,
            formSchema: {
              fields,
              settings: formSettings,
              metadata: {
                jotformFormId: jotformFormId,
                jotformQidMapping: Object.fromEntries(fieldNameMap),
                jotformFieldMapping: jotformFieldMappingDetailed
              }
            },
            createdBy: targetUserId,
            sectorId: resolvedSectorId,
            isPublished: options?.importAsPublished === false ? false : jotformForm.status === 'ENABLED',
            isActive: true
          }
        });

        logger.info('Formulário criado no JAPFORM', { formId: createdForm.id });

        const createdIntegrations: any[] = [];

        if (options?.importIntegrations === false) {
          logger.info('Importação de integrações desabilitada pelo usuário');
        } else {

        logger.debug('Iniciando importação de integrações', {
          formId: createdForm.id,
          webhooksReceived: Array.isArray(jotformWebhooks) ? jotformWebhooks.length : (jotformWebhooks ? 1 : 0),
          hasEmailSettings: !!jotformEmailSettings,
          hasGoogleSheets: !!jotformGoogleSheets
        });

      // 5.1. Webhooks (N8N)
      // Garantir que jotformWebhooks seja um array
      let webhooksArray = Array.isArray(jotformWebhooks) 
        ? jotformWebhooks 
        : (jotformWebhooks && typeof jotformWebhooks === 'object' 
            ? Object.values(jotformWebhooks) 
            : []);

      // Normalizar webhooks: se for string (URL), converter para objeto
      // O endpoint /webhooks pode retornar apenas URLs como strings
      webhooksArray = webhooksArray.map((webhook: any) => {
        // Se for apenas uma string (URL), converter para objeto
        if (typeof webhook === 'string') {
          return {
            url: webhook,
            status: 'ENABLED', // Assumir habilitado se está no endpoint
            events: ['form_submit'] // Evento padrão
          };
        }
        // Se já for objeto, retornar como está
        return webhook;
      });

      logger.debug('Webhooks processados', { 
        formId: createdForm.id,
        arrayLength: webhooksArray.length
      });

      for (const webhook of webhooksArray) {
        try {
          const webhookUrl = typeof webhook === 'string' ? webhook : webhook.url;
          const webhookStatus = webhook.status || 'ENABLED';
          
          if (webhookUrl && (webhookStatus === 'ENABLED' || !webhook.status)) {
            const webhookObj = typeof webhook === 'string' 
              ? { url: webhook, status: 'ENABLED', events: ['form_submit'] }
              : webhook;
              
            const n8nConfig = IntegrationImporter.convertJotFormWebhookToN8N(webhookObj, fieldNameMap);
            
            const integration = await tx.formIntegration.create({
              data: {
                formId: createdForm.id,
                type: 'n8n',
                config: n8nConfig as any,
                isActive: true
              }
            });

            createdIntegrations.push(integration);
            logger.info('Integração N8N criada', { 
              integrationId: integration.id,
              webhookUrl: webhookUrl
            });
          }
        } catch (error: any) {
          const errorMsg = `Erro ao importar webhook: ${error.message}`;
          errors.push(errorMsg);
          logger.error(errorMsg, { webhook, error: error.message });
        }
      }

      // 5.2. Email notifications
      const emailSettingsArray = Array.isArray(jotformEmailSettings) 
        ? jotformEmailSettings 
        : (jotformEmailSettings ? [jotformEmailSettings] : []);

      for (const emailSetting of emailSettingsArray) {
        try {
          if (!emailSetting || !emailSetting.enabled) {
            continue;
          }

          const emailConfig = IntegrationImporter.convertJotFormEmail(emailSetting);

          if (emailConfig.recipients.length > 0) {
            const integration = await tx.formIntegration.create({
              data: {
                formId: createdForm.id,
                type: 'email',
                config: emailConfig as any,
                isActive: true
              }
            });

            createdIntegrations.push(integration);
            logger.info('Integração Email criada', { 
              integrationId: integration.id,
              recipientsCount: emailConfig.recipients.length
            });
          } else {
            warnings.push(`Configuração de email encontrada, mas sem destinatários válidos (to: ${emailSetting.to})`);
          }
        } catch (error: any) {
          const errorMsg = `Erro ao importar configuração de email: ${error.message}`;
          errors.push(errorMsg);
          logger.error(errorMsg, { error: error.message });
        }
      }

      // 5.3. Google Sheets (se configurado)
      if (jotformGoogleSheets) {
        try {
          const sheetsConfig = IntegrationImporter.convertJotFormGoogleSheets(jotformGoogleSheets);
          
          if (sheetsConfig) {
            const integration = await tx.formIntegration.create({
              data: {
                formId: createdForm.id,
                type: 'google_sheets',
                config: sheetsConfig as any,
                isActive: false
              }
            });

            createdIntegrations.push(integration);
            warnings.push('Integração Google Sheets importada, mas precisa ser reautorizada (OAuth)');
            logger.info('Integração Google Sheets criada (pendente OAuth)', {
              integrationId: integration.id
            });
          }
        } catch (error: any) {
          const errorMsg = `Erro ao importar integração Google Sheets: ${error.message}`;
          errors.push(errorMsg);
          logger.error(errorMsg, { error: error.message });
        }
      }

      // 5.4. Slack integrations
      const jotformSlackIntegrations = (jotformAllIntegrations || []).filter((i: any) =>
        i.type === 'slack' || i.type === 'Slack' || i.name?.toLowerCase().includes('slack')
      );

      for (const slackIntegration of jotformSlackIntegrations) {
        try {
          const slackConfig = IntegrationImporter.convertJotFormSlack(slackIntegration);
          if (slackConfig) {
            const integration = await tx.formIntegration.create({
              data: {
                formId: createdForm.id,
                type: 'slack',
                config: slackConfig as any,
                isActive: false
              }
            });

            createdIntegrations.push(integration);
            warnings.push(`Integração Slack importada (canal: ${slackConfig.channel || slackConfig.channels?.[0] || 'não especificado'}), mas precisa ser autorizada via OAuth`);
            logger.info('Integração Slack criada (pendente OAuth)', {
              integrationId: integration.id,
              channels: slackConfig.channels
            });
          }
        } catch (error: any) {
          const errorMsg = `Erro ao importar integração Slack: ${error.message}`;
          errors.push(errorMsg);
          logger.error(errorMsg, { error: error.message });
        }
      }

      } // fim do bloco de integrações habilitadas

        return { form: createdForm, integrations: createdIntegrations };
      }); // fim da transação

      logger.info('Importação concluída', {
        formId: form.id,
        integrationsCount: integrations.length,
        warningsCount: warnings.length,
        errorsCount: errors.length
      });

      return {
        form,
        integrations,
        warnings,
        errors
      };
    } catch (error: any) {
      logger.error('Erro ao importar formulário do JotForm', {
        jotformFormId,
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }

  /**
   * Atualizar integrações de formulários já importados (sem duplicar formulários)
   * Busca integrações do JotForm e cria apenas as que não existem no JAPFORM.
   */
  async updateFormIntegrations(
    jotformFormId: string,
    japformFormId: string
  ): Promise<{ created: any[]; skipped: string[]; warnings: string[]; errors: string[] }> {
    const created: any[] = [];
    const skipped: string[] = [];
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      logger.info('Atualizando integrações do formulário', { jotformFormId, japformFormId });

      // 1. Buscar formulário JAPFORM com schema (para fieldNameMap)
      const japformForm = await prisma.form.findUnique({
        where: { id: japformFormId },
        select: { id: true, title: true, formSchema: true }
      });

      if (!japformForm) {
        errors.push(`Formulário JAPFORM ${japformFormId} não encontrado`);
        return { created, skipped, warnings, errors };
      }

      const formSchema = japformForm.formSchema as any;
      const jotformQidMapping = formSchema?.metadata?.jotformQidMapping || {};
      const fieldNameMap = new Map<string, string>(Object.entries(jotformQidMapping));

      // 2. Buscar integrações existentes no JAPFORM
      const existingIntegrations = await prisma.formIntegration.findMany({
        where: { formId: japformFormId }
      });

      const existingTypes = existingIntegrations.map(i => i.type);
      const existingConfigs = existingIntegrations.map(i => ({
        type: i.type,
        config: i.config as any
      }));

      logger.info('Integrações existentes no JAPFORM', {
        count: existingIntegrations.length,
        types: existingTypes
      });

      // 3. Buscar dados do JotForm
      const [jotformWebhooks, jotformEmailSettings, jotformAllIntegrations] = await Promise.all([
        this.apiClient.getWebhooks(jotformFormId).catch((e: any) => {
          warnings.push(`Webhooks não puderam ser obtidos: ${e.message}`);
          return [] as any[];
        }),
        this.apiClient.getEmailSettings(jotformFormId).catch((e: any) => {
          warnings.push(`Configurações de email não puderam ser obtidas: ${e.message}`);
          return null;
        }),
        this.apiClient.getAllIntegrations(jotformFormId).catch((e: any) => {
          warnings.push(`Integrações não puderam ser obtidas: ${e.message}`);
          return [] as any[];
        })
      ]);

      // Extrair Google Sheets e Slack das integrações gerais
      const jotformGoogleSheets = jotformAllIntegrations.find((i: any) =>
        i.type === 'googlesheets' || i.type === 'google_sheets' || i.type === 'Google Sheets' ||
        i.name?.toLowerCase().includes('google sheets')
      );

      const jotformSlackIntegrations = jotformAllIntegrations.filter((i: any) =>
        i.type === 'slack' || i.type === 'Slack' || i.name?.toLowerCase().includes('slack')
      );

      logger.info('Integrações encontradas no JotForm', {
        webhooks: Array.isArray(jotformWebhooks) ? jotformWebhooks.length : 0,
        hasEmail: !!jotformEmailSettings,
        hasGoogleSheets: !!jotformGoogleSheets,
        slackCount: jotformSlackIntegrations.length
      });

      // 4. Processar Webhooks → N8N
      let webhooksArray = Array.isArray(jotformWebhooks)
        ? jotformWebhooks
        : (jotformWebhooks && typeof jotformWebhooks === 'object'
            ? Object.values(jotformWebhooks) : []);

      webhooksArray = webhooksArray.map((webhook: any) => {
        if (typeof webhook === 'string') {
          return { url: webhook, status: 'ENABLED', events: ['form_submit'] };
        }
        return webhook;
      });

      for (const webhook of webhooksArray) {
        const webhookUrl = typeof webhook === 'string' ? webhook : webhook.url;
        if (!webhookUrl) continue;

        // Verificar duplicata: mesmo tipo + mesma URL
        const isDuplicate = existingConfigs.some(
          e => e.type === 'n8n' && e.config?.webhookUrl === webhookUrl
        );

        if (isDuplicate) {
          skipped.push(`N8N webhook (${webhookUrl}) - já existe`);
          continue;
        }

        try {
          const webhookObj = typeof webhook === 'string'
            ? { url: webhook, status: 'ENABLED', events: ['form_submit'] }
            : webhook;

          const n8nConfig = IntegrationImporter.convertJotFormWebhookToN8N(webhookObj, fieldNameMap);
          const integration = await prisma.formIntegration.create({
            data: {
              formId: japformFormId,
              type: 'n8n',
              config: n8nConfig as any,
              isActive: true
            }
          });
          created.push(integration);
          existingConfigs.push({ type: 'n8n', config: n8nConfig });
        } catch (e: any) {
          errors.push(`Erro ao criar webhook N8N: ${e.message}`);
        }
      }

      // 5. Processar Email
      const emailSettingsArray = Array.isArray(jotformEmailSettings)
        ? jotformEmailSettings
        : (jotformEmailSettings ? [jotformEmailSettings] : []);

      for (const emailSetting of emailSettingsArray) {
        if (!emailSetting || !emailSetting.enabled) continue;

        try {
          const emailConfig = IntegrationImporter.convertJotFormEmail(emailSetting);
          if (emailConfig.recipients.length === 0) continue;

          // Verificar duplicata: mesmo tipo + mesmos destinatários
          const isDuplicate = existingConfigs.some(
            e => e.type === 'email' &&
              JSON.stringify((e.config?.recipients || []).sort()) === JSON.stringify(emailConfig.recipients.sort())
          );

          if (isDuplicate) {
            skipped.push(`Email (${emailConfig.recipients.join(', ')}) - já existe`);
            continue;
          }

          const integration = await prisma.formIntegration.create({
            data: {
              formId: japformFormId,
              type: 'email',
              config: emailConfig as any,
              isActive: true
            }
          });
          created.push(integration);
          existingConfigs.push({ type: 'email', config: emailConfig });
        } catch (e: any) {
          errors.push(`Erro ao criar integração email: ${e.message}`);
        }
      }

      // 6. Processar Google Sheets
      if (jotformGoogleSheets) {
        const hasGoogleSheets = existingConfigs.some(e => e.type === 'google_sheets');
        if (hasGoogleSheets) {
          skipped.push('Google Sheets - já existe');
        } else {
          try {
            const sheetsConfig = IntegrationImporter.convertJotFormGoogleSheets(jotformGoogleSheets);
            if (sheetsConfig) {
              const integration = await prisma.formIntegration.create({
                data: {
                  formId: japformFormId,
                  type: 'google_sheets',
                  config: sheetsConfig as any,
                  isActive: false
                }
              });
              created.push(integration);
              warnings.push('Integração Google Sheets importada, mas precisa ser reautorizada (OAuth)');
            }
          } catch (e: any) {
            errors.push(`Erro ao criar integração Google Sheets: ${e.message}`);
          }
        }
      }

      // 7. Processar Slack
      for (const slackIntegration of jotformSlackIntegrations) {
        try {
          const slackConfig = IntegrationImporter.convertJotFormSlack(slackIntegration);
          if (!slackConfig) continue;

          // Verificar duplicata: mesmo tipo + mesmo canal
          const isDuplicate = existingConfigs.some(e => {
            if (e.type !== 'slack') return false;
            const existingChannel = e.config?.channel || e.config?.channels?.[0];
            const newChannel = slackConfig.channel || slackConfig.channels?.[0];
            return existingChannel && newChannel && existingChannel === newChannel;
          });

          if (isDuplicate) {
            skipped.push(`Slack (${slackConfig.channel || slackConfig.channels?.[0] || 'sem canal'}) - já existe`);
            continue;
          }

          const integration = await prisma.formIntegration.create({
            data: {
              formId: japformFormId,
              type: 'slack',
              config: slackConfig as any,
              isActive: false
            }
          });
          created.push(integration);
          existingConfigs.push({ type: 'slack', config: slackConfig });
          warnings.push(`Integração Slack importada (canal: ${slackConfig.channel || slackConfig.channels?.[0] || 'não especificado'}), mas precisa ser autorizada via OAuth`);
        } catch (e: any) {
          errors.push(`Erro ao criar integração Slack: ${e.message}`);
        }
      }

      logger.info('Atualização de integrações concluída', {
        jotformFormId,
        japformFormId,
        created: created.length,
        skipped: skipped.length,
        warnings: warnings.length,
        errors: errors.length
      });

      return { created, skipped, warnings, errors };
    } catch (error: any) {
      logger.error('Erro ao atualizar integrações', {
        jotformFormId,
        japformFormId,
        error: error.message,
        stack: error.stack
      });
      errors.push(`Erro geral: ${error.message}`);
      return { created, skipped, warnings, errors };
    }
  }

  /**
   * Atualizar integrações de TODOS os formulários já importados do JotForm
   */
  async updateAllFormIntegrations(): Promise<Array<{
    japformFormId: string;
    japformTitle: string;
    jotformFormId: string;
    created: any[];
    skipped: string[];
    warnings: string[];
    errors: string[];
  }>> {
    const results: Array<{
      japformFormId: string;
      japformTitle: string;
      jotformFormId: string;
      created: any[];
      skipped: string[];
      warnings: string[];
      errors: string[];
    }> = [];

    try {
      // Buscar todos os formulários que possuem jotformFormId no metadata
      const forms = await prisma.form.findMany({
        select: { id: true, title: true, formSchema: true }
      });

      const importedForms = forms.filter((f: any) => {
        const metadata = (f.formSchema as any)?.metadata;
        return metadata?.jotformFormId;
      });

      logger.info('Formulários importados encontrados para atualização de integrações', {
        total: importedForms.length
      });

      for (let i = 0; i < importedForms.length; i++) {
        const form = importedForms[i] as any;
        const jotformFormId = (form.formSchema as any)?.metadata?.jotformFormId;

        logger.info(`Atualizando integrações ${i + 1}/${importedForms.length}`, {
          japformFormId: form.id,
          japformTitle: form.title,
          jotformFormId
        });

        const result = await this.updateFormIntegrations(jotformFormId, form.id);
        results.push({
          japformFormId: form.id,
          japformTitle: form.title,
          jotformFormId,
          ...result
        });

        // Delay para evitar rate limiting da API JotForm
        if (i < importedForms.length - 1) {
          await this.delay(1000);
        }
      }

      return results;
    } catch (error: any) {
      logger.error('Erro ao atualizar integrações em massa', { error: error.message });
      throw error;
    }
  }

  /**
   * Importar múltiplos formulários
   */
  async importForms(
    jotformFormIds: string[],
    targetUserId: string,
    options?: ImportOptions
  ): Promise<Array<ImportResult & { jotformFormId: string }>> {
    const results: Array<ImportResult & { jotformFormId: string }> = [];

    for (let i = 0; i < jotformFormIds.length; i++) {
      const formId = jotformFormIds[i];
      
      if (!formId) {
        logger.warn('FormId vazio ou undefined, pulando', { index: i });
        continue;
      }
      
      try {
        logger.info(`Importando formulário ${i + 1}/${jotformFormIds.length}`, {
          formId,
          progress: `${i + 1}/${jotformFormIds.length}`
        });

        const result = await this.importForm(formId, targetUserId, options);
        results.push({
          ...result,
          jotformFormId: formId
        });

        // Delay entre importações para evitar rate limiting
        if (i < jotformFormIds.length - 1) {
          await this.delay(1000); // 1 segundo entre formulários
        }
      } catch (error: any) {
        logger.error('Erro ao importar formulário', {
          jotformFormId: formId,
          error: error.message,
          status: error.response?.status
        });
        
        // Se for erro 429, adicionar delay maior antes de continuar
        if (error.response?.status === 429) {
          const retryAfter = error.response?.headers?.['retry-after'] 
            ? parseInt(error.response.headers['retry-after']) * 1000 
            : 10000; // Default: 10 segundos
          
          logger.warn('Rate limit detectado, aguardando antes de continuar', {
            retryAfter: `${retryAfter}ms`
          });
          await this.delay(retryAfter);
        }
        
        results.push({
          form: null as any,
          integrations: [],
          warnings: [],
          errors: [`Erro ao importar: ${error.message || 'Erro desconhecido'}`],
          jotformFormId: formId
        });
      }
    }

    return results;
  }
}
