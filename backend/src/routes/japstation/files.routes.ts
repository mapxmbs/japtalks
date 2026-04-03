import { Router, Response } from 'express';
import multer, { MulterError } from 'multer';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
import { isJapStationTableMissingError } from '../../utils/japstationDb';
import { FileService } from '../../services/fileService';
import { getSupabase, FILES_BUCKET } from '../../lib/supabase';
import { logger } from '../../utils/logger';

const router = Router({ mergeParams: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

router.use(authenticateToken);
router.use(requireJapStationAccess);

const fileSelect = {
  id: true,
  nome: true,
  tipo: true,
  tamanho: true,
  url: true,
  pastaId: true,
  taskId: true,
  criadoEm: true,
  atualizadoEm: true,
  autor: { select: { id: true, name: true, picture: true } },
};

function inferJapTipo(mimetype: string, nome: string): string {
  if (mimetype.startsWith('image/')) return 'imagem';
  if (mimetype === 'application/pdf') return 'documento';
  const lower = nome.toLowerCase();
  if (lower.endsWith('.md') || lower.endsWith('.js') || lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'codigo';
  return 'arquivo';
}

async function removeFromStorageIfPresent(storagePath: string | null | undefined) {
  if (!storagePath?.trim() || storagePath.startsWith('http')) return;
  const key = storagePath.trim();
  if (key.includes('..')) return;
  try {
    const { error } = await getSupabase().storage.from(FILES_BUCKET).remove([key]);
    if (error) logger.warn('JapFile storage remove', { key, message: error.message });
  } catch (e: any) {
    logger.warn('JapFile storage remove failed', { key, message: e?.message });
  }
}

// GET /api/japstation/projects/:projectId/files
router.get('/', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const taskId = typeof req.query['taskId'] === 'string' ? req.query['taskId'] : undefined;
  try {
    const files = await prisma.japFile.findMany({
      where: {
        projetoId: projectId,
        ...(taskId ? { taskId } : {}),
      },
      select: fileSelect,
      orderBy: [{ tipo: 'asc' }, { criadoEm: 'desc' }],
    });
    return res.json({ success: true, data: files });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      return res.json({ success: true, data: [] });
    }
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// POST /api/japstation/projects/:projectId/files
router.post('/', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const { nome, tipo, tamanho, url, pastaId, taskId } = req.body;
  if (!nome?.trim()) return res.status(400).json({ success: false, message: 'Nome obrigatorio' });
  if (!tipo?.trim()) return res.status(400).json({ success: false, message: 'Tipo obrigatorio' });

  if (pastaId) {
    const parent = await prisma.japFile.findFirst({
      where: { id: pastaId, projetoId: projectId, tipo: 'pasta' },
    });
    if (!parent) return res.status(400).json({ success: false, message: 'Pasta pai nao encontrada' });
  }

  if (taskId) {
    const t = await prisma.japTask.findFirst({
      where: { id: taskId, projetoId: projectId },
      select: { id: true },
    });
    if (!t) return res.status(400).json({ success: false, message: 'Tarefa nao encontrada neste projeto' });
  }

  try {
    const file = await prisma.japFile.create({
      data: {
        nome: nome.trim(),
        tipo,
        tamanho: tamanho || null,
        url: url || null,
        projetoId: projectId,
        pastaId: pastaId || null,
        taskId: taskId || null,
        autorId: req.user!.id,
      },
      select: fileSelect,
    });
    return res.status(201).json({ success: true, data: file });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// POST /api/japstation/projects/:projectId/files/upload — multipart (campo file + taskId)
router.post(
  '/upload',
  (req: AuthRequest, res: Response, next) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err instanceof MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({ success: false, message: 'Arquivo excede o máximo de 50 MB.' });
        }
        return res.status(400).json({
          success: false,
          message: err.message || 'Erro ao processar o arquivo enviado.',
        });
      }
      if (err) return next(err);
      next();
    });
  },
  async (req: AuthRequest, res: Response) => {
    const projectId = req.params['projectId']!;
    const taskId = typeof req.body?.['taskId'] === 'string' ? req.body['taskId'] : '';
    if (!req.file) return res.status(400).json({ success: false, message: 'Arquivo obrigatorio' });
    if (!taskId) return res.status(400).json({ success: false, message: 'taskId obrigatorio' });

    const task = await prisma.japTask.findFirst({
      where: { id: taskId, projetoId: projectId },
      select: { id: true },
    });
    if (!task) return res.status(404).json({ success: false, message: 'Tarefa nao encontrada' });

    try {
      // Validação de MIME mais permissiva (extensão + octet-stream) — evita 500 em arquivos pequenos com MIME “estranho”
      const { path: storagePath, mimeType } = await FileService.uploadBufferToSupabase(req.file, true);
      const tamanhoKb = `${(req.file.size / 1024).toFixed(1)} KB`;
      const tipo = inferJapTipo(mimeType, req.file.originalname);

      const file = await prisma.japFile.create({
        data: {
          nome: req.file.originalname,
          tipo,
          tamanho: tamanhoKb,
          url: storagePath,
          projetoId: projectId,
          taskId,
          pastaId: null,
          autorId: req.user!.id,
        },
        select: fileSelect,
      });
      return res.status(201).json({ success: true, data: file });
    } catch (e: any) {
      const msg = e?.message || 'Erro ao enviar';
      logger.error('JapStation upload falhou', { projectId, taskId, message: msg });
      const isStorageConfig = /Armazenamento não configurado|SUPABASE_URL|Supabase não configurado/i.test(msg);
      const isMime = /Tipo de arquivo não permitido/i.test(msg);
      const isBucket = /Bucket .* não encontrado/i.test(msg);
      const status = isMime ? 400 : isStorageConfig || isBucket ? 503 : 500;
      return res.status(status).json({ success: false, message: msg });
    }
  }
);

// GET /api/japstation/projects/:projectId/files/:fileId/signed-url
router.get('/:fileId/signed-url', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const fileId = req.params['fileId']!;
  try {
    const existing = await prisma.japFile.findFirst({
      where: { id: fileId, projetoId: projectId },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Arquivo nao encontrado' });
    if (!existing.url || existing.url.startsWith('http')) {
      return res.status(501).json({ success: false, message: 'Arquivo sem storage para URL assinada' });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase.storage
      .from(FILES_BUCKET)
      .createSignedUrl(existing.url, 300);
    if (error || !data?.signedUrl) {
      return res.status(500).json({ success: false, message: error?.message || 'Erro ao gerar URL' });
    }
    return res.json({ success: true, data: { url: data.signedUrl } });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// PATCH /api/japstation/projects/:projectId/files/:fileId
router.patch('/:fileId', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const fileId = req.params['fileId']!;
  const { nome, pastaId } = req.body;
  try {
    const existing = await prisma.japFile.findFirst({
      where: { id: fileId, projetoId: projectId },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Arquivo nao encontrado' });

    if (pastaId !== undefined && pastaId !== null) {
      if (pastaId === fileId) {
        return res.status(400).json({ success: false, message: 'Nao pode mover para dentro de si mesmo' });
      }
      const isDescendant = async (parentId: string, targetId: string): Promise<boolean> => {
        const children = await prisma.japFile.findMany({
          where: { pastaId: parentId, tipo: 'pasta' },
          select: { id: true },
        });
        for (const child of children) {
          if (child.id === targetId) return true;
          if (await isDescendant(child.id, targetId)) return true;
        }
        return false;
      };
      if (existing.tipo === 'pasta' && await isDescendant(fileId, pastaId)) {
        return res.status(400).json({ success: false, message: 'Nao pode mover pasta para dentro de subpasta' });
      }
    }

    const data: Record<string, unknown> = {};
    if (nome !== undefined) data['nome'] = nome.trim();
    if (pastaId !== undefined) data['pastaId'] = pastaId;

    const file = await prisma.japFile.update({
      where: { id: fileId },
      data,
      select: fileSelect,
    });
    return res.json({ success: true, data: file });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// DELETE /api/japstation/projects/:projectId/files/:fileId
router.delete('/:fileId', async (req: AuthRequest, res: Response) => {
  const projectId = req.params['projectId']!;
  const fileId = req.params['fileId']!;
  try {
    const existing = await prisma.japFile.findFirst({
      where: { id: fileId, projetoId: projectId },
    });
    if (!existing) return res.status(404).json({ success: false, message: 'Arquivo nao encontrado' });
    if (existing.tipo !== 'pasta') await removeFromStorageIfPresent(existing.url);
    await prisma.japFile.delete({ where: { id: fileId } });
    return res.json({ success: true, message: 'Arquivo removido' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

export const japStationFilesRoutes = router;
