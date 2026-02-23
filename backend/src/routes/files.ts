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
    fileSize: 10 * 1024 * 1024, // 10MB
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

    const { paymentRequestId, paymentScheduleId, formSubmissionId, maintenanceId, vehicleId } = req.body;

    const uploadOptions: {
      paymentRequestId?: string;
      paymentScheduleId?: string;
      formSubmissionId?: string;
      maintenanceId?: string;
      vehicleId?: string;
    } = {};
    
    if (paymentRequestId) uploadOptions.paymentRequestId = String(paymentRequestId);
    if (paymentScheduleId) uploadOptions.paymentScheduleId = String(paymentScheduleId);
    if (formSubmissionId) uploadOptions.formSubmissionId = String(formSubmissionId);
    if (maintenanceId) uploadOptions.maintenanceId = String(maintenanceId);
    if (vehicleId) uploadOptions.vehicleId = String(vehicleId);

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
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro interno ao deletar arquivo',
    });
  }
});

export default router;

