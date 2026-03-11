import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { requireJapReceiveAccess } from '../middleware/modulePermission';
import { ModulePermissionService } from '../services/modulePermissionService';
import { getGoToService } from '../services/japreceive/gotoService';
import { INTERACAO_CANAL, INTERACAO_ORIGEM, REGUA_ETAPAS } from '../services/japreceive/reguaConstants';
import { listTitulosForN8n, type TitulosForN8nFilters } from '../services/japreceive/teste/titulosForN8n';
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
  numeroDocumento: z.string().optional(), // alias/override para exibição; se omitido usa numeroTitulo
  parcela: z.string().optional(),
  filial: z.string().optional(),
  estabelecimento: z.string().optional(),
  nomeEmpresa: z.string().optional(), // nome da empresa (ex.: Supabase nome_empresa)
  tipoDocumento: z.string().optional(), // ex: DUP, NF, BOLETO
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
    const now = new Date();
    const [titulosAbertos, titulosPagosTotal, somaSaldoAberto, somaVencido, somaSerasa, somaJuridico, tarefasPendentes, ligacoesReativasPendentes, atribuicoesPendentes, totalNegativados, totalJuridico, atribuicoesAtivas] = await Promise.all([
      prisma.japReceiveTitulo.count({ where: { status: { in: ['ABERTO', 'PARCIAL'] } } }),
      prisma.japReceiveTitulo.count({ where: { status: 'PAGO' } }),
      prisma.japReceiveTitulo.aggregate({
        where: { status: { in: ['ABERTO', 'PARCIAL'] } },
        _sum: { saldo: true },
      }).then((r) => Number(r._sum.saldo ?? 0)),
      prisma.japReceiveTitulo.aggregate({
        where: { status: { in: ['ABERTO', 'PARCIAL'] }, vencimento: { lt: now } },
        _sum: { saldo: true },
      }).then((r) => Number(r._sum.saldo ?? 0)),
      prisma.japReceiveTitulo.aggregate({
        where: { status: 'CANCELADO' },
        _sum: { saldo: true },
      }).then((r) => Number(r._sum.saldo ?? 0)),
      prisma.japReceiveTitulo.aggregate({
        where: { status: 'RENEGOCIADO' },
        _sum: { saldo: true },
      }).then((r) => Number(r._sum.saldo ?? 0)),
      prisma.japReceiveTarefaCobrador.count({ where: { status: 'PENDENTE' } }),
      prisma.japReceiveLigacaoReativa.count({ where: { status: 'PENDENTE' } }),
      prisma.japReceiveTituloAtribuicao.count({
        where: { statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
      }),
      prisma.japReceiveTitulo.count({ where: { status: 'CANCELADO' } }),
      prisma.japReceiveTitulo.count({ where: { status: 'RENEGOCIADO' } }),
      prisma.japReceiveTituloAtribuicao.findMany({
        where: { statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
        select: { titulo: { select: { status: true, saldo: true } } },
      }),
    ]);
    const emCobrancaAtiva = atribuicoesAtivas.reduce((s, a) => {
      const t = a.titulo;
      if (!t || !['ABERTO', 'PARCIAL'].includes(t.status)) return s;
      return s + Number(t.saldo ?? 0);
    }, 0);

    res.json({
      success: true,
      data: {
        previsaoEntrada: somaSaldoAberto,
        totalVencido: somaVencido,
        emCobrancaAtiva,
        emSerasa: somaSerasa,
        emJuridicoValor: somaJuridico,
        totalTitulosAbertos: titulosAbertos,
        totalCobrancas: titulosAbertos + titulosPagosTotal,
        cobrancasPendentes: atribuicoesPendentes,
        tarefasPendentes,
        totalNegativados,
        totalJuridico,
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

const COBRANCA_STATUS_LABELS = ['Em Andamento', 'Pago', 'Negativado', 'Juridico', 'Aguardando'] as const;
type CobrancaStatusLabel = (typeof COBRANCA_STATUS_LABELS)[number];

function normalizeStatusCobranca(value?: string | null): CobrancaStatusLabel {
  const raw = (value ?? '').trim().toUpperCase();
  if (raw === 'PAGO') return 'Pago';
  if (raw === 'NEGATIVADO' || raw === 'CANCELADO') return 'Negativado';
  if (raw === 'JURIDICO' || raw === 'RENEGOCIADO') return 'Juridico';
  if (raw === 'AGUARDANDO') return 'Aguardando';
  if (raw === 'EM_ANDAMENTO' || raw === 'ABERTO' || raw === 'PARCIAL') return 'Em Andamento';

  const asLabel = (value ?? '').trim();
  if ((COBRANCA_STATUS_LABELS as readonly string[]).includes(asLabel)) {
    return asLabel as CobrancaStatusLabel;
  }
  return 'Em Andamento';
}

function mapStatusCobrancaToTituloStatus(value: CobrancaStatusLabel): string {
  if (value === 'Pago') return 'PAGO';
  if (value === 'Negativado') return 'CANCELADO';
  if (value === 'Juridico') return 'RENEGOCIADO';
  if (value === 'Aguardando') return 'ABERTO';
  return 'ABERTO';
}

// POST /api/japreceive/cobrancas/historico — registra avanço/manual de cobrança (cobrador)
router.post('/cobrancas/historico', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }

    const body = req.body as {
      tituloId?: string;
      statusCobranca?: string;
      tipoCobranca?: string;
      historico?: string;
      valorRecuperado?: number;
    };
    const tituloId = typeof body.tituloId === 'string' ? body.tituloId : undefined;
    if (!tituloId) {
      res.status(400).json({ success: false, message: 'tituloId é obrigatório' });
      return;
    }

    const atribuicao = await prisma.japReceiveTituloAtribuicao.findFirst({
      where: {
        tituloId,
        cobradorId: userId,
        statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] },
      },
      orderBy: { dataAtribuicao: 'desc' },
    });
    if (!atribuicao) {
      res.status(403).json({ success: false, message: 'Título não está atribuído a você' });
      return;
    }

    const statusCobranca = normalizeStatusCobranca(body.statusCobranca);
    const observacao = typeof body.historico === 'string' ? body.historico.trim() : '';
    const valorRecuperado = typeof body.valorRecuperado === 'number' && body.valorRecuperado > 0
      ? Number(body.valorRecuperado)
      : 0;
    const canal = (typeof body.tipoCobranca === 'string' ? body.tipoCobranca : '').trim().toUpperCase();
    const canalInteracao =
      canal === 'EMAIL'
        ? INTERACAO_CANAL.EMAIL
        : canal === 'MENSAGEM' || canal === 'WHATSAPP'
          ? INTERACAO_CANAL.WHATSAPP
          : INTERACAO_CANAL.LIGACAO;

    const statusInteracao = `COBRANCA:${statusCobranca}${valorRecuperado > 0 ? ` | VR:${valorRecuperado.toFixed(2)}` : ''}${observacao ? ` | ${observacao.slice(0, 200)}` : ''}`;

    await prisma.$transaction(async (tx) => {
      const titulo = await tx.japReceiveTitulo.findUnique({
        where: { id: tituloId },
        select: { valor: true, saldo: true },
      });
      if (!titulo) {
        throw new Error('Título não encontrado');
      }
      const valorTitulo = Number(titulo.valor ?? 0);
      const saldoAtual = Number(titulo.saldo ?? titulo.valor ?? 0);
      const saldoCalculado = valorRecuperado > 0 ? Math.max(0, saldoAtual - valorRecuperado) : saldoAtual;
      const statusTitulo =
        statusCobranca === 'Pago' || saldoCalculado === 0
          ? 'PAGO'
          : statusCobranca === 'Negativado'
            ? 'CANCELADO'
            : statusCobranca === 'Juridico'
              ? 'RENEGOCIADO'
              : valorRecuperado > 0 && saldoCalculado > 0 && saldoCalculado < valorTitulo
                ? 'PARCIAL'
                : mapStatusCobrancaToTituloStatus(statusCobranca);
      const finalizou = statusTitulo === 'PAGO' || statusTitulo === 'CANCELADO' || statusTitulo === 'RENEGOCIADO';

      await tx.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: canalInteracao,
          origem: INTERACAO_ORIGEM.MANUAL,
          status: statusInteracao,
        },
      });
      await tx.japReceiveTitulo.update({
        where: { id: tituloId },
        data: {
          status: statusTitulo,
          ...(valorRecuperado > 0 || statusTitulo === 'PAGO' ? { saldo: statusTitulo === 'PAGO' ? 0 : saldoCalculado } : {}),
        },
      });
      await tx.japReceiveTituloAtribuicao.update({
        where: { id: atribuicao.id },
        data: finalizou
          ? { statusFila: 'CONCLUIDA', dataConclusao: new Date() }
          : { statusFila: 'EM_ATENDIMENTO' },
      });
    });

    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao salvar histórico da cobrança' });
  }
});

// GET /api/japreceive/historicos — histórico de cobrança (interações). Admin vê todos; cobrador vê só títulos atribuídos a ele.
router.get('/historicos', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role?: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japfinance');
    const isAdmin = authReq.user?.role === 'admin' || permission?.canAccessJapReceiveAdmin === true;

    const qCobradorId = typeof req.query['cobradorId'] === 'string' ? req.query['cobradorId'] : undefined;
    const isUuid = (v: string) => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(v);
    if (qCobradorId && qCobradorId !== 'todos' && !isUuid(qCobradorId)) {
      res.status(400).json({ success: false, message: 'cobradorId inválido' });
      return;
    }

    const atribuicoes = await prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        ...(isAdmin
          ? (qCobradorId && qCobradorId !== 'todos' ? { cobradorId: qCobradorId } : {})
          : { cobradorId: userId }),
      },
      orderBy: { dataAtribuicao: 'desc' },
      take: 1000,
      include: {
        titulo: {
          include: {
            cliente: { select: { nome: true, doc: true } },
          },
        },
      },
    });

    if (atribuicoes.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }

    const tituloIds = [...new Set(atribuicoes.map((a) => a.tituloId))];
    const cobradorIds = [...new Set(atribuicoes.map((a) => a.cobradorId))];

    const [interacoes, users] = await Promise.all([
      prisma.japReceiveInteracao.findMany({
        where: { tituloId: { in: tituloIds } },
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
      prisma.user.findMany({
        where: { id: { in: cobradorIds } },
        select: { id: true, name: true },
      }),
    ]);
    const userNameById = new Map(users.map((u) => [u.id, u.name]));

    const interacoesPorTitulo = new Map<string, { latest?: (typeof interacoes)[number]; count: number }>();
    for (const i of interacoes) {
      const curr = interacoesPorTitulo.get(i.tituloId) ?? { count: 0 };
      const nextCount = curr.count + 1;
      if (!curr.latest) {
        interacoesPorTitulo.set(i.tituloId, { latest: i, count: nextCount });
      } else {
        interacoesPorTitulo.set(i.tituloId, { latest: curr.latest, count: nextCount });
      }
    }

    const data = atribuicoes.map((a) => {
      const t = a.titulo;
      const iMeta = interacoesPorTitulo.get(a.tituloId);
      const latest = iMeta?.latest;
      const statusFromInteracao = latest?.status?.startsWith('COBRANCA:')
        ? latest.status.split(':')[1]?.split('|')[0]?.trim()
        : undefined;
      const statusCobranca = normalizeStatusCobranca(statusFromInteracao ?? t?.status ?? undefined);
      const vencimento = t?.vencimento ? new Date(t.vencimento).toISOString().slice(0, 10) : '—';
      const nomeEmpresa = (t as { nomeEmpresa?: string | null })?.nomeEmpresa;
      return {
        id: a.id,
        cliente: t?.cliente?.nome ?? '—',
        doc: t?.doc ?? t?.cliente?.doc ?? undefined,
        valor: t ? Number(t.valor) : 0,
        vencimento,
        diasAtraso: t?.diasAtraso ?? 0,
        empresa: (nomeEmpresa && nomeEmpresa.trim() !== '') ? nomeEmpresa : (t?.estabelecimento ?? '—'),
        estabelecimento: t?.estabelecimento ?? '—',
        situacaoTitulo: 'normal' as const,
        statusCobranca,
        cobrador: userNameById.get(a.cobradorId) ?? '—',
        cobradorId: a.cobradorId,
        ultimaAcao: latest ? `${latest.canal} (${latest.origem})` : 'Título atribuído',
        dataUltimaAcao: latest?.createdAt ?? a.dataAtribuicao,
        reguaAtual: '—',
        tentativasContato: iMeta?.count ?? 0,
        canalUltimoContato: latest?.canal ?? '—',
      };
    });
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar históricos' });
  }
});

// POST /api/japreceive/titulos/atribuir — atribui títulos a um cobrador (admin). Persiste em jap_receive_titulo_atribuicoes.
router.post('/titulos/atribuir', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japfinance');
    const canAccessAdmin = authReq.user?.role === 'admin' || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessAdmin) {
      res.status(403).json({ success: false, message: 'Sem permissão para atribuir títulos' });
      return;
    }
    const body = req.body as { cobradorId?: string; tituloIds?: string[] };
    const cobradorId = typeof body.cobradorId === 'string' ? body.cobradorId : undefined;
    const tituloIds = Array.isArray(body.tituloIds) ? body.tituloIds.filter((id): id is string => typeof id === 'string') : [];
    if (!cobradorId || tituloIds.length === 0) {
      res.status(400).json({ success: false, message: 'cobradorId e tituloIds (array) são obrigatórios' });
      return;
    }
    // Não permitir atribuir novamente títulos que já estejam em uma fila ativa (independente do cobrador)
    const existing = await prisma.japReceiveTituloAtribuicao.findMany({
      where: { tituloId: { in: tituloIds }, statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
      select: { tituloId: true },
    });
    const existingIds = new Set(existing.map((e) => e.tituloId));
    const toCreate = tituloIds.filter((id) => !existingIds.has(id));
    if (toCreate.length > 0) {
      await prisma.japReceiveTituloAtribuicao.createMany({
        data: toCreate.map((tituloId) => ({
          tituloId,
          cobradorId,
          origem: 'ADMIN_MANUAL',
          prioridade: 0,
          statusFila: 'PENDENTE',
          // statusCobranca e atribuidoPorId podem não existir ainda no client Prisma;
          // são preenchidos via migration/SQL diretamente no banco quando disponíveis.
        })),
      });
    }
    res.json({ success: true, attributed: toCreate.length, total: tituloIds.length });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atribuir títulos' });
  }
});

// GET /api/japreceive/cobrancas-semanais — títulos atribuídos ao usuário logado (cada cobrador vê só os seus)
router.get('/cobrancas-semanais', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const list = await prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        cobradorId: userId, // usuário logado: quando o admin atribui a um cobrador, esse cobrador vê aqui ao fazer login
        statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] },
      },
      orderBy: { dataAtribuicao: 'desc' },
      take: 500,
      include: {
        titulo: {
          include: {
            cliente: { select: { nome: true, doc: true } },
          },
        },
      },
    });
    const data = list.map((a) => {
      const t = a.titulo;
      const nomeEmpresa = (t as { nomeEmpresa?: string | null })?.nomeEmpresa;
      const empresa = (nomeEmpresa && nomeEmpresa.trim() !== '') ? nomeEmpresa : (t?.estabelecimento ?? '—');
      const venc = t?.vencimento ? new Date(t.vencimento).toISOString().slice(0, 10) : '—';
      const statusCobranca =
        (a as { statusCobranca?: string | null }).statusCobranca ?? t?.status ?? 'EM_ANDAMENTO';
      return {
        id: t?.id ?? a.id,
        cliente: t?.cliente?.nome ?? '—',
        empresa,
        valor: t ? Number(t.valor) : 0,
        vencimento: venc,
        diasAtraso: t?.diasAtraso ?? 0,
        estabelecimento: t?.estabelecimento ?? undefined,
        doc: t?.doc ?? t?.cliente?.doc ?? undefined,
        statusCobranca,
      };
    });
    // Log para depuração: confirma userId e se nome_empresa está vindo do banco (se null, empresa cai em estabelecimento "01")
    if (process.env['NODE_ENV'] !== 'production' && list.length > 0) {
      const { logger } = await import('../utils/logger');
      const first = list[0];
      const t = first?.titulo as { nomeEmpresa?: string | null } | null;
      logger.info('GET /cobrancas-semanais', { userId, count: data.length, firstTituloNomeEmpresa: t?.nomeEmpresa ?? null });
    }
    res.json({ success: true, data });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar cobranças semanais' });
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

// GET /api/japreceive/titulos — listagem para a tela Títulos (paginação, filtros). Requer canAccessJapReceiveTitulos.
router.get('/titulos', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    const isAdmin = authReq.user?.role === 'admin';
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japfinance');
    const canAccessTitulos = isAdmin || (permission?.canAccessJapReceiveTitulos === true) || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessTitulos) {
      res.status(403).json({ success: false, message: 'Sem permissão para acessar Títulos' });
      return;
    }
    const pageRaw = req.query['page'] != null ? Number(req.query['page']) : 1;
    const pageSizeRaw = req.query['pageSize'] != null ? Number(req.query['pageSize']) : 20;
    const page = pageRaw >= 1 && !Number.isNaN(pageRaw) ? pageRaw : 1;
    const pageSize = pageSizeRaw >= 1 && pageSizeRaw <= 500 && !Number.isNaN(pageSizeRaw) ? pageSizeRaw : 20;
    const statusRaw = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
    const diasMinRaw = req.query['diasMin'] != null ? Number(req.query['diasMin']) : undefined;
    const diasMaxRaw = req.query['diasMax'] != null ? Number(req.query['diasMax']) : undefined;
    const filters: TitulosForN8nFilters = { page, pageSize };
    if (statusRaw) filters.status = statusRaw;
    if (diasMinRaw != null && !Number.isNaN(diasMinRaw)) filters.diasMin = diasMinRaw;
    if (diasMaxRaw != null && !Number.isNaN(diasMaxRaw)) filters.diasMax = diasMaxRaw;
    const { items, total } = await listTitulosForN8n(prisma, filters);
    res.json({ success: true, data: items, total });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar títulos' });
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
        OR: [
          { canAccessJapReceive: true },
          { canAccessJapReceiveAdmin: true },
        ],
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
    const focoDia = req.body?.focoDia;
    const agendaDia = Array.isArray(req.body?.agendaDia) ? req.body.agendaDia : undefined;
    const acoesAmanha = req.body?.acoesAmanha !== undefined ? String(req.body.acoesAmanha) : undefined;
    if (metaValor === undefined && notas === undefined && focoDia === undefined && agendaDia === undefined && acoesAmanha === undefined) {
      res.status(400).json({ success: false, message: 'Envie ao menos um campo: metaValor, notas, focoDia, agendaDia ou acoesAmanha' });
      return;
    }
    const data: Parameters<typeof upsertCobradorMeta>[3] = {};
    if (metaValor !== undefined) data.metaValor = metaValor;
    if (notas !== undefined) data.notas = notas;
    if (focoDia !== undefined) data.focoDia = focoDia as { tipoCobranca?: string; metaLigacoes?: number; revisitasPendentes?: number; acordosConfirmar?: number };
    if (agendaDia !== undefined) data.agendaDia = agendaDia as { horario?: string; atividade?: string }[];
    if (acoesAmanha !== undefined) data.acoesAmanha = acoesAmanha;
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

// ========================
// Mural de Avisos (admin cria; todos com acesso JAPReceive veem)
// ========================

// GET /api/japreceive/avisos — lista avisos (qualquer usuário com acesso ao módulo)
router.get('/avisos', async (_req: Request, res: Response) => {
  try {
    const list = await prisma.japReceiveAviso.findMany({
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });
    res.json({
      success: true,
      data: list.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        author: a.authorName,
        date: a.createdAt.toISOString().split('T')[0],
        pinned: a.pinned,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar avisos' });
  }
});

// POST /api/japreceive/avisos — criar aviso (apenas admin do módulo)
router.post('/avisos', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { title, content } = req.body as { title?: string; content?: string };
    if (!title || typeof title !== 'string' || !content || typeof content !== 'string') {
      res.status(400).json({ success: false, message: 'title e content são obrigatórios' });
      return;
    }
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true },
    });
    const authorName = user?.name ?? 'Admin';
    const aviso = await prisma.japReceiveAviso.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        authorId: auth.userId,
        authorName,
        pinned: false,
      },
    });
    res.status(201).json({
      success: true,
      data: {
        id: aviso.id,
        title: aviso.title,
        content: aviso.content,
        author: aviso.authorName,
        date: aviso.createdAt.toISOString().split('T')[0],
        pinned: aviso.pinned,
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao criar aviso' });
  }
});

// PATCH /api/japreceive/avisos/:id — atualizar aviso (ex.: fixar/desfixar). Apenas admin.
router.patch('/avisos/:id', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do aviso obrigatório' });
      return;
    }
    const pinned = req.body?.pinned;
    if (typeof pinned !== 'boolean') {
      res.status(400).json({ success: false, message: 'Envie pinned (boolean)' });
      return;
    }
    const aviso = await prisma.japReceiveAviso.update({
      where: { id },
      data: { pinned },
    });
    res.json({
      success: true,
      data: {
        id: aviso.id,
        title: aviso.title,
        content: aviso.content,
        author: aviso.authorName,
        date: aviso.createdAt.toISOString().split('T')[0],
        pinned: aviso.pinned,
      },
    });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      res.status(404).json({ success: false, message: 'Aviso não encontrado' });
      return;
    }
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar aviso' });
  }
});

// DELETE /api/japreceive/avisos/:id — excluir aviso. Apenas admin.
router.delete('/avisos/:id', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id do aviso obrigatório' });
      return;
    }
    await prisma.japReceiveAviso.delete({ where: { id } });
    res.json({ success: true });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      res.status(404).json({ success: false, message: 'Aviso não encontrado' });
      return;
    }
    res.status(500).json({ success: false, message: e?.message || 'Erro ao excluir aviso' });
  }
});

// ========================
// Notas do cobrador (NotasPanel — criar, listar, atualizar status, enviar ao supervisor)
// ========================

const NOTA_STATUS = ['pendente', 'em_andamento', 'concluido', 'enviado'] as const;

// GET /api/japreceive/notas — cobrador lista as próprias notas
router.get('/notas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const list = await prisma.japReceiveNotaCobrador.findMany({
      where: { cobradorId: userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    const usuario = user?.name ?? 'Cobrador';
    res.json({
      success: true,
      data: list.map((n) => ({
        id: n.id,
        data: n.data,
        horario: n.horario,
        descricao: n.descricao,
        status: n.status,
        usuario,
        dataEnvio: n.dataEnvio ? n.dataEnvio.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar notas' });
  }
});

// POST /api/japreceive/notas — cobrador cria nota
router.post('/notas', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { data: dataStr, horario, descricao, status } = req.body as { data?: string; horario?: string; descricao?: string; status?: string };
    if (!descricao || typeof descricao !== 'string' || !descricao.trim()) {
      res.status(400).json({ success: false, message: 'descricao é obrigatória' });
      return;
    }
    const statusVal = (status && NOTA_STATUS.includes(status as any)) ? status : 'pendente';
    const data = (typeof dataStr === 'string' && dataStr.trim()) ? dataStr.trim() : new Date().toLocaleDateString('pt-BR');
    const horarioVal = (typeof horario === 'string' && horario.trim()) ? horario.trim() : new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const nota = await prisma.japReceiveNotaCobrador.create({
      data: {
        cobradorId: userId,
        descricao: descricao.trim(),
        data,
        horario: horarioVal,
        status: statusVal,
      },
    });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    res.status(201).json({
      success: true,
      data: {
        id: nota.id,
        data: nota.data,
        horario: nota.horario,
        descricao: nota.descricao,
        status: nota.status,
        usuario: user?.name ?? 'Cobrador',
      },
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao criar nota' });
  }
});

// PATCH /api/japreceive/notas/:id — cobrador atualiza status ou envia ao supervisor (status = enviado)
router.patch('/notas/:id', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string } };
    const userId = authReq.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'id da nota obrigatório' });
      return;
    }
    const existing = await prisma.japReceiveNotaCobrador.findFirst({ where: { id, cobradorId: userId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Nota não encontrada' });
      return;
    }
    const status = req.body?.status as string | undefined;
    const update: { status?: string; dataEnvio?: Date } = {};
    if (status && NOTA_STATUS.includes(status as any)) {
      update.status = status;
      if (status === 'enviado') update.dataEnvio = new Date();
    }
    if (Object.keys(update).length === 0) {
      res.status(400).json({ success: false, message: 'Envie status (pendente, em_andamento, concluido ou enviado)' });
      return;
    }
    const nota = await prisma.japReceiveNotaCobrador.update({
      where: { id },
      data: update,
    });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    res.json({
      success: true,
      data: {
        id: nota.id,
        data: nota.data,
        horario: nota.horario,
        descricao: nota.descricao,
        status: nota.status,
        usuario: user?.name ?? 'Cobrador',
        dataEnvio: nota.dataEnvio ? nota.dataEnvio.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      },
    });
  } catch (e: any) {
    if (e?.code === 'P2025') {
      res.status(404).json({ success: false, message: 'Nota não encontrada' });
      return;
    }
    res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar nota' });
  }
});

// GET /api/japreceive/cobradores/:id/notas — admin lista notas enviadas ao supervisor de um cobrador
router.get('/cobradores/:id/notas', async (req: Request, res: Response) => {
  try {
    const auth = await requireJapReceiveAdmin(req, res);
    if (!auth) return;
    const { id: cobradorId } = req.params;
    if (!cobradorId) {
      res.status(400).json({ success: false, message: 'id do cobrador obrigatório' });
      return;
    }
    const list = await prisma.japReceiveNotaCobrador.findMany({
      where: { cobradorId, status: 'enviado' },
      orderBy: { dataEnvio: 'desc' },
      take: 50,
    });
    const user = await prisma.user.findUnique({ where: { id: cobradorId }, select: { name: true } });
    const usuario = user?.name ?? 'Cobrador';
    res.json({
      success: true,
      data: list.map((n) => ({
        id: n.id,
        data: n.data,
        horario: n.horario,
        descricao: n.descricao,
        status: n.status,
        usuario,
        dataEnvio: n.dataEnvio ? n.dataEnvio.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : undefined,
      })),
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar notas do cobrador' });
  }
});

export default router;
