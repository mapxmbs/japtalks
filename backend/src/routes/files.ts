import { Router, Request, Response } from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import { FileService } from '../services/fileService';
import { uploadLimiter } from '../middleware/rateLimiting';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

const router = Router();

// Configurar multer para armazenar em memória
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB (suporte a vídeos)
  },
});

router.use(authenticateToken);

// POST /api/files/upload
router.post('/upload', uploadLimiter, upload.single('file'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Nenhum arquivo enviado',
      });
    }

    const {
      paymentRequestId,
      paymentScheduleId,
      formSubmissionId,
      maintenanceId,
      vehicleId,
      vehicleInspectionId,
      fuelEntryId,
      label,
      subscriptionRenewalId,
      formFieldUpload,
    } = req.body;

    const uploadOptions: {
      paymentRequestId?: string;
      paymentScheduleId?: string;
      formSubmissionId?: string;
      maintenanceId?: string;
      vehicleId?: string;
      vehicleInspectionId?: string;
      fuelEntryId?: string;
      label?: string;
      subscriptionRenewalId?: string;
      relaxedMimeValidation?: boolean;
    } = {};
    
    if (paymentRequestId) uploadOptions.paymentRequestId = String(paymentRequestId);
    if (paymentScheduleId) uploadOptions.paymentScheduleId = String(paymentScheduleId);
    if (formSubmissionId) uploadOptions.formSubmissionId = String(formSubmissionId);
    if (maintenanceId) uploadOptions.maintenanceId = String(maintenanceId);
    if (vehicleId) uploadOptions.vehicleId = String(vehicleId);
    if (vehicleInspectionId) uploadOptions.vehicleInspectionId = String(vehicleInspectionId);
    if (fuelEntryId) uploadOptions.fuelEntryId = String(fuelEntryId);
    if (label != null && String(label).trim()) uploadOptions.label = String(label).trim();
    if (subscriptionRenewalId) uploadOptions.subscriptionRenewalId = String(subscriptionRenewalId);
    const relaxed =
      formFieldUpload === true ||
      formFieldUpload === 'true' ||
      formFieldUpload === '1';
    if (relaxed) uploadOptions.relaxedMimeValidation = true;

    const result = await FileService.uploadFile(req.file, req.user.id, uploadOptions);

    return res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    logger.error('Erro ao fazer upload de arquivo:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro interno ao fazer upload de arquivo',
    });
  }
});

// GET /api/files/payment-request/:requestId (deve vir antes de /:id para evitar conflito)
router.get('/payment-request/:requestId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { requestId } = req.params;
    if (!requestId) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório',
      });
    }
    const files = await FileService.getFilesByPaymentRequest(requestId);

    return res.json({
      success: true,
      data: files.map((file) => ({
        id: file.id,
        filename: file.filename,
        originalName: file.originalName,
        path: file.path,
        mimeType: file.mimeType,
        size: Number(file.size),
        createdAt: file.createdAt ? new Date(file.createdAt).toISOString() : new Date().toISOString(),
        uploader: file.uploader,
      })),
    });
  } catch (error: any) {
    logger.error('Erro ao listar arquivos da solicitação:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar arquivos',
    });
  }
});

// GET /api/files/payment-schedule/:scheduleId (deve vir antes de /:id para evitar conflito)
router.get('/payment-schedule/:scheduleId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { scheduleId } = req.params;
    if (!scheduleId) {
      return res.status(400).json({
        success: false,
        message: 'ID da programação é obrigatório',
      });
    }
    const files = await FileService.getFilesByPaymentSchedule(scheduleId);

    return res.json({
      success: true,
      data: files.map((file) => ({
        id: file.id,
        filename: file.filename,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: Number(file.size),
        createdAt: file.createdAt,
        uploader: file.uploader,
      })),
    });
  } catch (error: any) {
    logger.error('Erro ao listar arquivos da programação:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar arquivos',
    });
  }
});

// GET /api/files/maintenance/:maintenanceId - anexos da manutenção (nota fiscal, documentos)
router.get('/maintenance/:maintenanceId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { maintenanceId } = req.params;
    if (!maintenanceId) {
      return res.status(400).json({
        success: false,
        message: 'ID da manutenção é obrigatório',
      });
    }
    const files = await FileService.getFilesByMaintenance(maintenanceId);

    return res.json({
      success: true,
      data: files.map((file) => ({
        id: file.id,
        filename: file.filename,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: Number(file.size),
        createdAt: file.createdAt,
        uploader: file.uploader,
      })),
    });
  } catch (error: any) {
    logger.error('Erro ao listar anexos da manutenção:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro ao listar anexos',
    });
  }
});

// GET /api/files/fuel-entry/:fuelEntryId - anexos do abastecimento (nota fiscal, foto painel, etc.)
router.get('/fuel-entry/:fuelEntryId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { fuelEntryId } = req.params;
    if (!fuelEntryId) {
      return res.status(400).json({
        success: false,
        message: 'ID do abastecimento é obrigatório',
      });
    }
    const files = await FileService.getFilesByFuelEntry(fuelEntryId);

    return res.json({
      success: true,
      data: files.map((file) => ({
        id: file.id,
        filename: file.filename,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: Number(file.size),
        label: (file as { label?: string | null }).label ?? undefined,
        createdAt: file.createdAt,
        uploader: file.uploader,
      })),
    });
  } catch (error: any) {
    logger.error('Erro ao listar anexos do abastecimento:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro ao listar anexos',
    });
  }
});

// GET /api/files/vehicle/:vehicleId - documentos do veículo (CRLV, seguro, etc.)
router.get('/vehicle/:vehicleId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { vehicleId } = req.params;
    if (!vehicleId) {
      return res.status(400).json({
        success: false,
        message: 'ID do veículo é obrigatório',
      });
    }
    const files = await FileService.getFilesByVehicle(vehicleId);

    return res.json({
      success: true,
      data: files.map((file) => ({
        id: file.id,
        filename: file.filename,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: Number(file.size),
        createdAt: file.createdAt,
        uploader: file.uploader,
      })),
    });
  } catch (error: any) {
    logger.error('Erro ao listar documentos do veículo:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro ao listar documentos',
    });
  }
});

// POST /api/files/signed-urls — várias URLs em uma requisição (ex.: galeria do detalhe da inspeção)
router.post('/signed-urls', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ids = req.body?.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'ids (array) é obrigatório' });
    }
    const uniqueIds = Array.from(new Set(ids as string[])).slice(0, 50); // limite 50
    const expiresIn = 300; // 5 minutos
    const result: Record<string, string> = {};
    await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const file = await FileService.getFile(id);
          const url = await FileService.createSignedUrl(id, expiresIn, file);
          if (url) result[id] = url;
        } catch {
          // ignora arquivo inexistente ou sem URL assinada
        }
      })
    );
    return res.json({ success: true, data: result });
  } catch (error: any) {
    logger.error('Erro ao gerar URLs assinadas em lote:', error);
    return res.status(500).json({ success: false, message: error.message || 'Erro ao gerar URLs' });
  }
});

// GET /api/files/:id/signed-url (deve vir ANTES de /:id/download)
router.get('/:id/signed-url', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do arquivo é obrigatório',
      });
    }
    const file = await FileService.getFile(id);
    const expiresIn = 300; // 5 minutos
    const url = await FileService.createSignedUrl(id, expiresIn, file);
    if (url == null) {
      return res.status(501).json({
        success: false,
        message: 'URL assinada não disponível para este arquivo (armazenamento local)',
      });
    }
    return res.json({
      success: true,
      data: { url },
    });
  } catch (error: any) {
    logger.error('Erro ao gerar URL assinada:', error);
    return res.status(404).json({
      success: false,
      message: error.message || 'Arquivo não encontrado',
    });
  }
});

// GET /api/files/:id/download (deve vir ANTES de /:id para evitar que "download" seja capturado como ID)
router.get('/:id/download', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do arquivo é obrigatório',
      });
    }
    
    logger.info('📥 Tentando baixar arquivo', { 
      fileId: id, 
      userId: req.user?.id 
    });
    
    const file = await FileService.getFile(id);
    
    logger.info('📄 Informações do arquivo', {
      fileId: id,
      filename: file.filename,
      originalName: file.originalName,
      path: file.path,
      size: file.size.toString(),
    });
    
    const buffer = await FileService.getFileBuffer(id);

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);
    res.setHeader('Content-Length', buffer.length);

    logger.info('✅ Arquivo baixado com sucesso', {
      fileId: id,
      filename: file.originalName,
      size: buffer.length,
    });

    return res.send(buffer);
  } catch (error: any) {
    logger.error('Erro ao baixar arquivo:', error);
    return res.status(404).json({
      success: false,
      message: error.message || 'Arquivo não encontrado',
    });
  }
});

// GET /api/files/:id/thumbnail — WebP leve para grades e listas (cache no Storage/disco)
router.get('/:id/thumbnail', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do arquivo é obrigatório',
      });
    }

    const buffer = await FileService.getImageThumbnailWebp(id);

    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'private, max-age=604800');
    res.setHeader('Content-Length', String(buffer.length));

    return res.send(buffer);
  } catch (error: any) {
    const msg = error?.message || '';

    if (msg === 'Arquivo não é imagem' || msg === 'Formato de imagem não suportado para miniatura') {
      return res.status(404).json({ success: false, message: msg });
    }
    if (msg === 'Arquivo não encontrado' || msg.includes('não encontrado no Supabase') || msg.includes('Arquivo físico não encontrado')) {
      return res.status(404).json({ success: false, message: 'Arquivo não encontrado' });
    }
    if (msg === 'Não foi possível gerar miniatura desta imagem') {
      return res.status(422).json({ success: false, message: msg });
    }

    logger.error('Erro ao servir thumbnail:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao gerar miniatura',
    });
  }
});

// GET /api/files/:id (deve vir DEPOIS de /:id/download para evitar conflito)
router.get('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do arquivo é obrigatório',
      });
    }
    const file = await FileService.getFile(id);

    return res.json({
      success: true,
      data: {
        id: file.id,
        filename: file.filename,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: Number(file.size),
        createdAt: file.createdAt,
        uploader: file.uploader,
      },
    });
  } catch (error: any) {
    logger.error('Erro ao buscar arquivo:', error);
    return res.status(404).json({
      success: false,
      message: error.message || 'Arquivo não encontrado',
    });
  }
});

// DELETE /api/files/:id
router.delete('/:id', async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do arquivo é obrigatório',
      });
    }
    await FileService.deleteFile(id, req.user.id);

    return res.json({
      success: true,
      message: 'Arquivo deletado com sucesso',
    });
  } catch (error: any) {
    logger.error('Erro ao deletar arquivo:', error);
    const isAuthError = error.message?.includes('Apenas o criador') || error.message?.includes('Não é possível excluir');
    const status = isAuthError ? 403 : 500;
    return res.status(status).json({
      success: false,
      message: error.message || 'Erro interno ao deletar arquivo',
    });
  }
});

export default router;

