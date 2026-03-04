import { Router, Response } from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import {
  importVehicles,
  importFuelEntries,
  importMaintenances,
} from '../services/vehicle/importService';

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

router.use(authenticateToken);

// POST /api/vehicle-import/vehicles?dryRun=true
router.post('/vehicles', upload.single('file'), async (req, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'Arquivo não enviado' });
    }
    const dryRun = req.query['dryRun'] === 'true';
    const result = await importVehicles(req.file.buffer, dryRun);
    return res.json({ success: true, data: result, dryRun });
  } catch (err) {
    logger.error('vehicleImport/vehicles:', err);
    return res.status(400).json({ success: false, message: (err as Error).message || 'Erro ao processar planilha' });
  }
});

// POST /api/vehicle-import/fuel?dryRun=true
router.post('/fuel', upload.single('file'), async (req, res: Response) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ success: false, message: 'Arquivo não enviado' });
    }
    const dryRun = req.query['dryRun'] === 'true';
    const result = await importFuelEntries(req.file.buffer, dryRun);
    return res.json({ success: true, data: result, dryRun });
  } catch (err) {
    logger.error('vehicleImport/fuel:', err);
    return res.status(400).json({ success: false, message: (err as Error).message || 'Erro ao processar planilha' });
  }
});

// POST /api/vehicle-import/maintenances?dryRun=true
router.post('/maintenances', upload.single('file'), async (req, res: Response) => {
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

export { router as vehicleImportRoutes };
