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

    // Normalizar o caminho original (resolver caminhos relativos e normalizar separadores)
    let filePath = file.path;
    const triedPaths: string[] = [];
    
    // Extrair nome do arquivo
    const filename = path.basename(file.path);
    
    // Função helper para normalizar caminho e adicionar à lista de tentativas
    const tryPath = (testPath: string, description?: string): boolean => {
      // Normalizar separadores e resolver caminho
      let normalizedPath: string;
      if (path.isAbsolute(testPath)) {
        normalizedPath = path.normalize(testPath);
      } else {
        normalizedPath = path.resolve(process.cwd(), testPath);
      }
      
      // Evitar duplicatas
      if (triedPaths.includes(normalizedPath)) {
        return false;
      }
      
      triedPaths.push(normalizedPath);
      
      // Tentar verificar se existe
      if (fs.existsSync(normalizedPath)) {
        filePath = normalizedPath;
        if (description) {
          logger.info(`✅ Arquivo encontrado: ${description}`, { filePath });
        }
        return true;
      }
      
      return false;
    };
    
    // 1. Tentar caminho original (resolvido)
    if (tryPath(file.path, 'caminho original')) {
      return fs.readFileSync(filePath);
    }
    
    // 2. Tentar caminho original normalizando separadores (Windows \ vs Unix /)
    const normalizedOriginal = file.path.replace(/\\/g, path.sep).replace(/\//g, path.sep);
    if (normalizedOriginal !== file.path && tryPath(normalizedOriginal, 'caminho original com separadores normalizados')) {
      return fs.readFileSync(filePath);
    }
    
    // 3. Tentar com base no UPLOAD_PATH atual (usando apenas o nome do arquivo)
    const uploadPathFile = path.join(UPLOAD_PATH, filename);
    if (tryPath(uploadPathFile, 'diretório de upload')) {
      return fs.readFileSync(filePath);
    }
    
    // 4. Tentar caminho absoluto do UPLOAD_PATH
    const absoluteUploadPath = path.resolve(UPLOAD_PATH, filename);
    if (tryPath(absoluteUploadPath, 'caminho absoluto do upload')) {
      return fs.readFileSync(filePath);
    }
    
    // 5. Tentar resolver UPLOAD_PATH relativo a partir do CWD
    const resolvedUploadPath = path.resolve(process.cwd(), UPLOAD_PATH, filename);
    if (tryPath(resolvedUploadPath, 'upload path resolvido do CWD')) {
      return fs.readFileSync(filePath);
    }
    
    // 6. Se o caminho original tinha "uploads" no início, tentar sem ele
    if (file.path.startsWith('uploads') || file.path.startsWith('uploads\\') || file.path.startsWith('uploads/')) {
      const withoutUploadsPrefix = file.path.replace(/^uploads[\\\/]?/, '');
      const directPath = path.join(UPLOAD_PATH, withoutUploadsPrefix);
      if (tryPath(directPath, 'caminho sem prefixo uploads')) {
        return fs.readFileSync(filePath);
      }
    }
    
    // Se chegou aqui, o arquivo não foi encontrado em nenhum caminho
    const uploadDirExists = fs.existsSync(UPLOAD_PATH);
    const uploadDirContents = uploadDirExists 
      ? fs.readdirSync(UPLOAD_PATH).slice(0, 20) // Primeiros 20 arquivos para debug
      : [];
    
    // Verificar se o arquivo existe com nome similar (case-insensitive)
    let similarFile: string | null = null;
    if (uploadDirExists) {
      try {
        const files = fs.readdirSync(UPLOAD_PATH);
        similarFile = files.find(f => f.toLowerCase() === filename.toLowerCase()) || null;
      } catch {
        // Ignorar erro ao listar arquivos
      }
    }
    
    logger.error('❌ Arquivo físico não encontrado em nenhum caminho', {
      fileId,
      filename: file.filename,
      originalName: file.originalName,
      originalPath: file.path,
      triedPaths,
      uploadPath: UPLOAD_PATH,
      uploadDirExists,
      uploadDirSample: uploadDirContents,
      similarFileFound: similarFile,
      currentWorkingDir: process.cwd(),
    });
    
    let errorMessage = `Arquivo físico não encontrado. ID: ${fileId}, Nome: ${file.filename || file.originalName}.`;
    if (similarFile) {
      errorMessage += ` Arquivo similar encontrado: ${similarFile} (pode ser problema de case-sensitivity).`;
    }
    errorMessage += ` Caminhos testados: ${triedPaths.join(', ')}.`;
    errorMessage += ` Diretório de upload: ${UPLOAD_PATH} ${uploadDirExists ? '(existe)' : '(não existe)'}.`;
    
    throw new Error(errorMessage);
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

