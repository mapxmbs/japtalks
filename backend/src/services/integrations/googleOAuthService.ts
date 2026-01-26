import { OAuth2Client } from 'google-auth-library';
import { logger } from '../../utils/logger';

export interface GoogleOAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiryDate: number;
}

export class GoogleOAuthService {
  private static client: OAuth2Client | null = null;

  /**
   * Inicializar cliente OAuth do Google
   */
  static initialize() {
    const clientId = process.env['GOOGLE_CLIENT_ID'];
    const clientSecret = process.env['GOOGLE_CLIENT_SECRET'];
    const redirectUri = process.env['GOOGLE_REDIRECT_URI'] || 'http://localhost:3000/auth/callback';

    if (!clientId || !clientSecret) {
      logger.warn('⚠️ Google OAuth não configurado. Variáveis GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET são necessárias.');
      return;
    }

    this.client = new OAuth2Client({
      clientId,
      clientSecret,
      redirectUri
    });

    logger.info('✅ Google OAuth Service inicializado');
  }

  /**
   * Obter URL de autorização OAuth
   */
  static getAuthUrl(scopes: string[], state?: string): string {
    if (!this.client) {
      this.initialize();
    }

    if (!this.client) {
      throw new Error('Google OAuth não configurado');
    }

    return this.client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent', // Forçar consent para obter refresh token
      state: state || 'default'
    });
  }

  /**
   * Trocar código de autorização por tokens
   */
  static async getTokens(code: string): Promise<GoogleOAuthTokens> {
    if (!this.client) {
      this.initialize();
    }

    if (!this.client) {
      throw new Error('Google OAuth não configurado');
    }

    const { tokens } = await this.client.getToken(code);
    
    if (!tokens.access_token || !tokens.refresh_token) {
      throw new Error('Tokens inválidos recebidos do Google');
    }

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiryDate: tokens.expiry_date || Date.now() + 3600000 // 1 hora padrão
    };
  }

  /**
   * Renovar access token usando refresh token
   */
  static async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; expiryDate: number }> {
    if (!this.client) {
      this.initialize();
    }

    if (!this.client) {
      throw new Error('Google OAuth não configurado');
    }

    this.client.setCredentials({
      refresh_token: refreshToken
    });

    const { credentials } = await this.client.refreshAccessToken();

    if (!credentials.access_token) {
      throw new Error('Falha ao renovar access token');
    }

    return {
      accessToken: credentials.access_token,
      expiryDate: credentials.expiry_date || Date.now() + 3600000
    };
  }

  /**
   * Verificar se token está expirado
   */
  static isTokenExpired(expiryDate: number): boolean {
    return Date.now() >= expiryDate - 60000; // 1 minuto de margem
  }

  /**
   * Obter access token válido (renova se necessário)
   */
  static async getValidAccessToken(
    accessToken: string | undefined,
    refreshToken: string | undefined,
    expiryDate: number | undefined
  ): Promise<string> {
    if (!accessToken || !refreshToken) {
      throw new Error('Tokens OAuth não configurados');
    }

    // Se não há data de expiração ou token está expirado, renovar
    if (!expiryDate || this.isTokenExpired(expiryDate)) {
      logger.info('Renovando access token do Google');
      const refreshed = await this.refreshAccessToken(refreshToken);
      return refreshed.accessToken;
    }

    return accessToken;
  }

  /**
   * Scopes necessários para cada serviço Google
   */
  static getScopesForService(service: 'drive' | 'sheets' | 'calendar'): string[] {
    const scopes: Record<string, string[]> = {
      drive: [
        'https://www.googleapis.com/auth/drive.file' // Acesso apenas a arquivos criados pela app
      ],
      sheets: [
        'https://www.googleapis.com/auth/spreadsheets' // Acesso a planilhas
      ],
      calendar: [
        'https://www.googleapis.com/auth/calendar.events' // Criar eventos no calendário
      ]
    };

    return scopes[service] || [];
  }
}

// Inicializar automaticamente
GoogleOAuthService.initialize();
