import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { requireJapReceiveAccess } from '../middleware/modulePermission';
import { ModulePermissionService } from '../services/modulePermissionService';
import { getGoToService } from '../services/japreceive/gotoService';
import { INTERACAO_CANAL, INTERACAO_ORIGEM, REGUA_ETAPAS } from '../services/japreceive/reguaConstants';
import { listTitulosForN8n } from '../services/japreceive/teste/titulosForN8n';
import { SisproIngestionService } from '../services/japreceive/sisproIngestionService';
import { getResumoCobradores, getDetalheCobrador, upsertCobradorMeta } from '../services/japreceive/cobradorResumoService';
import { z } from 'zod';

/**
 * Rotas do módulo JAPReceive (Cobrança).
 * Inclui régua de cobrança, ações GoTo (call, send-message) e integrações.
 */
const router = Router();
void [prisma, ModulePermissionService];

router.use(authenticateToken);
router.use(requireJapReceiveAccess);

// GET /api/japreceive/health — health check do módulo (útil para integrações e monitoramento)
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    module: 'japreceive',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    // Futuro: status de integrações (ex.: apiExterna: 'connected')
    integrations: {},
  });
});

// GET /api/japreceive/config — configuração do módulo (feature flags, integrações régua)
router.get('/config', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      features: {
        dashboard: true,
        cobranca: true,
        metas: true,
        relatorios: true,
        regua: true,
      },
      integrations: {
        sispro: { enabled: !!process.env['SISPRO_BASE_URL'] || !!process.env['JAPRECEIVE_SISPRO_BASE_URL'] },
        marketingCloud: { enabled: !!process.env['MARKETING_CLOUD_CLIENT_ID'] },
        goto: { enabled: !!process.env['GOTO_CLIENT_ID'] },
      },
    },
  });
});

// ========================
// Integração SISPRO via n8n
// ========================

const sisproTituloSchema = z.object({
  externalId: z.string(),
  numeroTitulo: z.string(),
  parcela: z.string().optional(),
  filial: z.string().optional(),
  estabelecimento: z.string().optional(),
  valor: z.number(),
  saldo: z.number().optional(),
  dataVencimento: z.string(),
  statusFinanceiro: z.string(),
  diasAtraso: z.number().optional(),
  cliente: z.object({
    externalId: z.string().optional(),
    nome: z.string(),
    cpfCnpj: z.string().optional(),
    contatos: z
      .array(
        z.object({
          email: z.string().optional(),
          telefone: z.string().optional(),
          whatsapp: z.string().optional(),
          consentWhatsapp: z.boolean().optional(),
          consentEmail: z.boolean().optional(),
          preferenciaCanal: z.enum(['email', 'whatsapp']).optional(),
        })
      )
      .optional(),
  }),
});

const sisproBaixaSchema = z.object({
  externalId: z.string(),
  dataBaixa: z.string(),
  statusFinanceiro: z.string(),
  valorPago: z.number().optional(),
});

// POST /api/japreceive/integrations/sispro/titulos/batch
router.post('/integrations/sispro/titulos/batch', async (req: Request, res: Response) => {
  try {
    const bodySchema = z.object({
      origem: z.string().optional(),
      titulos: z.array(sisproTituloSchema),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Payload inválido para importação de títulos',
        errors: parsed.error.flatten(),
      });
      return;
    }

    const { processed } = await SisproIngestionService.importTitulos(parsed.data.titulos as any);
    res.json({ success: true, processed });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      message: e?.message ?? 'Erro ao importar títulos do SISPRO',
    });
  }
});

// POST /api/japreceive/integrations/sispro/titulos/baixas
router.post('/integrations/sispro/titulos/baixas', async (req: Request, res: Response) => {
  try {
    const bodySchema = z.object({
      baixas: z.array(sisproBaixaSchema),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Payload inválido para importação de baixas',
        errors: parsed.error.flatten(),
      });
      return;
    }

    const { processed } = await SisproIngestionService.importBaixas(parsed.data.baixas as any);
    res.json({ success: true, processed });
  } catch (e: any) {
    res.status(500).json({
      success: false,
      message: e?.message ?? 'Erro ao importar baixas do SISPRO',
    });
  }
});

// GET /api/japreceive/dashboard/stats — estatísticas para o dashboard admin (dados reais)
router.get('/dashboard/stats', async (_req: Request, res: Response) => {
  try {
    const [titulosAbertos, titulosPagosTotal, somaSaldoAberto, tarefasPendentes, ligacoesReativasPendentes, atribuicoesPendentes] = await Promise.all([
      prisma.japReceiveTitulo.count({ where: { status: 'ABERTO' } }),
      prisma.japReceiveTitulo.count({ where: { status: 'PAGO' } }),
      prisma.japReceiveTitulo.aggregate({
        where: { status: 'ABERTO' },
        _sum: { saldo: true },
      }).then((r) => Number(r._sum.saldo ?? 0)),
      prisma.japReceiveTarefaCobrador.count({ where: { status: 'PENDENTE' } }),
      prisma.japReceiveLigacaoReativa.count({ where: { status: 'PENDENTE' } }),
      prisma.japReceiveTituloAtribuicao.count({
        where: { statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
      }),
    ]);

    res.json({
      success: true,
      data: {
        previsaoEntrada: somaSaldoAberto,
        totalTitulosAbertos: titulosAbertos,
        totalCobrancas: titulosAbertos + titulosPagosTotal,
        cobrancasPendentes: atribuicoesPendentes,
        tarefasPendentes,
        totalNegativados: 0,
        totalJuridico: 0,
        totalTitulosPagos: titulosPagosTotal,
        ligacoesReativasPendentes,
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar estatísticas' });
  }
});

// GET /api/japreceive/regua/etapas — configuração das 17 etapas (para frontend)
router.get('/regua/etapas', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: REGUA_ETAPAS.map((e) => ({
      code: e.code,
      diaOffset: e.diaOffset,
      tipo: e.tipo,
      nome: e.nome,
      objetivo: e.objetivo,
    })),
  });
});

// GET /api/japreceive/regua/tarefas — tarefas do cobrador (usuário logado)
router.get('/regua/tarefas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const tarefas = await prisma.japReceiveTarefaCobrador.findMany({
      where: { responsavelId: userId, status: 'PENDENTE' },
      include: {
        titulo: {
          include: {
            cliente: { include: { contatos: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({
      success: true,
      data: tarefas.map((t) => ({
        id: t.id,
        tituloId: t.tituloId,
        etapaCode: t.etapaCode,
        status: t.status,
        observacao: t.observacao,
        createdAt: t.createdAt,
        titulo: t.titulo
          ? {
              valor: Number(t.titulo.valor),
              vencimento: t.titulo.vencimento,
              cliente: t.titulo.cliente
                ? { nome: t.titulo.cliente.nome, contato: t.titulo.cliente.contatos?.[0] }
                : null,
            }
          : null,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar tarefas' });
  }
});

// GET /api/japreceive/ligacoes-reativas — ligações reativas (pendentes/atribuídas ao cobrador)
router.get('/ligacoes-reativas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const list = await prisma.japReceiveLigacaoReativa.findMany({
      where: { OR: [{ atribuidoParaId: userId }, { status: 'PENDENTE', atribuidoParaId: null }] },
      orderBy: { dataInicio: 'desc' },
      take: 100,
      include: { cliente: true, titulo: true },
    });
    res.json({
      success: true,
      data: list.map((l) => ({
        id: l.id,
        cliente: l.cliente?.nome ?? '—',
        tituloId: l.tituloId,
        telefoneOrigem: l.telefoneOrigem,
        status: l.status,
        dataInicio: l.dataInicio,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar ligações reativas' });
  }
});

// GET /api/japreceive/teste/titulos — títulos para N8N (dados reais da base local)
router.get('/teste/titulos', async (req: Request, res: Response) => {
  try {
    const limitRaw = req.query['limit'] != null ? Number(req.query['limit']) : undefined;
    const statusRaw = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
    const diasMinRaw = req.query['diasMin'] != null ? Number(req.query['diasMin']) : undefined;
    const diasMaxRaw = req.query['diasMax'] != null ? Number(req.query['diasMax']) : undefined;
    const limit = limitRaw != null && !Number.isNaN(limitRaw) ? limitRaw : 100;
    const filters: Parameters<typeof listTitulosForN8n>[1] = { limit };
    if (statusRaw) filters.status = statusRaw;
    if (diasMinRaw != null && !Number.isNaN(diasMinRaw)) filters.diasMin = diasMinRaw;
    if (diasMaxRaw != null && !Number.isNaN(diasMaxRaw)) filters.diasMax = diasMaxRaw;
    const { items, total } = await listTitulosForN8n(prisma, filters);
    res.json({ success: true, data: items, total });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar títulos para teste' });
  }
});

// GET /api/japreceive/cobradores — lista de cobradores (para admin escolher qual usuário ver)
// Só quem tem canAccessJapReceiveAdmin (ou é admin global) pode listar.
router.get('/cobradores', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    const isAdmin = authReq.user?.role === 'admin';
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japfinance');
    const canAccessAdmin = isAdmin || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessAdmin) {
      res.status(403).json({ success: false, message: 'Sem permissão para listar cobradores' });
      return;
    }
    const rows = await prisma.modulePermission.findMany({
      where: {
        moduleName: 'japfinance',
        canAccessJapReceive: true,
        user: { isActive: true },
      },
      select: {
        userId: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
    const cobradores = rows.map((r) => ({
      id: r.user.id,
      name: r.user.name,
      email: r.user.email,
    }));
    res.json({ success: true, data: cobradores });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar cobradores' });
  }
});

async function requireJapReceiveAdmin(req: Request, res: Response): Promise<{ userId: string } | null> {
  const authReq = req as { user?: { id: string; role: string } };
  const userId = authReq.user?.id;
  const isAdmin = authReq.user?.role === 'admin';
  if (!userId) {
    res.status(401).json({ success: false, message: 'Não autenticado' });
    return null;
  }
  const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japfinance');
  const canAccessAdmin = isAdmin || (permission?.canAccessJapReceiveAdmin === true);
  if (!canAccessAdmin) {
    res.status(403).json({ success: false, message: 'Sem permissão para painel de colaboradores' });
    return null;
  }
  return { userId };
}

// GET /api/japreceive/cobradores/resumo — resumo de todos os cobradores (meta, arrecadado, pendentes, notas)
router.get('/cobradores/resumo', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const data = await getResumoCobradores(prisma);
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar resumo de cobradores' });
  }
});

// GET /api/japreceive/cobradores/me/detalhe — detalhe do cobrador logado (sem precisar de admin)
router.get('/cobradores/me/detalhe', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const data = await getDetalheCobrador(prisma, userId);
    if (!data) {
      res.status(404).json({ success: false, message: 'Cobrador não encontrado' });
      return;
    }
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar detalhe do cobrador' });
  }
});

// GET /api/japreceive/cobradores/:id/detalhe — detalhe de um cobrador (mensal + semanal). Se id === 'me', retorna o logado (sem exigir admin).
router.get('/cobradores/:id/detalhe', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do cobrador obrigatório' });
      return;
    }
    const authReq = req as { user?: { id: string } };
    const effectiveId = id === 'me' ? authReq.user?.id : id;
    if (id === 'me') {
      if (!effectiveId) {
        res.status(401).json({ success: false, message: 'Não autenticado' });
        return;
      }
    } else {
      const auth = await requireJapReceiveAdmin(req, res);
      if (!auth) return;
    }
    const data = await getDetalheCobrador(prisma, effectiveId!);
    if (!data) {
      res.status(404).json({ success: false, message: 'Cobrador não encontrado' });
      return;
    }
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao buscar detalhe do cobrador' });
  }
});

// PATCH /api/japreceive/cobradores/:id/meta — atualizar meta e/ou notas do cobrador no período atual
router.patch('/cobradores/:id/meta', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do cobrador obrigatório' });
      return;
    }
    const periodo = req.body?.periodo as string | undefined;
    const now = new Date();
    const periodoAtual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const p = periodo && /^\d{4}-\d{2}$/.test(periodo) ? periodo : periodoAtual;
    const metaValor = req.body?.metaValor != null ? Number(req.body.metaValor) : undefined;
    const notas = req.body?.notas !== undefined ? String(req.body.notas) : undefined;
    if (metaValor === undefined && notas === undefined) {
      res.status(400).json({ success: false, message: 'Envie metaValor e/ou notas' });
      return;
    }
    const data: { metaValor?: number; notas?: string } = {};
    if (metaValor !== undefined) data.metaValor = metaValor;
    if (notas !== undefined) data.notas = notas;
    await upsertCobradorMeta(prisma, id, p, data);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar meta/notas' });
  }
});

// POST /api/japreceive/actions/call — click-to-call (GoTo)
router.post('/actions/call', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { tituloId } = req.body as { tituloId?: string };
    if (!tituloId) {
      res.status(400).json({ success: false, message: 'tituloId obrigatório' });
      return;
    }
    const titulo = await prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: { cliente: { include: { contatos: true } } },
    });
    if (!titulo) {
      res.status(404).json({ success: false, message: 'Título não encontrado' });
      return;
    }
    const telefone = titulo.cliente?.contatos?.[0]?.telefone ?? titulo.cliente?.contatos?.[0]?.whatsapp;
    if (!telefone) {
      res.status(400).json({ success: false, message: 'Cliente sem telefone cadastrado' });
      return;
    }
    const goto = getGoToService();
    const result = await goto.initiateCall({ userId, tituloId, telefoneDestino: telefone });
    if (result.success && result.callId) {
      await prisma.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: INTERACAO_CANAL.LIGACAO,
          origem: INTERACAO_ORIGEM.MANUAL,
          providerId: result.callId,
          status: 'INICIADA',
        },
      });
    }
    if (!result.success) {
      res.status(502).json({ success: false, message: result.error ?? 'Falha ao iniciar chamada' });
      return;
    }
    res.json({
      success: true,
      data: {
        callId: result.callId,
        ...(result.dialNumber ? { dialNumber: result.dialNumber } : {}),
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao iniciar chamada' });
  }
});

// POST /api/japreceive/actions/send-message — envio manual (GoTo)
router.post('/actions/send-message', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { tituloId, canal, texto } = req.body as { tituloId?: string; canal?: 'WHATSAPP' | 'SMS'; texto?: string };
    if (!tituloId) {
      res.status(400).json({ success: false, message: 'tituloId obrigatório' });
      return;
    }
    const titulo = await prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: { cliente: { include: { contatos: true } } },
    });
    if (!titulo) {
      res.status(404).json({ success: false, message: 'Título não encontrado' });
      return;
    }
    const contato = titulo.cliente?.contatos?.[0];
    const destinatario = canal === 'WHATSAPP' ? (contato?.whatsapp ?? contato?.telefone) : (contato?.telefone ?? contato?.whatsapp);
    if (!destinatario) {
      res.status(400).json({ success: false, message: 'Cliente sem contato para envio' });
      return;
    }
    const goto = getGoToService();
    const result = await goto.sendMessage({
      userId,
      tituloId,
      canal: canal ?? 'WHATSAPP',
      destinatario,
      ...(typeof texto === 'string' ? { texto } : {}),
    });
    if (result.success && result.messageId) {
      await prisma.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: canal === 'SMS' ? INTERACAO_CANAL.SMS : INTERACAO_CANAL.WHATSAPP,
          origem: INTERACAO_ORIGEM.MANUAL,
          providerId: result.messageId,
          status: 'ENVIADA',
        },
      });
    }
    if (!result.success) {
      res.status(502).json({ success: false, message: result.error ?? 'Falha ao enviar mensagem' });
      return;
    }
    res.json({ success: true, data: { messageId: result.messageId } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao enviar mensagem' });
  }
});

export default router;
