import axios, { AxiosInstance } from 'axios';
import { logger } from '../../utils/logger';
import { JotFormFormProperties, JotFormPropertiesResponse } from './types';

/**
 * Gerenciador global de rate limiting para compartilhar fila entre todas as instâncias
 * Isso garante que mesmo com múltiplas requisições simultâneas, todas respeitem o rate limit
 */
class GlobalRateLimiter {
  private static instances: Map<string, GlobalRateLimiter> = new Map();
  private static readonly INSTANCE_TTL_MS = 10 * 60 * 1000; // 10 minutos
  private lastRequestTime: number = 0;
  private lastActivityTime: number = Date.now();
  private minRequestInterval: number = 500;
  private requestQueue: Array<{ resolve: () => void; timestamp: number }> = [];
  private isProcessingQueue: boolean = false;

  private constructor() {}

  static getInstance(apiKey: string, baseURL: string): GlobalRateLimiter {
    const key = `${apiKey.substring(0, 8)}_${baseURL}`;

    this.cleanupStaleInstances();

    if (!this.instances.has(key)) {
      this.instances.set(key, new GlobalRateLimiter());
    }

    const instance = this.instances.get(key)!;
    instance.lastActivityTime = Date.now();
    return instance;
  }

  private static cleanupStaleInstances(): void {
    const now = Date.now();
    for (const [key, instance] of this.instances.entries()) {
      if (now - instance.lastActivityTime > this.INSTANCE_TTL_MS && !instance.isProcessingQueue) {
        this.instances.delete(key);
      }
    }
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

      if (response.data.responseCode !== 200) {
        return {};
      }

      const content = response.data.content || {};

      if (Object.keys(content).length > 0) {
        logger.debug('Lógica condicional encontrada', { formId, count: Object.keys(content).length });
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

      if (response.data.responseCode !== 200) {
        return [];
      }

      const content = response.data.content;

      if (Array.isArray(content)) return content;
      if (content && typeof content === 'object') return Object.values(content);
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

      if (response.data.responseCode !== 200) {
        return null;
      }

      const content = response.data.content;

      if (Array.isArray(content) && content.length > 0) {
        const enabledEmails = content.filter((email: any) => email.enabled);
        return enabledEmails.length > 0 ? enabledEmails : content;
      }

      if (content && typeof content === 'object' && !Array.isArray(content)) {
        return content;
      }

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
   * Obter TODAS as integrações de um formulário (Slack, Google Sheets, etc.)
   */
  async getAllIntegrations(formId: string): Promise<any[]> {
    try {
      const response = await this.client.get(`form/${formId}/integrations`);

      if (response.data.responseCode !== 200) {
        return [];
      }

      const content = response.data.content;
      let integrations: any[] = [];

      if (Array.isArray(content)) {
        integrations = content;
      } else if (content && typeof content === 'object') {
        integrations = Object.values(content);
      }

      logger.debug('Integrações encontradas no JotForm', {
        formId,
        count: integrations.length,
        types: integrations.map((i: any) => i.type || i.name || 'unknown')
      });

      return integrations;
    } catch (error: any) {
      logger.warn('Erro ao obter integrações do JotForm (pode não existir):', {
        formId,
        error: error.message,
        status: error.response?.status,
        responseData: error.response?.data
      });
      return [];
    }
  }

  /**
   * Obter integrações do Google Sheets (se configuradas)
   */
  async getGoogleSheetsIntegration(formId: string): Promise<any> {
    try {
      const integrations = await this.getAllIntegrations(formId);

      const googleSheets = integrations.find((integration: any) => 
        integration.type === 'googlesheets' || 
        integration.type === 'google_sheets' ||
        integration.type === 'Google Sheets' ||
        integration.name?.toLowerCase().includes('google sheets') ||
        integration.name?.toLowerCase().includes('googlesheets')
      );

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
   * Obter integrações do Slack (se configuradas)
   */
  async getSlackIntegrations(formId: string): Promise<any[]> {
    try {
      const integrations = await this.getAllIntegrations(formId);

      return integrations.filter((integration: any) =>
        integration.type === 'slack' ||
        integration.type === 'Slack' ||
        integration.name?.toLowerCase().includes('slack')
      );
    } catch (error: any) {
      logger.warn('Erro ao obter integrações Slack do JotForm:', {
        formId,
        error: error.message
      });
      return [];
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
   * Listar labels/folders do usuário com os formulários associados
   * Tenta /user/labels primeiro, depois /user/folders como fallback (API antiga/enterprise)
   * Retorna um mapa de formId → array de labels { id, name, color }
   */
  async getLabelsWithResources(): Promise<Map<string, Array<{ id: string; name: string; color?: string }>>> {
    // Tentar /user/labels (API nova)
    let result = await this.tryFetchLabels();
    if (result.size > 0) return result;

    // Fallback: /user/folders (API antiga / enterprise)
    result = await this.tryFetchFolders();
    return result;
  }

  private async tryFetchLabels(): Promise<Map<string, Array<{ id: string; name: string; color?: string }>>> {
    const map = new Map<string, Array<{ id: string; name: string; color?: string }>>();
    try {
      const response = await this.client.get('user/labels', {
        params: { addResources: 1 }
      });

      if (response.data.responseCode !== 200) return map;

      const content = response.data.content;
      if (!content || typeof content !== 'object') return map;

      // A API retorna um objeto raiz com sublabels (não um array direto)
      // Formato: { id, owner, sublabels: [{ id, name, color, resources: [...], sublabels: [...] }] }
      if (content.sublabels && Array.isArray(content.sublabels)) {
        this.parseSublabelsRecursive(content.sublabels, map);
      } else if (Array.isArray(content)) {
        this.parseLabelsIntoMap(content, map);
      } else {
        // Tentar tratar como objeto com valores sendo labels
        const values = Object.values(content).filter((v: any) => v && typeof v === 'object' && v.id);
        if (values.length > 0) {
          this.parseLabelsIntoMap(values, map);
        }
      }

      if (map.size > 0) {
        logger.info('Labels carregadas via /user/labels', { formsWithLabels: map.size });
      }
    } catch (error: any) {
      logger.debug('Endpoint /user/labels não disponível, tentando /user/folders', {
        status: error.response?.status
      });
    }
    return map;
  }

  private parseSublabelsRecursive(
    sublabels: any[],
    map: Map<string, Array<{ id: string; name: string; color?: string }>>
  ): void {
    for (const label of sublabels) {
      if (!label) continue;

      const labelInfo = {
        id: String(label.id || ''),
        name: (label.name || label.title || 'Sem nome').trim(),
        color: label.color || undefined
      };

      // Processar resources (formulários) deste sublabel
      const resources = label.resources || [];
      const resourcesArray = Array.isArray(resources) ? resources : Object.values(resources);

      for (const resource of resourcesArray) {
        const formId = typeof resource === 'string' ? resource
          : (resource?.id || resource?.formId || resource?.form_id);
        if (!formId) continue;

        const key = String(formId);
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(labelInfo);
      }

      // Processar sublabels aninhados recursivamente
      if (label.sublabels && Array.isArray(label.sublabels) && label.sublabels.length > 0) {
        this.parseSublabelsRecursive(label.sublabels, map);
      }
    }
  }

  private async tryFetchFolders(): Promise<Map<string, Array<{ id: string; name: string; color?: string }>>> {
    const map = new Map<string, Array<{ id: string; name: string; color?: string }>>();
    try {
      const response = await this.client.get('user/folders');

      if (response.data.responseCode !== 200) return map;

      const content = response.data.content;
      if (!content || typeof content !== 'object') return map;

      // A API de folders pode retornar um objeto com subfolders e forms
      // Formato: { id, name, path, owner, parent, color, subfolders: [...], forms: [...] }
      const folders = Array.isArray(content) ? content : Object.values(content);
      this.parseFoldersRecursive(folders, map);

      if (map.size > 0) {
        logger.info('Labels carregadas via /user/folders (fallback)', { formsWithLabels: map.size });
      }
    } catch (error: any) {
      logger.warn('Nenhum endpoint de labels/folders disponível', {
        error: error.message,
        status: error.response?.status
      });
    }
    return map;
  }

  private parseFoldersRecursive(
    items: any[],
    map: Map<string, Array<{ id: string; name: string; color?: string }>>,
    parentName?: string
  ): void {
    for (const item of items) {
      if (!item) continue;

      const folderName = parentName
        ? `${parentName} / ${item.name || item.title || ''}`
        : (item.name || item.title || '');

      const labelInfo = {
        id: String(item.id || item.folder_id || ''),
        name: folderName.trim() || 'Sem nome',
        color: item.color || undefined
      };

      // Processar formulários deste folder
      const forms = item.forms || [];
      const formsArray = Array.isArray(forms) ? forms : Object.values(forms);

      for (const form of formsArray) {
        const formId = typeof form === 'string' ? form
          : (form?.id || form?.formId || form?.form_id);
        if (!formId) continue;

        const key = String(formId);
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(labelInfo);
      }

      // Processar subfolders recursivamente
      const subfolders = item.subfolders || item.children || [];
      if (Array.isArray(subfolders) && subfolders.length > 0) {
        this.parseFoldersRecursive(subfolders, map, folderName);
      }
    }
  }

  private parseLabelsIntoMap(
    labelsArray: any[],
    map: Map<string, Array<{ id: string; name: string; color?: string }>>
  ): void {
    for (const label of labelsArray) {
      if (!label || !label.id) continue;

      const labelInfo = {
        id: String(label.id),
        name: label.name || label.title || 'Sem nome',
        color: label.color || undefined
      };

      const resources = label.resources || label.forms || [];
      const resourcesArray = Array.isArray(resources) ? resources : Object.values(resources);

      for (const resource of resourcesArray) {
        const formId = typeof resource === 'string' ? resource
          : (resource?.id || resource?.formId || resource?.form_id);
        if (!formId) continue;

        const key = String(formId);
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(labelInfo);
      }
    }
  }

  /**
   * Obter propriedades de um formulário (tema, cores, etc.)
   * As condições podem estar dentro das propriedades
   */
  async getFormProperties(formId: string): Promise<JotFormFormProperties> {
    try {
      const response = await this.client.get<JotFormPropertiesResponse>(`form/${formId}/properties`);

      if (response.data.responseCode !== 200) {
        return {};
      }

      const content: JotFormFormProperties = response.data.content || {};

      if (content.conditions || content.conditionalLogic) {
        logger.debug('Condições encontradas nas propriedades', { formId });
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
