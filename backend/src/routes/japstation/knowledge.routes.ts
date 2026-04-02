import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess, requireJapStationElevated } from './japstationAuth';
import { isJapStationTableMissingError } from '../../utils/japstationDb';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

const VALID_CATEGORIAS = ['guia', 'gravacao', 'pdf', 'link'];

const materialSelect = {
  id: true,
  categoria: true,
  titulo: true,
  resumo: true,
  url: true,
  tags: true,
  criadoEm: true,
  atualizadoEm: true,
  criadoPor: { select: { id: true, name: true, picture: true } },
};

// GET /api/japstation/knowledge
router.get('/', async (_req: AuthRequest, res: Response) => {
  try {
    const items = await prisma.japKnowledgeMaterial.findMany({
      select: materialSelect,
      orderBy: { atualizadoEm: 'desc' },
    });
    return res.json({ success: true, data: items });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      return res.json({ success: true, data: [] });
    }
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// POST /api/japstation/knowledge
router.post('/', async (req: AuthRequest, res: Response) => {
  const { categoria, titulo, resumo, url, tags } = req.body;
  if (!titulo?.trim()) return res.status(400).json({ success: false, message: 'Titulo obrigatorio' });
  if (!VALID_CATEGORIAS.includes(categoria)) {
    return res.status(400).json({ success: false, message: 'Categoria invalida' });
  }
  try {
    const item = await prisma.japKnowledgeMaterial.create({
      data: {
        categoria,
        titulo: titulo.trim(),
        resumo: (resumo || '').trim(),
        url: (url || '').trim(),
        tags: Array.isArray(tags) ? tags : [],
        criadoPorId: req.user!.id,
      },
      select: materialSelect,
    });
    return res.status(201).json({ success: true, data: item });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// PATCH /api/japstation/knowledge/:id
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const id = req.params['id']!;
  const { categoria, titulo, resumo, url, tags } = req.body;
  try {
    const existing = await prisma.japKnowledgeMaterial.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Material nao encontrado' });

    const data: Record<string, unknown> = {};
    if (titulo !== undefined) data['titulo'] = titulo.trim();
    if (resumo !== undefined) data['resumo'] = resumo.trim();
    if (url !== undefined) data['url'] = url.trim();
    if (tags !== undefined) data['tags'] = Array.isArray(tags) ? tags : [];
    if (categoria !== undefined && VALID_CATEGORIAS.includes(categoria)) data['categoria'] = categoria;

    const item = await prisma.japKnowledgeMaterial.update({
      where: { id },
      data,
      select: materialSelect,
    });
    return res.json({ success: true, data: item });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

// DELETE /api/japstation/knowledge/:id
router.delete('/:id', requireJapStationElevated, async (req: AuthRequest, res: Response) => {
  const id = req.params['id']!;
  try {
    const existing = await prisma.japKnowledgeMaterial.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Material nao encontrado' });
    await prisma.japKnowledgeMaterial.delete({ where: { id } });
    return res.json({ success: true, message: 'Material removido' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message });
  }
});

export const japStationKnowledgeRoutes = router;
