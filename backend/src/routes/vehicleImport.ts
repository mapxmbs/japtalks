import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { logger } from '../utils/logger';
import {
  importVehicles,
  importFuelEntries,
  importMaintenances,
  importFleet,
  isFleetFormat,
} from '../services/vehicle/importService';
import { extractMaintenanceFromInvoice } from '../services/vehicle/invoiceExtractionService';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    if (allowed.includes(file.mimetype) || file.originalname.endsWith('.xlsx') || file.originalname.endsWith('.xls')) {
      cb(null, true);
    } else {
      cb(new Error('Apenas arquivos Excel (.xlsx, .xls) são aceitos'));
    }
  },
});

const invoiceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Apenas PDF ou imagens (JPG, PNG, WebP) são aceitos'));
    }
  },
});

router.use(authenticateToken);

// POST /api/vehicle-import/vehicles?dryRun=true
// Auto-detecta formato: se for planilha FROTA (multi-sheet / cabeçalho com PLACA:), usa importFleet
router.post('/vehicles', requirePermission('vehicle.fleet.edit'), upload.single('file'), async (req, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'Arquivo não enviado' });
    }
    const dryRun = req.query['dryRun'] === 'true';
    const fleet = await isFleetFormat(req.file.buffer);
    if (fleet) {
      const result = await importFleet(req.file.buffer, dryRun, true);
      return res.json({ success: true, data: result, dryRun, detectedFormat: 'fleet' });
    }
    const result = await importVehicles(req.file.buffer, dryRun);
    return res.json({ success: true, data: result, dryRun });
  } catch (err) {
    logger.error('vehicleImport/vehicles:', err);
    return res.status(400).json({ success: false, message: (err as Error).message || 'Erro ao processar planilha' });
  }
});

// POST /api/vehicle-import/fuel?dryRun=true
router.post('/fuel', requirePermission('vehicle.fuel.create'), upload.single('file'), async (req, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'Arquivo não enviado' });
    }
    const dryRun = req.query['dryRun'] === 'true';
    const userId = (req as AuthRequest).user?.id;
    const result = await importFuelEntries(req.file.buffer, dryRun, userId);
    return res.json({ success: true, data: result, dryRun });
  } catch (err) {
    logger.error('vehicleImport/fuel:', err);
    return res.status(400).json({ success: false, message: (err as Error).message || 'Erro ao processar planilha' });
  }
});

// POST /api/vehicle-import/maintenances?dryRun=true
router.post('/maintenances', requirePermission('vehicle.maintenance.create'), upload.single('file'), async (req, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'Arquivo não enviado' });
    }
    const dryRun = req.query['dryRun'] === 'true';
    const result = await importMaintenances(req.file.buffer, dryRun);
    return res.json({ success: true, data: result, dryRun });
  } catch (err) {
    logger.error('vehicleImport/maintenances:', err);
    return res.status(400).json({ success: false, message: (err as Error).message || 'Erro ao processar planilha' });
  }
});

// POST /api/vehicle-import/fleet?dryRun=true
// Importa planilha FROTA (multi-sheet): veículos + histórico de manutenções
router.post('/fleet', requirePermission('vehicle.fleet.edit'), upload.single('file'), async (req, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'Arquivo não enviado' });
    }
    const dryRun = req.query['dryRun'] === 'true';
    const result = await importFleet(req.file.buffer, dryRun);
    return res.json({ success: true, data: result, dryRun });
  } catch (err) {
    logger.error('vehicleImport/fleet:', err);
    return res.status(400).json({ success: false, message: (err as Error).message || 'Erro ao processar planilha' });
  }
});

// POST /api/vehicle-import/maintenance-from-invoice
// Extrai dados de nota fiscal (PDF/imagem) — NÃO cria a manutenção
router.post('/maintenance-from-invoice', requirePermission('vehicle.maintenance.create'), invoiceUpload.single('file'), async (req, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'Arquivo não enviado' });
    }
    const data = await extractMaintenanceFromInvoice(req.file.buffer, req.file.mimetype);
    return res.json({ success: true, data });
  } catch (err) {
    logger.error('vehicleImport/maintenance-from-invoice:', err);
    return res.status(400).json({ success: false, message: (err as Error).message || 'Erro ao processar nota fiscal' });
  }
});

export { router as vehicleImportRoutes };
