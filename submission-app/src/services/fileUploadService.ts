/**
 * Serviço para upload de arquivos no submission-app
 */

import { getSubmissionApiBaseURL } from '../utils/apiBaseUrl'

const API_BASE_URL = getSubmissionApiBaseURL()

export interface UploadedFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
}

export interface FileUploadError {
  message: string;
  code?: string;
}

export interface FileUploadRequestOptions {
  /** Quando true, backend aceita qualquer MIME (JapForm com "Tipos aceitos" vazio) */
  relaxedMimeValidation?: boolean;
}

class FileUploadService {
  /**
   * Faz upload de um arquivo para o backend
   */
  async uploadFile(
    file: File,
    formSubmissionId?: string,
    requestOptions?: FileUploadRequestOptions
  ): Promise<UploadedFile> {
    try {
      const token = localStorage.getItem('japhub_token');
      
      if (!token) {
        throw new Error('Usuário não autenticado');
      }

      const formData = new FormData();
      formData.append('file', file);
      
      if (formSubmissionId) {
        formData.append('formSubmissionId', formSubmissionId);
      }
      if (requestOptions?.relaxedMimeValidation) {
        formData.append('formFieldUpload', 'true');
      }

      const response = await fetch(`${API_BASE_URL}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
          // Não definir Content-Type - o browser define automaticamente com boundary
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Erro ao fazer upload: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Erro ao fazer upload do arquivo');
      }

      return result.data;
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error);
      throw new Error(error.message || 'Erro desconhecido ao fazer upload');
    }
  }

  /**
   * Faz upload de múltiplos arquivos
   */
  async uploadFiles(
    files: File[],
    formSubmissionId?: string,
    requestOptions?: FileUploadRequestOptions
  ): Promise<UploadedFile[]> {
    const uploadPromises = files.map(file =>
      this.uploadFile(file, formSubmissionId, requestOptions)
    );
    
    return Promise.all(uploadPromises);
  }

  /**
   * Valida um arquivo antes do upload
   */
  validateFile(
    file: File, 
    maxSizeMB: number = 10, 
    acceptedTypes?: string[]
  ): { valid: boolean; error?: string } {
    // Validar tamanho
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return {
        valid: false,
        error: `Arquivo excede o tamanho máximo de ${maxSizeMB}MB`
      };
    }

    // Validar tipo (lista vazia = sem restrição no cliente)
    if (acceptedTypes && acceptedTypes.length > 0) {
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

      const isAccepted = acceptedTypes.some(type => {
        // Wildcard MIME (ex: image/*)
        if (type.endsWith('/*')) {
          const prefix = type.slice(0, -2);
          return file.type.startsWith(prefix + '/');
        }
        // Extensão de arquivo (ex: .jpg, .pdf)
        if (type.startsWith('.')) {
          return fileExtension === type.toLowerCase();
        }
        // MIME type completo (ex: application/pdf)
        return file.type === type;
      });

      if (!isAccepted) {
        return {
          valid: false,
          error: `Tipo de arquivo não permitido: ${file.type}`
        };
      }
    }

    return { valid: true };
  }

  /**
   * Formata tamanho do arquivo para exibição
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }
}

export const fileUploadService = new FileUploadService();
