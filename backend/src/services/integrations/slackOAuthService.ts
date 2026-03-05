import { logger } from '../../utils/logger';

export interface SlackOAuthTokens {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  scope: string;
  teamId?: string;
  teamName?: string;
  userId?: string;
  botUserId?: string;
  expiresIn?: number;
}

export class SlackOAuthService {
  private static clientId: string | null = null;
  private static clientSecret: string | null = null;

  /**
   * Inicializar configuração OAuth do Slack (app único do JAPFORM)
   */
  static initialize() {
    this.clientId = process.env['SLACK_CLIENT_ID'] || null;
    this.clientSecret = process.env['SLACK_CLIENT_SECRET'] || null;

    if (!this.clientId || !this.clientSecret) {
      logger.warn('⚠️ Slack OAuth não configurado. Variáveis SLACK_CLIENT_ID e SLACK_CLIENT_SECRET são necessárias.');
      return;
    }

    logger.info('✅ Slack OAuth Service inicializado (app único do JAPFORM)');
  }

  /**
   * Obter Client ID do app do JAPFORM
   */
  static getClientId(): string {
    this.initialize();
    if (!this.clientId) {
      throw new Error('Slack OAuth não configurado. Configure SLACK_CLIENT_ID no backend.');
    }
    return this.clientId;
  }

  /**
   * Obter Client Secret do app do JAPFORM
   */
  static getClientSecret(): string {
    this.initialize();
    if (!this.clientSecret) {
      throw new Error('Slack OAuth não configurado. Configure SLACK_CLIENT_SECRET no backend.');
    }
    return this.clientSecret;
  }

  /**
   * Obter URL de autorização OAuth do Slack (usando app único do JAPFORM)
   */
  static getAuthUrl(redirectUri: string, state?: string): string {
    const clientId = this.getClientId();
    
    if (!redirectUri) {
      throw new Error('Redirect URI é obrigatório para OAuth do Slack.');
    }

    const scopes = [
      'chat:write',
      'chat:write.public',
      'im:write', // Enviar mensagens diretas (DMs)
      'channels:read',
      'groups:read',
      'im:read',
      'mpim:read',
      'users:read', // Ler informações de usuários (útil para buscar IDs)
      'users:read.email' // Buscar usuário por e-mail (users.lookupByEmail)
    ].join(',');

    const params = new URLSearchParams({
      client_id: clientId,
      scope: scopes,
      redirect_uri: redirectUri,
      response_type: 'code',
      ...(state && { state })
    });

    return `https://slack.com/oauth/v2/authorize?${params.toString()}`;
  }

  /**
   * Trocar código de autorização por tokens (usando app único do JAPFORM)
   */
  static async getTokens(code: string, redirectUri: string): Promise<SlackOAuthTokens> {
    const clientId = this.getClientId();
    const clientSecret = this.getClientSecret();
    
    if (!redirectUri) {
      throw new Error('Redirect URI é obrigatório para obter tokens do Slack.');
    }

    try {
      const response = await fetch('https://slack.com/api/oauth.v2.access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri
        })
      });

      const data = await response.json() as {
        ok: boolean;
        error?: string;
        access_token: string;
        token_type?: string;
        scope?: string;
        team?: { id?: string; name?: string };
        authed_user?: { id?: string };
        bot_user_id?: string;
        expires_in?: number;
        refresh_token?: string;
      };

      if (!data.ok) {
        throw new Error(data.error || 'Erro ao obter tokens do Slack');
      }

      const tokens: SlackOAuthTokens = {
        accessToken: data.access_token,
        tokenType: data.token_type || 'Bearer',
        scope: data.scope || ''
      };

      // Adicionar propriedades opcionais apenas se tiverem valores definidos
      if (data.team?.id) {
        tokens.teamId = data.team.id;
      }
      if (data.team?.name) {
        tokens.teamName = data.team.name;
      }
      if (data.authed_user?.id) {
        tokens.userId = data.authed_user.id;
      }
      if (data.bot_user_id) {
        tokens.botUserId = data.bot_user_id;
      }
      if (data.expires_in !== undefined) {
        tokens.expiresIn = data.expires_in;
      }

      // Slack OAuth v2 pode retornar refresh_token em alguns casos
      if (data.refresh_token) {
        tokens.refreshToken = data.refresh_token;
      }

      logger.info('✅ Tokens OAuth do Slack obtidos com sucesso', {
        teamId: tokens.teamId,
        teamName: tokens.teamName
      });

      return tokens;
    } catch (error: any) {
      logger.error('❌ Erro ao obter tokens OAuth do Slack:', error);
      throw new Error(`Erro ao obter tokens: ${error.message}`);
    }
  }

  /**
   * Verificar se o token é válido
   */
  static async verifyToken(accessToken: string): Promise<boolean> {
    try {
      const response = await fetch('https://slack.com/api/auth.test', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json() as { ok: boolean };
      return data.ok === true;
    } catch (error: any) {
      logger.error('Erro ao verificar token Slack:', error);
      return false;
    }
  }

  /**
   * Obter informações do workspace
   */
  static async getTeamInfo(accessToken: string): Promise<any> {
    try {
      const response = await fetch('https://slack.com/api/team.info', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json() as {
        ok: boolean;
        error?: string;
        team?: any;
      };
      if (!data.ok) {
        throw new Error(data.error || 'Erro ao obter informações do workspace');
      }

      return data.team;
    } catch (error: any) {
      logger.error('Erro ao obter informações do workspace Slack:', error);
      throw error;
    }
  }

  /**
   * Listar canais disponíveis
   */
  static async listChannels(accessToken: string): Promise<any[]> {
    try {
      const response = await fetch('https://slack.com/api/conversations.list', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          types: 'public_channel,private_channel',
          limit: 200
        })
      });

      const data = await response.json() as {
        ok: boolean;
        error?: string;
        channels?: any[];
      };
      if (!data.ok) {
        throw new Error(data.error || 'Erro ao listar canais');
      }

      return data.channels || [];
    } catch (error: any) {
      logger.error('Erro ao listar canais Slack:', error);
      return [];
    }
  }
}
