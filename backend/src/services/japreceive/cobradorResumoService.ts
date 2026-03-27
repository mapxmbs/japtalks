/**
 * Resumo e detalhe de cobradores para o painel admin (colaboradores).
 * Agrega atribuições, títulos pagos, meta e notas por período.
 */

import { PrismaClient } from '@prisma/client';
import { calcularStatusTitulo } from './tituloStatusUtils';

const PERIODOS_MESES_NOME: Record<string, string> = {
  '01': 'Janeiro', '02': 'Fevereiro', '03': 'Março', '04': 'Abril',
  '05': 'Maio', '06': 'Junho', '07': 'Julho', '08': 'Agosto',
  '09': 'Setembro', '10': 'Outubro', '11': 'Novembro', '12': 'Dezembro',
};

function periodoParaNome(periodo: string): string {
  const [, mes] = periodo.split('-');
  return `${PERIODOS_MESES_NOME[mes!] ?? mes}`;
}

function getPeriodoAtual(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export interface FocoDiaData {
  tipoCobranca?: string;
  metaLigacoes?: number;
  revisitasPendentes?: number;
  acordosConfirmar?: number;
}
export interface AgendaDiaItem {
  horario?: string;
  atividade?: string;
}

export interface CobradorResumoItem {
  id: string;
  name: string;
  email: string;
  avatar: string;
  meta: number;
  collected: number;
  performance: number;
  performanceLevel: 'Ruim' | 'Bom' | 'Ótimo' | 'Excelente';
  totalCalls: number;
  successRate: number;
  pendingTitles: number;
  notes: string;
  metaCumprida: boolean;
  focoDia?: FocoDiaData;
  agendaDia?: AgendaDiaItem[];
  acoesAmanha?: string;
  lastUpdate?: string;
}

export interface MonthlyPerformanceItem {
  month: string;
  monthKey: string;
  collected: number;
  meta: number;
  percentage: number;
}

export interface SemanaMetaItem {
  semanaLabel: string;
  periodo: string;
  clientesCobrados: number;
  clientesPendentes: number;
  ligacoesReativas: number;
  metaValor: number;
  valorArrecadado: number;
  metaCumprida: boolean;
  notas: string;
}

export interface CobradorDetalhe extends CobradorResumoItem {
  monthlyPerformance: MonthlyPerformanceItem[];
  semanalPorMes: Record<string, SemanaMetaItem[]>;
}

function performanceLevel(percentage: number): 'Ruim' | 'Bom' | 'Ótimo' | 'Excelente' {
  if (percentage >= 100) return 'Excelente';
  if (percentage >= 80) return 'Ótimo';
  if (percentage >= 60) return 'Bom';
  return 'Ruim';
}

function recoveredFromTitulo(titulo?: { valor?: unknown; saldo?: unknown; dataLiquidacao?: Date | null; valorNominal?: unknown } | null): number {
  if (!titulo) return 0;
  const valor = Number(titulo.valor ?? 0);
  const status = calcularStatusTitulo({
    dataLiquidacao: titulo.dataLiquidacao ?? null,
    saldo: titulo.saldo as any,
    valorNominal: titulo.valorNominal as any,
    valor: titulo.valor as any,
  });
  if (status === 'PAGO') return valor;
  return 0;
}

export async function getResumoCobradores(prisma: PrismaClient): Promise<CobradorResumoItem[]> {
  const periodo = getPeriodoAtual();
  const cobradores = await prisma.modulePermission.findMany({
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
      user: { select: { id: true, name: true, email: true } },
    },
  });

  const metaByUser = await prisma.japReceiveCobradorMeta.findMany({
    where: { periodo, userId: { in: cobradores.map((c) => c.userId) } },
    select: { userId: true, metaValor: true, notas: true, focoDia: true, agendaDia: true, acoesAmanha: true, updatedAt: true },
  });
  const metaMap = new Map(metaByUser.map((m) => [
    m.userId,
    {
      meta: Number(m.metaValor),
      notas: m.notas ?? '',
      focoDia: m.focoDia as FocoDiaData | undefined,
      agendaDia: Array.isArray(m.agendaDia) ? (m.agendaDia as AgendaDiaItem[]) : undefined,
      acoesAmanha: m.acoesAmanha ?? undefined,
      updatedAt: m.updatedAt,
    },
  ]));

  const result: CobradorResumoItem[] = [];

  const [periodoStart, periodoEnd] = (() => {
    const [y, m] = periodo.split('-').map(Number);
    return [new Date(y!, m! - 1, 1), new Date(y!, m!, 0, 23, 59, 59)];
  })();

  const cobradorIds = cobradores.map((c) => c.user.id);

  // Batch queries: 3 queries totais independente do número de cobradores (antes: N×3)
  const [concluidasGroup, pendentesGroup, titulosPeriodoAll] = await Promise.all([
    prisma.japReceiveTituloAtribuicao.groupBy({
      by: ['cobradorId'],
      where: {
        cobradorId: { in: cobradorIds },
        statusFila: 'CONCLUIDA',
        dataConclusao: { gte: periodoStart, lte: periodoEnd },
      },
      _count: { id: true },
    }),
    prisma.japReceiveTituloAtribuicao.groupBy({
      by: ['cobradorId'],
      where: {
        cobradorId: { in: cobradorIds },
        statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] },
      },
      _count: { id: true },
    }),
    prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        cobradorId: { in: cobradorIds },
        statusFila: 'CONCLUIDA',
        dataConclusao: { gte: periodoStart, lte: periodoEnd },
      },
      select: { cobradorId: true, tituloId: true, titulo: { select: { valor: true, saldo: true, dataLiquidacao: true, valorNominal: true } } },
    }),
  ]);

  const concluidasMap = new Map(concluidasGroup.map((g) => [g.cobradorId, g._count.id]));
  const pendentesMap = new Map(pendentesGroup.map((g) => [g.cobradorId, g._count.id]));
  const titulosByUser = new Map<string, typeof titulosPeriodoAll>();
  for (const a of titulosPeriodoAll) {
    const list = titulosByUser.get(a.cobradorId) ?? [];
    list.push(a);
    titulosByUser.set(a.cobradorId, list);
  }

  for (const row of cobradores) {
    const userId = row.user.id;
    const concluidas = concluidasMap.get(userId) ?? 0;
    const pendentes = pendentesMap.get(userId) ?? 0;
    const titulosPeriodo = titulosByUser.get(userId) ?? [];

    const collected = titulosPeriodo.reduce((s, a) => s + recoveredFromTitulo(a.titulo), 0);

    const metaEntry = metaMap.get(userId) ?? {
      meta: 0,
      notas: '',
      focoDia: undefined,
      agendaDia: undefined,
      acoesAmanha: undefined,
      updatedAt: undefined as Date | undefined,
    };
    const { meta, notas, focoDia, agendaDia, acoesAmanha, updatedAt: metaUpdatedAt } = metaEntry;
    const performance = meta > 0 ? Math.round((collected / meta) * 100) : 0;
    const metaCumprida = meta > 0 && collected >= meta;
    const successRate = concluidas > 0
      ? Math.round((titulosPeriodo.filter((a) => Number(a.titulo?.saldo ?? 0) === 0).length / concluidas) * 100)
      : 0;

    result.push({
      id: userId,
      name: row.user.name ?? 'Sem nome',
      email: row.user.email ?? '',
      avatar: (row.user.name ?? '?').charAt(0).toUpperCase(),
      meta,
      collected: Math.round(collected * 100) / 100,
      performance,
      performanceLevel: performanceLevel(performance),
      totalCalls: concluidas,
      successRate,
      pendingTitles: pendentes,
      notes: notas,
      metaCumprida,
      ...(focoDia && { focoDia }),
      ...(agendaDia && { agendaDia }),
      ...(acoesAmanha != null && { acoesAmanha }),
      ...(metaUpdatedAt && { lastUpdate: metaUpdatedAt.toISOString() }),
    });
  }

  return result;
}

export async function getDetalheCobrador(
  prisma: PrismaClient,
  userId: string
): Promise<CobradorDetalhe | null> {
  const periodoAtual = getPeriodoAtual();
  const resumo = await getResumoCobradorPorUsuario(prisma, userId, periodoAtual);
  if (!resumo) return null;

  const now = new Date();
  const periodos: string[] = [];
  for (let i = 0; i < 4; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    periodos.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  const metas = await prisma.japReceiveCobradorMeta.findMany({
    where: { userId, periodo: { in: periodos } },
    select: { periodo: true, metaValor: true, notas: true },
  });
  const metaPorPeriodo = new Map(metas.map((m) => [m.periodo, { meta: Number(m.metaValor), notas: m.notas ?? '' }]));

  const monthlyPerformance: MonthlyPerformanceItem[] = [];
  const semanalPorMes: Record<string, SemanaMetaItem[]> = {};

  const oldestPeriodo = periodos[periodos.length - 1]!;
  const [oldY, oldM] = oldestPeriodo.split('-').map(Number);
  const [newY, newM] = periodos[0]!.split('-').map(Number);
  const rangeStart = new Date(oldY!, oldM! - 1, 1);
  const rangeEnd = new Date(newY!, newM!, 0, 23, 59, 59);
  const atribuicoesPeriodo = await prisma.japReceiveTituloAtribuicao.findMany({
    where: {
      cobradorId: userId,
      statusFila: 'CONCLUIDA',
      dataConclusao: { gte: rangeStart, lte: rangeEnd },
    },
    select: {
      dataConclusao: true,
      titulo: { select: { valor: true, saldo: true, dataLiquidacao: true, valorNominal: true } },
    },
  });

  for (const periodo of periodos) {
    const [y, m] = periodo.split('-').map(Number);
    const start = new Date(y!, m! - 1, 1);
    const end = new Date(y!, m!, 0, 23, 59, 59);

    const atribuicoes = atribuicoesPeriodo.filter((a) => a.dataConclusao && a.dataConclusao >= start && a.dataConclusao <= end);

    const collected = atribuicoes.reduce((s, a) => s + recoveredFromTitulo(a.titulo), 0);
    const { meta } = metaPorPeriodo.get(periodo) ?? { meta: 0 };
    const percentage = meta > 0 ? Math.round((collected / meta) * 100) : 0;

    monthlyPerformance.push({
      month: periodoParaNome(periodo),
      monthKey: periodo,
      collected: Math.round(collected * 100) / 100,
      meta,
      percentage,
    });

    const semanas: SemanaMetaItem[] = [];
    const weekStarts = getWeekStartsInMonth(y!, m! - 1);
    for (let w = 0; w < weekStarts.length; w++) {
      const wStart = weekStarts[w]!;
      const wEnd = w < weekStarts.length - 1 ? new Date(weekStarts[w + 1]!.getTime() - 1) : end;
      const attrInWeek = atribuicoes.filter((a) => {
        const refDate = a.dataConclusao!;
        return refDate >= wStart && refDate <= wEnd;
      });
      const valorSemana = attrInWeek.reduce((s, a) => s + recoveredFromTitulo(a.titulo), 0);
      const metaSemana = meta > 0 ? Math.round((meta / 4) * 100) / 100 : 0;
      const [diaIni, diaFim] = [wStart.getDate(), wEnd.getDate()];
      const mesNome = PERIODOS_MESES_NOME[String(m).padStart(2, '0')]?.slice(0, 3) ?? '';
      semanas.push({
        semanaLabel: `Semana ${w + 1}`,
        periodo: `${diaIni} a ${diaFim} ${mesNome}`,
        clientesCobrados: attrInWeek.length,
        clientesPendentes: 0,
        ligacoesReativas: 0,
        metaValor: metaSemana,
        valorArrecadado: Math.round(valorSemana * 100) / 100,
        metaCumprida: metaSemana > 0 && valorSemana >= metaSemana,
        notas: metaPorPeriodo.get(periodo)?.notas ?? '',
      });
    }
    semanalPorMes[periodoParaNome(periodo)] = semanas;
  }

  return {
    ...resumo,
    monthlyPerformance,
    semanalPorMes,
  };
}

async function getResumoCobradorPorUsuario(
  prisma: PrismaClient,
  userId: string,
  periodo = getPeriodoAtual()
): Promise<CobradorResumoItem | null> {
  const cobrador = await prisma.modulePermission.findFirst({
    where: {
      moduleName: 'japfinance',
      userId,
      OR: [
        { canAccessJapReceive: true },
        { canAccessJapReceiveAdmin: true },
      ],
      user: { isActive: true },
    },
    select: {
      userId: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });
  if (!cobrador) return null;

  const [periodoStart, periodoEnd] = (() => {
    const [y, m] = periodo.split('-').map(Number);
    return [new Date(y!, m! - 1, 1), new Date(y!, m!, 0, 23, 59, 59)];
  })();

  const [metaEntry, concluidas, pendentes, titulosPeriodo] = await Promise.all([
    prisma.japReceiveCobradorMeta.findFirst({
      where: { userId, periodo },
      select: { metaValor: true, notas: true, focoDia: true, agendaDia: true, acoesAmanha: true, updatedAt: true },
    }),
    prisma.japReceiveTituloAtribuicao.count({
      where: {
        cobradorId: userId,
        statusFila: 'CONCLUIDA',
        dataConclusao: { gte: periodoStart, lte: periodoEnd },
      },
    }),
    prisma.japReceiveTituloAtribuicao.count({
      where: {
        cobradorId: userId,
        statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] },
      },
    }),
    prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        cobradorId: userId,
        statusFila: 'CONCLUIDA',
        dataConclusao: { gte: periodoStart, lte: periodoEnd },
      },
      select: { dataConclusao: true, titulo: { select: { valor: true, saldo: true, dataLiquidacao: true, valorNominal: true } } },
    }),
  ]);

  const collected = titulosPeriodo.reduce((s, a) => s + recoveredFromTitulo(a.titulo), 0);
  const meta = Number(metaEntry?.metaValor ?? 0);
  const notas = metaEntry?.notas ?? '';
  const focoDia = metaEntry?.focoDia as FocoDiaData | undefined;
  const agendaDia = Array.isArray(metaEntry?.agendaDia) ? (metaEntry?.agendaDia as AgendaDiaItem[]) : undefined;
  const acoesAmanha = metaEntry?.acoesAmanha ?? undefined;
  const performance = meta > 0 ? Math.round((collected / meta) * 100) : 0;
  const metaCumprida = meta > 0 && collected >= meta;
  const successRate = concluidas > 0
    ? Math.round((titulosPeriodo.filter((a) => Number(a.titulo?.saldo ?? 0) === 0).length / concluidas) * 100)
    : 0;

  return {
    id: cobrador.user.id,
    name: cobrador.user.name ?? 'Sem nome',
    email: cobrador.user.email ?? '',
    avatar: (cobrador.user.name ?? '?').charAt(0).toUpperCase(),
    meta,
    collected: Math.round(collected * 100) / 100,
    performance,
    performanceLevel: performanceLevel(performance),
    totalCalls: concluidas,
    successRate,
    pendingTitles: pendentes,
    notes: notas,
    metaCumprida,
    ...(focoDia && { focoDia }),
    ...(agendaDia && { agendaDia }),
    ...(acoesAmanha != null && { acoesAmanha }),
    ...(metaEntry?.updatedAt && { lastUpdate: metaEntry.updatedAt.toISOString() }),
  };
}

function getWeekStartsInMonth(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const starts: Date[] = [];
  let d = new Date(first);
  while (d <= last) {
    starts.push(new Date(d));
    d.setDate(d.getDate() + 7);
  }
  return starts;
}

/** Verifica se o usuário pode receber meta/regras de cobrança (mesmo critério do resumo). */
export async function isJapReceiveCobradorTarget(prisma: PrismaClient, userId: string): Promise<boolean> {
  const row = await prisma.modulePermission.findFirst({
    where: {
      moduleName: 'japfinance',
      userId,
      OR: [{ canAccessJapReceive: true }, { canAccessJapReceiveAdmin: true }],
      user: { isActive: true },
    },
    select: { userId: true },
  });
  return !!row;
}

export async function upsertCobradorMeta(
  prisma: PrismaClient,
  userId: string,
  periodo: string,
  data: {
    metaValor?: number;
    notas?: string;
    focoDia?: FocoDiaData;
    agendaDia?: AgendaDiaItem[];
    acoesAmanha?: string;
  }
): Promise<{ success: boolean }> {
  await prisma.japReceiveCobradorMeta.upsert({
    where: {
      userId_periodo: { userId, periodo },
    },
    update: {
      ...(data.metaValor != null && { metaValor: data.metaValor }),
      ...(data.notas != null && { notas: data.notas }),
      ...(data.focoDia !== undefined && { focoDia: data.focoDia as object }),
      ...(data.agendaDia !== undefined && { agendaDia: data.agendaDia as object }),
      ...(data.acoesAmanha !== undefined && { acoesAmanha: data.acoesAmanha }),
    },
    create: {
      userId,
      periodo,
      metaValor: data.metaValor ?? 0,
      notas: data.notas ?? null,
      focoDia: data.focoDia as object ?? undefined,
      agendaDia: data.agendaDia as object ?? undefined,
      acoesAmanha: data.acoesAmanha ?? null,
    },
  });
  return { success: true };
}
