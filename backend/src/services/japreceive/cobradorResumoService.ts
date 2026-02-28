/**
 * Resumo e detalhe de cobradores para o painel admin (colaboradores).
 * Agrega atribuições, títulos pagos, meta e notas por período.
 */

import { PrismaClient } from '@prisma/client';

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
  if (percentage >= 80) return 'Ótimo';
  if (percentage >= 60) return 'Bom';
  if (percentage >= 20) return 'Ruim';
  return 'Ruim';
}

export async function getResumoCobradores(prisma: PrismaClient): Promise<CobradorResumoItem[]> {
  const periodo = getPeriodoAtual();
  const cobradores = await prisma.modulePermission.findMany({
    where: {
      moduleName: 'japfinance',
      canAccessJapReceive: true,
      user: { isActive: true },
    },
    select: {
      userId: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });

  const metaByUser = await prisma.japReceiveCobradorMeta.findMany({
    where: { periodo, userId: { in: cobradores.map((c) => c.userId) } },
    select: { userId: true, metaValor: true, notas: true },
  });
  const metaMap = new Map(metaByUser.map((m) => [m.userId, { meta: Number(m.metaValor), notas: m.notas ?? '' }]));

  const result: CobradorResumoItem[] = [];

  const [periodoStart, periodoEnd] = (() => {
    const [y, m] = periodo.split('-').map(Number);
    return [new Date(y!, m! - 1, 1), new Date(y!, m!, 0, 23, 59, 59)];
  })();

  for (const row of cobradores) {
    const userId = row.user.id;

    const [concluidas, pendentes, titulosPagos] = await Promise.all([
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
        select: { tituloId: true, titulo: { select: { valor: true, status: true } } },
      }),
    ]);

    const collected = titulosPagos
      .filter((a) => a.titulo?.status === 'PAGO')
      .reduce((s, a) => s + Number(a.titulo?.valor ?? 0), 0);

    const { meta, notas } = metaMap.get(userId) ?? { meta: 0, notas: '' };
    const performance = meta > 0 ? Math.round((collected / meta) * 100) : 0;
    const metaCumprida = meta > 0 && collected >= meta;
    const successRate = concluidas > 0
      ? Math.round((titulosPagos.filter((a) => a.titulo?.status === 'PAGO').length / concluidas) * 100)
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
    });
  }

  return result;
}

export async function getDetalheCobrador(
  prisma: PrismaClient,
  userId: string
): Promise<CobradorDetalhe | null> {
  const resumos = await getResumoCobradores(prisma);
  const resumo = resumos.find((r) => r.id === userId);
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

  for (const periodo of periodos) {
    const [y, m] = periodo.split('-').map(Number);
    const start = new Date(y!, m! - 1, 1);
    const end = new Date(y!, m!, 0, 23, 59, 59);

    const atribuicoes = await prisma.japReceiveTituloAtribuicao.findMany({
      where: {
        cobradorId: userId,
        dataConclusao: { gte: start, lte: end },
      },
      select: {
        dataConclusao: true,
        titulo: { select: { valor: true, status: true } },
      },
    });

    const collected = atribuicoes
      .filter((a) => a.titulo?.status === 'PAGO')
      .reduce((s, a) => s + Number(a.titulo?.valor ?? 0), 0);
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
      const attrInWeek = atribuicoes.filter(
        (a) => a.dataConclusao && a.dataConclusao >= wStart && a.dataConclusao <= wEnd
      );
      const valorSemana = attrInWeek
        .filter((a) => a.titulo?.status === 'PAGO')
        .reduce((s, a) => s + Number(a.titulo?.valor ?? 0), 0);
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

export async function upsertCobradorMeta(
  prisma: PrismaClient,
  userId: string,
  periodo: string,
  data: { metaValor?: number; notas?: string }
): Promise<{ success: boolean }> {
  await prisma.japReceiveCobradorMeta.upsert({
    where: {
      userId_periodo: { userId, periodo },
    },
    update: {
      ...(data.metaValor != null && { metaValor: data.metaValor }),
      ...(data.notas != null && { notas: data.notas }),
    },
    create: {
      userId,
      periodo,
      metaValor: data.metaValor ?? 0,
      notas: data.notas ?? null,
    },
  });
  return { success: true };
}
