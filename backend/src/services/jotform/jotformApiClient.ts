import axios, { AxiosInstance } from 'axios';
import { logger } from '../../utils/logger';
import { JotFormFormProperties, JotFormPropertiesResponse } from './types';

/**
 * Gerenciador global de rate limiting para compartilhar fila entre todas as instâncias
 * Isso garante que mesmo com múltiplas requisições simultâneas, todas respeitem o rate limit
 */
class GlobalRateLimiter {
  private static instances: Map<string, GlobalRateLimiter> = new Map();
  private lastRequestTime: number = 0;
  private minRequestInterval: number = 500; // 500ms entre requisições (balanceado: rápido mas seguro)
  private requestQueue: Array<{ resolve: () => void; timestamp: number }> = [];
  private isProcessingQueue: boolean = false;

  private constructor() {
    // Construtor privado para singleton
  }

  static getInstance(apiKey: string, baseURL: string): GlobalRateLimiter {
    // Criar chave única baseada em API key + baseURL para compartilhar rate limit
    const key = `${apiKey.substring(0, 8)}_${baseURL}`;
    
    if (!this.instances.has(key)) {
      this.instances.set(key, new GlobalRateLimiter());
      logger.debug('Novo gerenciador de rate limiting criado', { key: key.substring(0, 20) + '...' });
    }
    
    return this.instances.get(key)!;
  }

  async waitForQueue(): Promise<void> {
    return new Promise((resolve) => {
      this.requestQueue.push({ resolve, timestamp: Date.now() });
      
      if (!this.isProcessingQueue) {
        this.processQueue();
      }
    });
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue) return;
    
    this.isProcessingQueue = true;
    
    while (this.requestQueue.length > 0) {
      const item = this.requestQueue.shift();
      if (item) {
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;
        
        if (timeSinceLastRequest < this.minRequestInterval) {
          const waitTime = this.minRequestInterval - timeSinceLastRequest;
          await new Promise(resolve => setTimeout(resolve, waitTime));
        }
        
        this.lastRequestTime = Date.now();
        item.resolve();
        
        // Delay adicional reduzido (rate limiter já controla o intervalo principal)
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
    
    this.isProcessingQueue = false;
  }

  static clearInstance(key: string): void {
    this.instances.delete(key);
  }
}

/**
 * Cliente para interagir com a API do JotForm
 * Documentação: https://api.jotform.com/docs/
 * Suporta contas enterprise com domínio customizado (ex: japurapneus.jotform.com)
 */
export class JotFormApiClient {
  private apiKey: string;
  private client: AxiosInstance;
  private baseURL: string;
  private rateLimiter: GlobalRateLimiter;

  constructor(apiKey: string, customDomain?: string) {
    this.apiKey = apiKey;
    
    // Se fornecido um domínio customizado (conta enterprise), usar ele
    // Formato esperado: japurapneus.jotform.com
    // Para Enterprise: https://japurapneus.jotform.com/API/ (maiúsculo)
    // Para padrão: https://api.jotform.com/ (minúsculo)
    if (customDomain && customDomain.trim()) {
      let domain = customDomain.trim();
      
      // Remover protocolo se fornecido
      domain = domain.replace(/^https?:\/\//, '');
      
      // Remover /API ou /api se estiver no final
      domain = domain.replace(/\/API\/?$/i, '');
      domain = domain.replace(/\/$/, ''); // Remover barra final se houver
      
      // Para Enterprise, usar /API (maiúsculo)
      this.baseURL = `https://${domain}/API/`;
      
      // Verificar se é um domínio válido do JotForm
      if (!domain.includes('jotform.com')) {
        logger.warn('Domínio customizado pode estar incorreto', { customDomain, finalBaseURL: this.baseURL });
      }
    } else {
      // API padrão usa minúsculo
      this.baseURL = 'https://api.jotform.com/';
    }

    // Para Enterprise, a API key vai como query parameter, não como header
    // Para API padrão, pode usar header ou query parameter
    const isEnterprise = this.baseURL.includes('/API/');
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json',
        // Para API padrão, também pode usar header (fallback)
        ...(isEnterprise ? {} : { 'APIKEY': this.apiKey })
      },
      // Para Enterprise, adicionar API key como query parameter padrão
      params: isEnterprise ? {
        apiKey: this.apiKey
      } : undefined,
      timeout: 30000, // 30 segundos
      validateStatus: (status) => {
        // Aceitar apenas status 200 como sucesso
        return status >= 200 && status < 300;
      }
    });

    // Inicializar gerenciador global de rate limiting ANTES dos interceptors
    this.rateLimiter = GlobalRateLimiter.getInstance(this.apiKey, this.baseURL);

    // Interceptor para rate limiting e logging
    this.client.interceptors.request.use(
      async (config) => {
        // Usar gerenciador global de rate limiting para compartilhar fila entre todas as instâncias
        await this.rateLimiter.waitForQueue();

        if (process.env['NODE_ENV'] === 'development') {
          logger.debug('Requisição JotForm API:', {
            method: config.method,
            url: config.url,
            baseURL: config.baseURL,
            hasApiKeyHeader: !!config.headers?.['APIKEY'],
            hasApiKeyParam: !!config.params?.apiKey,
            params: config.params
          });
        }
        
        return config;
      },
      (error) => {
        logger.error('Erro na requisição JotForm API:', error);
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
        (response) => {
          if (process.env['NODE_ENV'] === 'development') {
            logger.debug('Resposta JotForm API:', {
              status: response.status,
              url: response.config.url,
              responseCode: response.data?.responseCode
            });
          }
          return response;
        },
        async (error) => {
          const status = error.response?.status;
          
          // Tratar erro 429 (Too Many Requests) com retry
          if (status === 429) {
            const retryAfter = error.response?.headers?.['retry-after'] 
              ? parseInt(error.response.headers['retry-after']) * 1000 
              : 5000; // Default: 5 segundos
            
            logger.warn('Rate limit atingido (429), aguardando antes de retry', {
              url: error.config?.url,
              retryAfter: `${retryAfter}ms`,
              retryCount: error.config?.['_retryCount'] || 0
            });

            // Se já tentou menos de 3 vezes, fazer retry
            const retryCount = (error.config as any)?.['_retryCount'] || 0;
            if (retryCount < 3) {
              (error.config as any)['_retryCount'] = retryCount + 1;
              
              // Aguardar antes de retry
              await new Promise(resolve => setTimeout(resolve, retryAfter));
              
              // Fazer retry da requisição
              logger.info('Retentando requisição após rate limit', {
                url: error.config?.url,
                attempt: retryCount + 1
              });
              
              return this.client.request(error.config);
            } else {
              logger.error('Máximo de tentativas atingido após rate limit', {
                url: error.config?.url
              });
            }
          }

          // Endpoints opcionais que podem retornar 404 (isso é esperado)
          const optionalEndpoints = ['/conditions', '/emails'];
          const isOptionalEndpoint = error.config?.url && optionalEndpoints.some(endpoint => 
            error.config.url.includes(endpoint)
          );
          
          // Se for 404 em endpoint opcional, logar como debug em vez de error
          if (error.response?.status === 404 && isOptionalEndpoint) {
            logger.debug('Endpoint opcional não encontrado (esperado):', {
              status: error.response?.status,
              url: error.config?.url,
              baseURL: error.config?.baseURL,
              message: error.response?.data?.message || 'Endpoint não disponível'
            });
          } else {
            logger.error('Erro na resposta JotForm API:', {
              status: error.response?.status,
              statusText: error.response?.statusText,
              url: error.config?.url,
              baseURL: error.config?.baseURL,
              data: typeof error.response?.data === 'string' && error.response.data.length > 500 
                ? error.response.data.substring(0, 500) + '...' 
                : error.response?.data
            });
          }
          return Promise.reject(error);
        }
      );

    logger.info('JotForm API Client inicializado', {
      baseURL: this.baseURL,
      hasCustomDomain: !!customDomain
    });
  }

  /**
   * Testar conexão com a API do JotForm
   * Endpoints da API JotForm: https://api.jotform.com/docs/
   * Para Enterprise: https://{custom-domain}.jotform.com/api/
   */
  async testConnection(): Promise<boolean> {
    try {
      // Endpoint padrão: /user (retorna informações do usuário)
      // Documentação: https://api.jotform.com/docs/#user
      let response;
      try {
        response = await this.client.get('user');
        if (response.status === 200 && response.data.responseCode === 200) {
          logger.info('Conexão com JotForm estabelecida via /user', {
            baseURL: this.baseURL,
            endpoint: 'user'
          });
          return true;
        }
      } catch (userError: any) {
        // Se /user falhar, tentar /user/forms como alternativa
        // Documentação: https://api.jotform.com/docs/#user-forms
        logger.warn('Endpoint /user falhou, tentando /user/forms', {
          status: userError.response?.status,
          baseURL: this.baseURL,
          error: userError.message,
          attemptedUrl: `${this.baseURL}user`
        });
        
        try {
          response = await this.client.get('user/forms', {
            params: { limit: 1 }
          });
          if (response.status === 200 && response.data.responseCode === 200) {
            logger.info('Conexão com JotForm estabelecida via /user/forms', {
              baseURL: this.baseURL,
              endpoint: 'user/forms'
            });
            return true;
          }
        } catch (formsError: any) {
          logger.error('Ambos os endpoints falharam', {
            userError: userError.response?.status,
            formsError: formsError.response?.status,
            baseURL: this.baseURL,
            hasApiKey: !!this.apiKey,
            apiKeyLength: this.apiKey?.length,
            attemptedUrls: [
              `${this.baseURL}user`,
              `${this.baseURL}user/forms`
            ]
          });
          throw formsError;
        }
      }

      return false;
    } catch (error: any) {
      const status = error.response?.status;
      const statusText = error.response?.statusText;
      const data = error.response?.data;
      const attemptedUrl = error.config?.url ? `${this.baseURL}${error.config.url}` : 'N/A';
      
      logger.error('Erro ao testar conexão com JotForm:', {
        error: error.message,
        status,
        statusText,
        baseURL: this.baseURL,
        attemptedUrl,
        hasApiKey: !!this.apiKey,
        apiKeyLength: this.apiKey?.length,
        apiKeyPreview: this.apiKey ? `${this.apiKey.substring(0, 8)}...` : 'N/A',
        responseData: typeof data === 'string' && data.length > 500 ? data.substring(0, 500) + '...' : data
      });

      // Se for 404, pode ser problema com a URL base ou endpoint
      if (status === 404) {
        logger.error('Erro 404 - Endpoint não encontrado', {
          baseURL: this.baseURL,
          attemptedUrl,
          suggestion: 'Verifique se o domínio está correto e se o endpoint existe na documentação do JotForm Enterprise'
        });
      }

      // Se for 401, API key inválida
      if (status === 401) {
        logger.error('Erro 401 - API key pode estar inválida ou expirada');
      }

      return false;
    }
  }

  /**
   * Listar todos os formulários do usuário
   */
  async getForms(): Promise<any[]> {
    try {
      const response = await this.client.get('user/forms', {
        params: {
          limit: 1000 // Máximo permitido pela API
        }
      });

      if (response.data.responseCode !== 200) {
        throw new Error(`Erro na API do JotForm: ${response.data.message || 'Erro desconhecido'}`);
      }

      return response.data.content || [];
    } catch (error: any) {
      logger.error('Erro ao listar formulários do JotForm:', {
        error: error.message,
        status: error.response?.status
      });
      throw error;
    }
  }

  /**
   * Obter detalhes de um formulário específico
   */
  async getForm(formId: string): Promise<any> {
    try {
      const response = await this.client.get(`form/${formId}`);

      if (response.data.responseCode !== 200) {
        throw new Error(`Erro na API do JotForm: ${response.data.message || 'Erro desconhecido'}`);
      }

      return response.data.content || {};
    } catch (error: any) {
      logger.error('Erro ao obter formulário do JotForm:', {
        formId,
        error: error.message,
        status: error.response?.status
      });
      throw error;
    }
  }

  /**
   * Obter todas as questões (campos) de um formulário
   */
  async getQuestions(formId: string): Promise<Record<string, any>> {
    try {
      const response = await this.client.get(`form/${formId}/questions`);

      if (response.data.responseCode !== 200) {
        throw new Error(`Erro na API do JotForm: ${response.data.message || 'Erro desconhecido'}`);
      }

      const questions = response.data.content || {};
      
      // Verificar se há condições dentro das questões
      Object.entries(questions).forEach(([qid, question]: [string, any]) => {
        const hasConditional = !!(question.showWhen || 
                                  question.conditional || 
                                  question.visibility ||
                                  question.dependents ||
                                  (question.properties && question.properties.showWhen));
        
        if (hasConditional) {
          logger.info('Questão com condição encontrada', {
            formId,
            qid,
            label: question.text || question.name,
            showWhen: question.showWhen,
            conditional: question.conditional,
            visibility: question.visibility,
            dependents: question.dependents,
            properties: question.properties
          });
        }
      });
      
      // Log detalhado para campos select/radio/checkbox (apenas em desenvolvimento)
      if (process.env['NODE_ENV'] === 'development') {
        Object.entries(questions).forEach(([qid, question]: [string, any]) => {
          const isSelectType = question.type && (
            question.type.includes('dropdown') || 
            question.type.includes('radio') || 
            question.type.includes('checkbox') ||
            question.type.includes('listbox')
          );
          
          if (isSelectType) {
            logger.debug('Questão com opções detectada', {
              questionId: qid,
              type: question.type,
              label: question.text || question.name,
              hasOptions: !!question.options,
              hasListItems: !!question.listItems,
              hasAnswerChoices: !!question.answerChoices,
              hasChoices: !!question.choices,
              optionsType: typeof question.options,
              optionsValue: question.options,
              allKeys: Object.keys(question)
            });
          }
        });
      }

      return questions;
    } catch (error: any) {
      logger.error('Erro ao obter questões do JotForm:', {
        formId,
        error: error.message,
        status: error.response?.status
      });
      throw error;
    }
  }

  /**
   * Obter lógica condicional de um formulário
   */
  async getConditionalLogic(formId: string): Promise<Record<string, any>> {
    try {
      const response = await this.client.get(`form/${formId}/conditions`);

      logger.debug('Resposta de condições do JotForm', {
        formId,
        responseCode: response.data?.responseCode,
        hasContent: !!response.data?.content,
        contentType: typeof response.data?.content,
        contentIsArray: Array.isArray(response.data?.content),
        contentKeys: response.data?.content && typeof response.data.content === 'object' 
          ? Object.keys(response.data.content) 
          : null,
        contentSample: response.data?.content && typeof response.data.content === 'object'
          ? JSON.stringify(Object.entries(response.data.content).slice(0, 2))
          : null
      });

      if (response.data.responseCode !== 200) {
        // Lógica condicional pode não existir, retornar objeto vazio
        logger.debug('Lógica condicional não encontrada ou erro na resposta', {
          formId,
          responseCode: response.data?.responseCode,
          message: response.data?.message
        });
        return {};
      }

      const content = response.data.content || {};
      
      // Log detalhado da estrutura
      if (Object.keys(content).length > 0) {
        logger.info('Lógica condicional encontrada no JotForm', {
          formId,
          conditionsCount: Object.keys(content).length,
          conditionKeys: Object.keys(content),
          firstCondition: (() => {
            const entries = Object.entries(content);
            const firstEntry = entries[0];
            return firstEntry ? {
              key: firstEntry[0],
              value: firstEntry[1]
            } : null;
          })()
        });
      }

      return content;
    } catch (error: any) {
      logger.warn('Erro ao obter lógica condicional do JotForm (pode não existir):', {
        formId,
        error: error.message,
        status: error.response?.status,
        responseData: error.response?.data
      });
      return {};
    }
  }

  /**
   * Obter webhooks configurados para um formulário
   */
  async getWebhooks(formId: string): Promise<any[]> {
    try {
      const response = await this.client.get(`form/${formId}/webhooks`);

      logger.debug('Resposta de webhooks do JotForm', {
        formId,
        responseCode: response.data.responseCode,
        hasContent: !!response.data.content,
        contentType: typeof response.data.content,
        contentIsArray: Array.isArray(response.data.content),
        content: response.data.content
      });

      if (response.data.responseCode !== 200) {
        // Webhooks podem não existir, retornar array vazio
        logger.debug('Webhooks não encontrados ou erro na resposta', {
          formId,
          responseCode: response.data.responseCode,
          message: response.data.message
        });
        return [];
      }

      const content = response.data.content;
      
      // Garantir que sempre retornamos um array
      if (Array.isArray(content)) {
        logger.info('Webhooks encontrados (array)', {
          formId,
          count: content.length
        });
        return content;
      }
      
      // Se for um objeto, converter para array
      if (content && typeof content === 'object') {
        const webhooksArray = Object.values(content);
        logger.info('Webhooks encontrados (objeto convertido)', {
          formId,
          count: webhooksArray.length
        });
        return webhooksArray;
      }
      
      // Se for null/undefined, retornar array vazio
      logger.debug('Webhooks vazio ou formato desconhecido', {
        formId,
        contentType: typeof content,
        content
      });
      return [];
    } catch (error: any) {
      logger.warn('Erro ao obter webhooks do JotForm (pode não existir):', {
        formId,
        error: error.message,
        status: error.response?.status,
        responseData: error.response?.data
      });
      return [];
    }
  }

  /**
   * Obter configurações de email de um formulário
   * O JotForm pode retornar um array de configurações de email ou um objeto único
   */
  async getEmailSettings(formId: string): Promise<any> {
    try {
      const response = await this.client.get(`form/${formId}/emails`);

      logger.debug('Resposta de email settings do JotForm', {
        formId,
        responseCode: response.data?.responseCode,
        hasContent: !!response.data?.content,
        contentType: typeof response.data?.content,
        contentIsArray: Array.isArray(response.data?.content),
        content: response.data?.content
      });

      if (response.data.responseCode !== 200) {
        // Email settings podem não existir
        logger.debug('Email settings não encontrados ou erro na resposta', {
          formId,
          responseCode: response.data?.responseCode,
          message: response.data?.message
        });
        return null;
      }

      const content = response.data.content;
      
      // Se content for um array, pode ter múltiplas configurações de email
      if (Array.isArray(content) && content.length > 0) {
        logger.info('Múltiplas configurações de email encontradas', {
          formId,
          count: content.length,
          enabledCount: content.filter((email: any) => email.enabled).length,
          emails: content.map((email: any) => ({
            id: email.id,
            enabled: email.enabled,
            to: email.to,
            subject: email.subject
          }))
        });
        // Retornar todas as configurações habilitadas (ou todas se nenhuma estiver habilitada)
        const enabledEmails = content.filter((email: any) => email.enabled);
        return enabledEmails.length > 0 ? enabledEmails : content;
      }

      // Se for um objeto único
      if (content && typeof content === 'object' && !Array.isArray(content)) {
        logger.info('Configuração única de email encontrada', {
          formId,
          enabled: content.enabled,
          hasTo: !!content.to,
          to: content.to,
          subject: content.subject
        });
        return content;
      }

      logger.debug('Formato de email desconhecido ou vazio', {
        formId,
        contentType: typeof content,
        content
      });
      return null;
    } catch (error: any) {
      logger.warn('Erro ao obter configurações de email do JotForm (pode não existir):', {
        formId,
        error: error.message,
        status: error.response?.status,
        responseData: error.response?.data
      });
      return null;
    }
  }

  /**
   * Obter integrações do Google Sheets (se configuradas)
   */
  async getGoogleSheetsIntegration(formId: string): Promise<any> {
    try {
      // A API do JotForm pode ter endpoints específicos para integrações
      // Verificar documentação para o endpoint correto
      const response = await this.client.get(`form/${formId}/integrations`);

      logger.debug('Resposta de integrações do JotForm', {
        formId,
        responseCode: response.data.responseCode,
        hasContent: !!response.data.content,
        contentType: typeof response.data.content,
        contentIsArray: Array.isArray(response.data.content),
        content: response.data.content
      });

      if (response.data.responseCode !== 200) {
        logger.debug('Integrações não encontradas ou erro na resposta', {
          formId,
          responseCode: response.data.responseCode,
          message: response.data.message
        });
        return null;
      }

      const content = response.data.content;
      let integrations: any[] = [];

      // Garantir que temos um array
      if (Array.isArray(content)) {
        integrations = content;
      } else if (content && typeof content === 'object') {
        integrations = Object.values(content);
      }

      logger.info('Integrações encontradas', {
        formId,
        totalCount: integrations.length,
        integrationTypes: integrations.map((i: any) => i.type || i.name || 'unknown')
      });

      // Procurar Google Sheets
      const googleSheets = integrations.find((integration: any) => 
        integration.type === 'googlesheets' || 
        integration.type === 'google_sheets' ||
        integration.type === 'Google Sheets' ||
        integration.name?.toLowerCase().includes('google sheets') ||
        integration.name?.toLowerCase().includes('googlesheets')
      );

      if (googleSheets) {
        logger.info('Integração Google Sheets encontrada', {
          formId,
          integrationId: googleSheets.id,
          integrationName: googleSheets.name
        });
      }

      return googleSheets || null;
    } catch (error: any) {
      logger.warn('Erro ao obter integração Google Sheets do JotForm (pode não existir):', {
        formId,
        error: error.message,
        status: error.response?.status,
        responseData: error.response?.data
      });
      return null;
    }
  }

  /**
   * Obter submissões de um formulário (para migração de dados históricos)
   */
  async getSubmissions(formId: string, limit: number = 100, offset: number = 0): Promise<any[]> {
    try {
      const response = await this.client.get(`form/${formId}/submissions`, {
        params: {
          limit: Math.min(limit, 1000), // Máximo permitido pela API
          offset,
          orderby: 'created_at'
        }
      });

      if (response.data.responseCode !== 200) {
        throw new Error(`Erro na API do JotForm: ${response.data.message || 'Erro desconhecido'}`);
      }

      return response.data.content || [];
    } catch (error: any) {
      logger.error('Erro ao obter submissões do JotForm:', {
        formId,
        error: error.message,
        status: error.response?.status
      });
      throw error;
    }
  }

  /**
   * Obter propriedades de um formulário (tema, cores, etc.)
   * As condições podem estar dentro das propriedades
   */
  async getFormProperties(formId: string): Promise<JotFormFormProperties> {
    try {
      const response = await this.client.get<JotFormPropertiesResponse>(`form/${formId}/properties`);

      logger.debug('Resposta de properties do JotForm', {
        formId,
        responseCode: response.data?.responseCode,
        hasContent: !!response.data?.content,
        contentType: typeof response.data?.content,
        contentIsArray: Array.isArray(response.data?.content),
        contentKeys: response.data?.content && typeof response.data.content === 'object' 
          ? Object.keys(response.data.content) 
          : null,
        hasConditions: !!(response.data?.content?.conditions || 
                          response.data?.content?.conditionalLogic ||
                          response.data?.content?.showWhen),
        conditionsCount: Array.isArray(response.data?.content?.conditions) 
          ? response.data.content.conditions.length 
          : null,
        hasEmails: !!response.data?.content?.emails,
        emailsCount: Array.isArray(response.data?.content?.emails) 
          ? response.data.content.emails.length 
          : null,
        hasIntegrations: !!response.data?.content?.integrations,
        contentSample: response.data?.content && typeof response.data.content === 'object'
          ? JSON.stringify(Object.entries(response.data.content).slice(0, 10))
          : null
      });

      if (response.data.responseCode !== 200) {
        return {};
      }

      const content: JotFormFormProperties = response.data.content || {};
      
      // Log COMPLETO das condições para entender o formato exato
      if (content.conditions) {
        logger.info('🔍 FORMATO DAS CONDIÇÕES DETECTADO', {
          formId,
          conditionsType: typeof content.conditions,
          isArray: Array.isArray(content.conditions),
          isObject: typeof content.conditions === 'object' && !Array.isArray(content.conditions),
          conditionsLength: Array.isArray(content.conditions) ? content.conditions.length : null,
          conditionsKeys: typeof content.conditions === 'object' && !Array.isArray(content.conditions) 
            ? Object.keys(content.conditions) 
            : null,
          // Log do JSON COMPLETO (limitado a 5000 caracteres para não sobrecarregar)
          conditionsFullJSON: JSON.stringify(content.conditions).substring(0, 5000),
          // Primeira condição completa (se for array)
          firstCondition: Array.isArray(content.conditions) && content.conditions.length > 0
            ? JSON.stringify(content.conditions[0])
            : null,
          // Primeira entrada (se for objeto)
          firstEntry: (() => {
            if (typeof content.conditions === 'object' && !Array.isArray(content.conditions)) {
              const entries = Object.entries(content.conditions);
              const firstEntry = entries[0];
              if (firstEntry) {
                return { 
                  key: firstEntry[0], 
                  value: JSON.stringify(firstEntry[1]).substring(0, 500) 
                };
              }
            }
            return null;
          })()
        });
      }
      
      // Verificar se há condições nas propriedades
      if (content.conditions || content.conditionalLogic || content.showWhen) {
        logger.info('Condições encontradas nas propriedades do formulário', {
          formId,
          hasConditions: !!content.conditions,
          hasConditionalLogic: !!content.conditionalLogic,
          hasShowWhen: !!content.showWhen,
          conditionsKeys: content.conditions ? Object.keys(content.conditions) : null,
          conditionsType: content.conditions ? typeof content.conditions : null
        });
      }

      return content;
    } catch (error: any) {
      logger.warn('Erro ao obter propriedades do formulário JotForm (pode não existir):', {
        formId,
        error: error.message
      });
      return {};
    }
  }
}
