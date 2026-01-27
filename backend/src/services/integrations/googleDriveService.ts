import { logger } from '../../utils/logger';
import { GoogleOAuthService } from './googleOAuthService';
import { GoogleDriveIntegrationConfig } from './integrationService';

export class GoogleDriveService {
  /**
   * Salvar arquivo no Google Drive
   */
  static async saveFile(
    config: GoogleDriveIntegrationConfig,
    fileName: string,
    fileContent: Buffer | string,
    mimeType: string = 'application/json'
  ): Promise<boolean> {
    try {
      const { folderId, accessToken, refreshToken, tokenExpiry } = config;

      if (!folderId) {
        logger.warn('Google Drive folderId não configurado');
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

      // Upload do arquivo usando multipart
      const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
      const metadata = JSON.stringify({
        name: fileName,
        parents: [folderId]
      });

      const fileContentBuffer = typeof fileContent === 'string' 
        ? Buffer.from(fileContent, 'utf-8')
        : fileContent;

      // Construir body multipart manualmente
      const multipartBody = Buffer.concat([
        Buffer.from(`--${boundary}\r\n`),
        Buffer.from('Content-Type: application/json\r\n\r\n'),
        Buffer.from(metadata),
        Buffer.from(`\r\n--${boundary}\r\n`),
        Buffer.from(`Content-Type: ${mimeType}\r\n\r\n`),
        fileContentBuffer,
        Buffer.from(`\r\n--${boundary}--\r\n`)
      ]);

      const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${validToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: multipartBody
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error('Erro ao salvar arquivo no Google Drive:', {
          status: response.status,
          error
        });
        return false;
      }

      logger.info('Arquivo salvo no Google Drive com sucesso', {
        fileName,
        folderId
      });

      return true;
    } catch (error: any) {
      logger.error('Erro ao salvar arquivo no Google Drive:', {
        error: error.message,
        folderId: config.folderId
      });
      return false;
    }
  }

  /**
   * Salvar submissão como arquivo JSON no Google Drive
   */
  static async saveSubmission(
    config: GoogleDriveIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<boolean> {
    try {
      const { submission, form } = data;
      const fileName = `submission_${submission.id}_${Date.now()}.json`;
      const fileContent = JSON.stringify({
        event,
        form: {
          id: form?.id,
          title: form?.title
        },
        submission: {
          id: submission.id,
          status: submission.status,
          data: submission.submissionData,
          createdAt: submission.createdAt
        },
        timestamp: new Date().toISOString()
      }, null, 2);

      return await this.saveFile(config, fileName, fileContent, 'application/json');
    } catch (error: any) {
      logger.error('Erro ao salvar submissão no Google Drive:', error);
      return false;
    }
  }
}
