import { logger } from '../../utils/logger';
import { GoogleOAuthService } from './googleOAuthService';
import { GoogleSheetsIntegrationConfig } from './integrationService';

export class GoogleSheetsService {
  /**
   * Adicionar linha em planilha do Google Sheets
   */
  static async appendRow(
    config: GoogleSheetsIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<boolean> {
    try {
      const { spreadsheetId, sheetName = 'Sheet1', accessToken, refreshToken, tokenExpiry } = config;

      if (!spreadsheetId) {
        logger.warn('Google Sheets spreadsheetId não configurado');
        return false;
      }

      // Converter tokenExpiry para number (timestamp) se necessário
      let expiryTimestamp: number | undefined;
      if (tokenExpiry) {
        if (typeof tokenExpiry === 'number') {
          expiryTimestamp = tokenExpiry;
        } else if (tokenExpiry instanceof Date) {
          expiryTimestamp = tokenExpiry.getTime();
        } else if (typeof tokenExpiry === 'string') {
          expiryTimestamp = new Date(tokenExpiry).getTime();
        }
      }

      // Obter access token válido
      const validToken = await GoogleOAuthService.getValidAccessToken(
        accessToken,
        refreshToken,
        expiryTimestamp
      );

      const { submission, form, submitter } = data;

      // Preparar dados da linha
      const values = [
        [
          new Date().toISOString(),
          event,
          form?.title || 'Formulário',
          submission.id,
          submitter?.name || 'Usuário',
          submitter?.email || '',
          submission.status,
          JSON.stringify(submission.submissionData)
        ]
      ];

      // Adicionar linha na planilha
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A1:append?valueInputOption=RAW`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${validToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          values
        })
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error('Erro ao adicionar linha no Google Sheets:', {
          status: response.status,
          error
        });
        return false;
      }

      logger.info('Linha adicionada no Google Sheets com sucesso', {
        spreadsheetId,
        sheetName,
        event
      });

      return true;
    } catch (error: any) {
      logger.error('Erro ao adicionar linha no Google Sheets:', {
        error: error.message,
        spreadsheetId: config.spreadsheetId
      });
      return false;
    }
  }
}
