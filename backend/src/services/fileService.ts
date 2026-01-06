import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

const UPLOAD_PATH = process.env['UPLOAD_PATH'] || './uploads';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg', // Alguns sistemas enviam jpg em vez de jpeg
  'image/png',
  'image/gif',
  'image/webp', // Adicionar suporte a WebP
  'image/bmp', // Adicionar suporte a BMP
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'application/msword', // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
];

// Mapeamento de extensões para mimetypes (fallback para validação)
const EXTENSION_TO_MIME_TYPE: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.pdf': 'application/pdf',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

// Garantir que o diretório de upload existe
const ensureUploadDirectory = () => {
  if (!fs.existsSync(UPLOAD_PATH)) {
    fs.mkdirSync(UPLOAD_PATH, { recursive: true });
    logger.info(`📁 Diretório de upload criado: ${UPLOAD_PATH}`);
  }
};

ensureUploadDirectory();

export interface FileUploadResult {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
}

export class FileService {
  static async uploadFile(
    file: Express.Multer.File,
    uploadedBy: string,
    options?: {
      paymentRequestId?: string;
      paymentScheduleId?: string;
      formSubmissionId?: string;
    }
  ): Promise<FileUploadResult> {
    try {
      // Validar tamanho
      if (file.size > MAX_FILE_SIZE) {
        throw new Error(`Arquivo excede o tamanho máximo de ${MAX_FILE_SIZE / 1024 / 1024}MB`);
      }

      // Validar tipo - normalizar mimetype (remover espaços, converter para lowercase)
      const normalizedMimeType = file.mimetype.toLowerCase().trim();
      const normalizedAllowedTypes = ALLOWED_MIME_TYPES.map(type => type.toLowerCase().trim());
      const fileExtension = path.extname(file.originalname).toLowerCase();
      
      // Verificar se o mimetype está na lista permitida
      let isValidMimeType = normalizedAllowedTypes.includes(normalizedMimeType);
      let finalMimeType = file.mimetype;
      
      // Se não estiver, tentar validar pela extensão do arquivo
      if (!isValidMimeType) {
        const expectedMimeType = EXTENSION_TO_MIME_TYPE[fileExtension];
        
        if (expectedMimeType && normalizedAllowedTypes.includes(expectedMimeType.toLowerCase())) {
          // Se a extensão corresponde a um tipo permitido, aceitar mesmo com mimetype diferente
          logger.info('✅ Arquivo aceito pela extensão', {
            originalName: file.originalname,
            extension: fileExtension,
            receivedMimeType: file.mimetype,
            expectedMimeType: expectedMimeType
          });
          isValidMimeType = true;
          finalMimeType = expectedMimeType; // Usar o mimetype correto baseado na extensão
        }
      }
      
      if (!isValidMimeType) {
        logger.warn('❌ Tipo de arquivo rejeitado', {
          received: file.mimetype,
          normalized: normalizedMimeType,
          originalName: file.originalname,
          extension: fileExtension,
          allowed: ALLOWED_MIME_TYPES,
        });
        throw new Error(`Tipo de arquivo não permitido: ${file.mimetype}. Tipos permitidos: ${ALLOWED_MIME_TYPES.join(', ')}`);
      }

      // Gerar nome único
      const uniqueFilename = `${uuidv4()}${fileExtension}`;
      const filePath = path.join(UPLOAD_PATH, uniqueFilename);

      // Salvar arquivo
      fs.writeFileSync(filePath, file.buffer);

      // Criar registro no banco
      const fileRecord = await prisma.file.create({
        data: {
          filename: uniqueFilename,
          originalName: file.originalname,
          mimeType: finalMimeType,
          size: BigInt(file.size),
          path: filePath,
          uploadedBy,
          paymentRequestId: options?.paymentRequestId ?? null,
          paymentScheduleId: options?.paymentScheduleId ?? null,
          formSubmissionId: options?.formSubmissionId ?? null,
        },
      });

      logger.info('📎 Arquivo enviado com sucesso', {
        fileId: fileRecord.id,
        originalName: file.originalname,
        size: file.size,
      });

      return {
        id: fileRecord.id,
        filename: fileRecord.filename,
        originalName: fileRecord.originalName,
        mimeType: fileRecord.mimeType,
        size: Number(fileRecord.size),
        path: fileRecord.path,
      };
    } catch (error) {
      logger.error('❌ Erro ao fazer upload de arquivo:', error);
      throw error;
    }
  }

  static async getFile(fileId: string) {
    const file = await prisma.file.findUnique({
      where: { id: fileId },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!file) {
      throw new Error('Arquivo não encontrado');
    }

    return file;
  }

  static async getFileBuffer(fileId: string): Promise<Buffer> {
    const file = await this.getFile(fileId);

    // Tentar diferentes caminhos possíveis
    let filePath = file.path;
    const triedPaths: string[] = [filePath];
    
    // Se o caminho não existir, tentar construir com base no UPLOAD_PATH atual
    if (!fs.existsSync(filePath)) {
      // Extrair apenas o nome do arquivo
      const filename = path.basename(filePath);
      const alternativePath = path.join(UPLOAD_PATH, filename);
      triedPaths.push(alternativePath);
      
      logger.warn('⚠️ Arquivo não encontrado no caminho original', {
        fileId,
        originalPath: filePath,
        alternativePath,
        filename: file.filename,
        uploadPath: UPLOAD_PATH,
      });
      
      // Verificar se existe no caminho alternativo
      if (fs.existsSync(alternativePath)) {
        filePath = alternativePath;
        logger.info('✅ Arquivo encontrado no caminho alternativo', { filePath });
      } else {
        // Tentar caminho absoluto se o caminho original era relativo
        if (!path.isAbsolute(file.path)) {
          const absolutePath = path.resolve(process.cwd(), file.path);
          triedPaths.push(absolutePath);
          if (fs.existsSync(absolutePath)) {
            filePath = absolutePath;
            logger.info('✅ Arquivo encontrado no caminho absoluto', { filePath });
          }
        }
        
        // Se ainda não encontrou, verificar se o diretório de upload existe
        if (!fs.existsSync(filePath)) {
          const uploadDirExists = fs.existsSync(UPLOAD_PATH);
          const uploadDirContents = uploadDirExists 
            ? fs.readdirSync(UPLOAD_PATH).slice(0, 10) // Primeiros 10 arquivos para debug
            : [];
          
          logger.error('❌ Arquivo físico não encontrado em nenhum caminho', {
            fileId,
            filename: file.filename,
            originalName: file.originalName,
            originalPath: file.path,
            triedPaths,
            uploadPath: UPLOAD_PATH,
            uploadDirExists,
            uploadDirSample: uploadDirContents,
            currentWorkingDir: process.cwd(),
          });
          
          throw new Error(
            `Arquivo físico não encontrado. ID: ${fileId}, Nome: ${file.filename || file.originalName}. ` +
            `Caminhos testados: ${triedPaths.join(', ')}. ` +
            `Diretório de upload: ${UPLOAD_PATH} ${uploadDirExists ? '(existe)' : '(não existe)'}`
          );
        }
      }
    }

    try {
      return fs.readFileSync(filePath);
    } catch (readError: any) {
      logger.error('❌ Erro ao ler arquivo do sistema de arquivos', {
        fileId,
        filePath,
        error: readError.message,
      });
      throw new Error(`Erro ao ler arquivo do sistema de arquivos: ${readError.message}`);
    }
  }

  static async deleteFile(fileId: string): Promise<void> {
    const file = await this.getFile(fileId);

    // Deletar arquivo físico
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    // Deletar registro no banco
    await prisma.file.delete({
      where: { id: fileId },
    });

    logger.info('🗑️ Arquivo deletado', { fileId, filename: file.filename });
  }

  static async getFilesByPaymentRequest(paymentRequestId: string) {
    return prisma.file.findMany({
      where: { paymentRequestId },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getFilesByPaymentSchedule(paymentScheduleId: string) {
    return prisma.file.findMany({
      where: { paymentScheduleId },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

