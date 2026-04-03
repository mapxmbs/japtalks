import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { supabase, FILES_BUCKET, getSupabase } from '../lib/supabase';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';

const UPLOAD_PATH = process.env['UPLOAD_PATH'] || './uploads';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB (vídeos precisam de mais espaço)
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/bmp',
  'video/mp4',
  'video/webm',
  'video/quicktime', // .mov
  'video/x-msvideo', // .avi
  'video/x-matroska', // .mkv
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'application/msword', // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/vnd.ms-powerpoint', // .ppt
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
  'text/plain',
  'text/csv',
  'image/svg+xml',
  'image/heic',
  'image/heif',
  'application/zip',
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
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
  '.mkv': 'video/x-matroska',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.txt': 'text/plain',
  '.csv': 'text/csv',
  '.svg': 'image/svg+xml',
  '.heic': 'image/heic',
  '.heif': 'image/heif',
  '.zip': 'application/zip',
};

// Garantir que o diretório de upload existe
const ensureUploadDirectory = () => {
  if (!fs.existsSync(UPLOAD_PATH)) {
    fs.mkdirSync(UPLOAD_PATH, { recursive: true });
    logger.info(`📁 Diretório de upload criado: ${UPLOAD_PATH}`);
  }
};

ensureUploadDirectory();

const THUMBNAIL_MAX_EDGE = 256;
const THUMB_WEBP_QUALITY = 78;
/** ~268M pixels — evita decompression bomb; acima disso sharp rejeita. */
const SHARP_INPUT_PIXEL_LIMIT = 268_402_689;

export interface FileUploadResult {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
}

type FileWithUploader = Prisma.FileGetPayload<{
  include: {
    uploader: {
      select: {
        id: true;
        name: true;
        email: true;
      };
    };
  };
}>;

export class FileService {
  /**
   * Envia o buffer para o Supabase Storage (mesmo bucket dos arquivos JAPHUB).
   * Não cria registro em `files` — uso por JapStation (jap_files) e outros.
   */
  static async uploadBufferToSupabase(
    file: Express.Multer.File,
    relaxedMimeValidation?: boolean
  ): Promise<{ path: string; mimeType: string }> {
    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`Arquivo excede o tamanho máximo de ${MAX_FILE_SIZE / 1024 / 1024}MB`);
    }

    const normalizedMimeType = file.mimetype.toLowerCase().trim();
    const fileExtension = path.extname(file.originalname).toLowerCase();

    let isValidMimeType: boolean;
    let finalMimeType: string;

    if (relaxedMimeValidation) {
      isValidMimeType = true;
      finalMimeType =
        normalizedMimeType ||
        EXTENSION_TO_MIME_TYPE[fileExtension] ||
        'application/octet-stream';
    } else {
      const normalizedAllowedTypes = ALLOWED_MIME_TYPES.map((type) => type.toLowerCase().trim());
      isValidMimeType = normalizedAllowedTypes.includes(normalizedMimeType);
      finalMimeType = file.mimetype;

      if (!isValidMimeType) {
        const expectedMimeType = EXTENSION_TO_MIME_TYPE[fileExtension];
        if (expectedMimeType && normalizedAllowedTypes.includes(expectedMimeType.toLowerCase())) {
          isValidMimeType = true;
          finalMimeType = expectedMimeType;
        }
      }

      if (!isValidMimeType) {
        throw new Error(
          `Tipo de arquivo não permitido: ${file.mimetype}. Tipos permitidos: ${ALLOWED_MIME_TYPES.join(', ')}`
        );
      }
    }

    const uniqueFilename = `${uuidv4()}${fileExtension}`;

    if (!supabase) {
      throw new Error(
        'Armazenamento não configurado no servidor: defina SUPABASE_URL (https://xxx.supabase.co) e SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente do deploy (ex.: Railway). O limite de 50 MB só vale depois que o Storage estiver ativo.'
      );
    }

    logger.info('📤 Fazendo upload para Supabase Storage...', {
      filename: uniqueFilename,
      size: file.size,
      mimeType: finalMimeType,
      bucket: FILES_BUCKET,
    });

    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    if (listError) {
      logger.error('❌ Erro ao listar buckets do Supabase:', listError);
      throw new Error(`Erro ao verificar buckets: ${listError.message}`);
    }

    const bucketExists = buckets?.some((bucket) => bucket.name === FILES_BUCKET);
    if (!bucketExists) {
      const availableBuckets = buckets?.map((b) => b.name).join(', ') || 'nenhum';
      throw new Error(
        `Bucket "${FILES_BUCKET}" não encontrado no Supabase Storage. Buckets disponíveis: ${availableBuckets || 'nenhum'}.`
      );
    }

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(FILES_BUCKET)
      .upload(uniqueFilename, file.buffer, {
        contentType: finalMimeType,
        upsert: false,
      });

    if (uploadError) {
      logger.error('❌ Erro ao fazer upload para Supabase Storage:', {
        error: uploadError.message,
        bucket: FILES_BUCKET,
        filename: uniqueFilename,
      });
      throw new Error(`Erro ao fazer upload: ${uploadError.message}`);
    }

    logger.info('✅ Arquivo enviado para Supabase Storage', {
      path: uploadData.path,
    });

    return { path: uploadData.path, mimeType: finalMimeType };
  }

  static async uploadFile(
    file: Express.Multer.File,
    uploadedBy: string,
    options?: {
      paymentRequestId?: string;
      paymentScheduleId?: string;
      formSubmissionId?: string;
      maintenanceId?: string;
      vehicleId?: string;
      vehicleInspectionId?: string;
      fuelEntryId?: string;
      label?: string;
      subscriptionRenewalId?: string;
      subscriptionId?: string; // Comprovante de criação da assinatura (1:1)
      /** JapForm: campo sem lista "Tipos aceitos" — aceita qualquer MIME dentro do limite de tamanho */
      relaxedMimeValidation?: boolean;
    }
  ): Promise<FileUploadResult> {
    try {
      const { path: storagePath, mimeType: finalMimeType } = await this.uploadBufferToSupabase(
        file,
        options?.relaxedMimeValidation
      );

      // Criar registro no banco (path = nome do arquivo no bucket)
      // Tipo any evita erro quando o Prisma client (ex.: raiz do monorepo) não tem os campos subscription* no tipo File
      const createData: any = {
        filename: storagePath,
        originalName: file.originalname,
        mimeType: finalMimeType,
        size: BigInt(file.size),
        path: storagePath,
        uploadedBy,
        paymentRequestId: options?.paymentRequestId ?? null,
        paymentScheduleId: options?.paymentScheduleId ?? null,
        formSubmissionId: options?.formSubmissionId ?? null,
        maintenanceId: options?.maintenanceId ?? null,
        vehicleId: options?.vehicleId ?? null,
        vehicleInspectionId: options?.vehicleInspectionId ?? null,
        fuelEntryId: options?.fuelEntryId ?? null,
        subscriptionRenewalId: options?.subscriptionRenewalId ?? null,
        subscriptionId: options?.subscriptionId ?? null,
      };
      const fileRecord = await prisma.file.create({ data: createData });

      // Persistir legenda da foto se informada (coluna files.label)
      if (options?.label != null && options.label !== '') {
        try {
          await prisma.$executeRaw`UPDATE files SET label = ${options.label} WHERE id = ${fileRecord.id}`;
        } catch {
          // Coluna label pode não existir; ignora para não quebrar o upload
        }
      }

      logger.info('📎 Arquivo registrado no banco de dados', {
        fileId: fileRecord.id,
        originalName: file.originalname,
        size: file.size,
        storagePath,
      });

      // Registrar histórico se o arquivo está associado a uma solicitação de pagamento
      if (options?.paymentRequestId) {
        try {
          // Buscar status atual da solicitação
          const request = await prisma.paymentRequest.findUnique({
            where: { id: options.paymentRequestId },
            select: { status: true }
          });

          if (request) {
            const fileSizeKB = (file.size / 1024).toFixed(2);
            const fileType = file.originalname.split('.').pop()?.toUpperCase() || 'ARQUIVO';
            
            await prisma.paymentStatusHistory.create({
              data: {
                requestId: options.paymentRequestId,
                fromStatus: request.status,
                toStatus: request.status,
                changedBy: uploadedBy,
                notes: `Comprovante anexado: ${file.originalname} (${fileSizeKB} KB, ${fileType})`
              }
            });

            logger.info('📝 Histórico registrado para anexo de comprovante', {
              requestId: options.paymentRequestId,
              fileId: fileRecord.id,
              fileName: file.originalname
            });
          }
        } catch (historyError: any) {
          // Não falhar o upload se houver erro ao criar histórico
          logger.error('⚠️ Erro ao registrar histórico de anexo de comprovante:', {
            error: historyError?.message,
            requestId: options.paymentRequestId,
            fileId: fileRecord.id
          });
        }
      }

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

  /** Gera URL assinada (Supabase Storage). Retorna null se arquivo for local (legado). Se file for passado, evita segunda consulta ao DB. */
  static async createSignedUrl(fileId: string, expiresInSeconds: number = 300, file?: { path: string }): Promise<string | null> {
    const f = file ?? await this.getFile(fileId);
    const isSupabaseStorage = !f.path.includes(path.sep) && !f.path.includes('/') && !f.path.includes('\\');
    if (!isSupabaseStorage) return null;

    const supabase = getSupabase();
    const { data, error } = await supabase.storage
      .from(FILES_BUCKET)
      .createSignedUrl(f.path, expiresInSeconds);

    if (error) {
      logger.error('Erro ao gerar URL assinada', { fileId, path: f.path, error: error.message });
      throw new Error(`Erro ao gerar URL: ${error.message}`);
    }
    if (!data?.signedUrl) return null;
    return data.signedUrl;
  }

  static async getFileBuffer(fileId: string): Promise<Buffer> {
    const file = await this.getFile(fileId);

    // Verificar se o arquivo está no Supabase Storage (path sem barra = nome do arquivo no bucket)
    // Ou se é um arquivo antigo no sistema de arquivos (path com barras = caminho local)
    const isSupabaseStorage = !file.path.includes(path.sep) && !file.path.includes('/') && !file.path.includes('\\');

    if (isSupabaseStorage) {
      // Arquivo no Supabase Storage
      logger.info('📥 Baixando arquivo do Supabase Storage', {
        fileId,
        storagePath: file.path,
      });

      const { data, error } = await getSupabase().storage
        .from(FILES_BUCKET)
        .download(file.path);

      if (error) {
        logger.error('❌ Erro ao baixar arquivo do Supabase Storage:', {
          fileId,
          path: file.path,
          error: error.message,
          errorName: error.name,
        });
        throw new Error(`Arquivo não encontrado no Supabase Storage: ${error.message}`);
      }

      if (!data) {
        throw new Error(`Arquivo não encontrado no Supabase Storage. ID: ${fileId}`);
      }

      // Converter Blob para Buffer
      const arrayBuffer = await data.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      logger.info('✅ Arquivo baixado do Supabase Storage com sucesso', {
        fileId,
        size: buffer.length,
      });

      return buffer;
    } else {
      // Arquivo antigo no sistema de arquivos local (compatibilidade retroativa)
      logger.info('📥 Tentando baixar arquivo do sistema de arquivos local (arquivo antigo)', {
        fileId,
        localPath: file.path,
      });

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
      
      // Tentar diferentes variações de caminho
      if (tryPath(file.path, 'caminho original')) {
        return fs.readFileSync(filePath);
      }
      
      const normalizedOriginal = file.path.replace(/\\/g, path.sep).replace(/\//g, path.sep);
      if (normalizedOriginal !== file.path && tryPath(normalizedOriginal, 'caminho original com separadores normalizados')) {
        return fs.readFileSync(filePath);
      }
      
      const uploadPathFile = path.join(UPLOAD_PATH, filename);
      if (tryPath(uploadPathFile, 'diretório de upload')) {
        return fs.readFileSync(filePath);
      }
      
      const absoluteUploadPath = path.resolve(UPLOAD_PATH, filename);
      if (tryPath(absoluteUploadPath, 'caminho absoluto do upload')) {
        return fs.readFileSync(filePath);
      }
      
      const resolvedUploadPath = path.resolve(process.cwd(), UPLOAD_PATH, filename);
      if (tryPath(resolvedUploadPath, 'upload path resolvido do CWD')) {
        return fs.readFileSync(filePath);
      }
      
      if (file.path.startsWith('uploads') || file.path.startsWith('uploads\\') || file.path.startsWith('uploads/')) {
        const withoutUploadsPrefix = file.path.replace(/^uploads[\\\/]?/, '');
        const directPath = path.join(UPLOAD_PATH, withoutUploadsPrefix);
        if (tryPath(directPath, 'caminho sem prefixo uploads')) {
          return fs.readFileSync(filePath);
        }
      }
      
      // Se chegou aqui, o arquivo não foi encontrado
      logger.error('❌ Arquivo físico não encontrado no sistema de arquivos local', {
        fileId,
        filename: file.filename,
        originalName: file.originalName,
        originalPath: file.path,
        triedPaths,
        uploadPath: UPLOAD_PATH,
      });
      
      throw new Error(
        `Arquivo físico não encontrado. ID: ${fileId}, Nome: ${file.filename || file.originalName}. ` +
        `Este parece ser um arquivo antigo que foi perdido. Caminhos testados: ${triedPaths.join(', ')}.`
      );
    }
  }

  /** Chave no bucket (Supabase) ou nome relativo em uploads/thumbnails (legado). */
  private static thumbnailStorageKey(fileId: string): string {
    return `thumbnails/${fileId}.webp`;
  }

  private static fileIsInSupabaseStorage(filePath: string): boolean {
    return !filePath.includes(path.sep) && !filePath.includes('/') && !filePath.includes('\\');
  }

  private static localThumbnailPath(fileId: string): string {
    return path.join(UPLOAD_PATH, 'thumbnails', `${fileId}.webp`);
  }

  private static async renderThumbnailWebp(original: Buffer): Promise<Buffer> {
    return sharp(original, { limitInputPixels: SHARP_INPUT_PIXEL_LIMIT })
      .rotate()
      .resize(THUMBNAIL_MAX_EDGE, THUMBNAIL_MAX_EDGE, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: THUMB_WEBP_QUALITY, effort: 4 })
      .toBuffer();
  }

  /**
   * Retorna WebP pequeno para preview em grade (cache em Storage ou disco).
   * Lança se o arquivo não existir ou não for imagem raster suportada pelo sharp.
   */
  static async getImageThumbnailWebp(fileId: string): Promise<Buffer> {
    const file = await this.getFile(fileId);
    const mime = (file.mimeType || '').toLowerCase();
    if (!mime.startsWith('image/')) {
      throw new Error('Arquivo não é imagem');
    }
    // SVG e similares: sharp pode falhar — tratamos abaixo
    if (mime === 'image/svg+xml') {
      throw new Error('Formato de imagem não suportado para miniatura');
    }

    const supabase = this.fileIsInSupabaseStorage(file.path);

    if (supabase) {
      const thumbKey = this.thumbnailStorageKey(fileId);
      const { data: cached, error: cacheErr } = await getSupabase().storage
        .from(FILES_BUCKET)
        .download(thumbKey);

      if (!cacheErr && cached) {
        const ab = await cached.arrayBuffer();
        return Buffer.from(ab);
      }

      const original = await this.getFileBuffer(fileId);
      let webp: Buffer;
      try {
        webp = await this.renderThumbnailWebp(original);
      } catch (e: any) {
        logger.warn('Falha ao gerar thumbnail (sharp)', { fileId, message: e?.message });
        throw new Error('Não foi possível gerar miniatura desta imagem');
      }

      const { error: upErr } = await getSupabase().storage.from(FILES_BUCKET).upload(thumbKey, webp, {
        contentType: 'image/webp',
        upsert: true,
      });
      if (upErr) {
        logger.warn('Thumbnail gerado mas não persistido no Storage', { fileId, message: upErr.message });
      }
      return webp;
    }

    // Legado: disco local
    const dir = path.join(UPLOAD_PATH, 'thumbnails');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const localThumb = this.localThumbnailPath(fileId);
    if (fs.existsSync(localThumb)) {
      return fs.readFileSync(localThumb);
    }

    const original = await this.getFileBuffer(fileId);
    let webp: Buffer;
    try {
      webp = await this.renderThumbnailWebp(original);
    } catch (e: any) {
      logger.warn('Falha ao gerar thumbnail local (sharp)', { fileId, message: e?.message });
      throw new Error('Não foi possível gerar miniatura desta imagem');
    }
    fs.writeFileSync(localThumb, webp);
    return webp;
  }

  static async deleteFile(fileId: string, deletedBy?: string): Promise<void> {
    const file = await this.getFile(fileId);

    // Verificar autorização: só o criador da solicitação pode excluir anexos vinculados
    // e apenas enquanto o compliance não tiver sido aprovado
    if (file.paymentRequestId && deletedBy) {
      const request = await prisma.paymentRequest.findUnique({
        where: { id: file.paymentRequestId },
        select: { requesterId: true, status: true }
      });

      if (request) {
        if (request.requesterId !== deletedBy) {
          throw new Error('Apenas o criador da solicitação pode excluir anexos');
        }

        const blockedStatuses = ['COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];
        if (blockedStatuses.includes(request.status)) {
          throw new Error('Não é possível excluir anexos após a aprovação do compliance');
        }
      }
    }

    // Salvar informações necessárias antes de deletar
    const paymentRequestId = file.paymentRequestId;
    const fileName = file.originalName;

    // Registrar histórico antes de deletar se o arquivo está associado a uma solicitação
    if (paymentRequestId && deletedBy) {
      try {
        const request = await prisma.paymentRequest.findUnique({
          where: { id: paymentRequestId },
          select: { status: true }
        });

        if (request) {
          await prisma.paymentStatusHistory.create({
            data: {
              requestId: paymentRequestId,
              fromStatus: request.status,
              toStatus: request.status,
              changedBy: deletedBy,
              notes: `Comprovante removido: ${fileName}`
            }
          });

          logger.info('📝 Histórico registrado para remoção de comprovante', {
            requestId: paymentRequestId,
            fileId: file.id,
            fileName: fileName
          });
        }
      } catch (historyError: any) {
        // Não falhar a deleção se houver erro ao criar histórico
        logger.error('⚠️ Erro ao registrar histórico de remoção de comprovante:', {
          error: historyError?.message,
          requestId: paymentRequestId,
          fileId: file.id
        });
      }
    }

    // Verificar se o arquivo está no Supabase Storage ou no sistema de arquivos local
    const isSupabaseStorage = !file.path.includes(path.sep) && !file.path.includes('/') && !file.path.includes('\\');

    if (isSupabaseStorage) {
      // Deletar do Supabase Storage
      logger.info('🗑️ Deletando arquivo do Supabase Storage', {
        fileId,
        storagePath: file.path,
      });

      const thumbKey = FileService.thumbnailStorageKey(fileId);
      const { error: storageError } = await getSupabase().storage
        .from(FILES_BUCKET)
        .remove([file.path]);

      if (storageError) {
        logger.error('❌ Erro ao deletar arquivo do Supabase Storage:', storageError);
      } else {
        logger.info('✅ Arquivo deletado do Supabase Storage', {
          fileId,
          storagePath: file.path,
        });
      }

      await getSupabase().storage.from(FILES_BUCKET).remove([thumbKey]);
    } else {
      // Deletar arquivo físico local (compatibilidade retroativa)
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
        logger.info('🗑️ Arquivo deletado do sistema de arquivos local', {
          fileId,
          localPath: file.path,
        });
      }
      const localThumb = FileService.localThumbnailPath(fileId);
      if (fs.existsSync(localThumb)) {
        try {
          fs.unlinkSync(localThumb);
        } catch {
          /* ignore */
        }
      }
    }

    // Deletar registro no banco
    await prisma.file.delete({
      where: { id: fileId },
    });

    logger.info('🗑️ Registro do arquivo deletado do banco de dados', {
      fileId,
      filename: file.filename,
    });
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

  static async getFilesByMaintenance(maintenanceId: string) {
    return prisma.file.findMany({
      where: { maintenanceId },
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

  static async getFilesByVehicle(vehicleId: string): Promise<FileWithUploader[]> {
    // O schema atual não possui coluna vehicle_id em files.
    // Mantemos compatibilidade sem quebrar inicialização do backend.
    logger.warn('getFilesByVehicle chamado, mas files.vehicle_id não existe no schema atual', { vehicleId });
    return [] as FileWithUploader[];
  }

  static async getFilesByFuelEntry(fuelEntryId: string): Promise<FileWithUploader[]> {
    // O schema atual não possui coluna fuel_entry_id em files.
    // Mantemos compatibilidade sem quebrar inicialização do backend.
    logger.warn('getFilesByFuelEntry chamado, mas files.fuel_entry_id não existe no schema atual', { fuelEntryId });
    return [] as FileWithUploader[];
  }

  /** Comprovantes de pagamento de uma renovação de assinatura (Gestão de Assinaturas) */
  static async getFilesBySubscriptionRenewal(subscriptionRenewalId: string) {
    return prisma.file.findMany({
      where: { subscriptionRenewalId } as any,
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

