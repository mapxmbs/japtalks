/**
 * Serviço de teste: listar títulos para consumo no N8N (dados reais da base local).
 * dias_atraso foi removido da tabela; calculamos em tempo real a partir de vencimento.
 * Ref.: backend/src/services/japreceive/teste/README.md
 */

import { PrismaClient } from '@prisma/client';
import { calcularStatusTitulo } from '../tituloStatusUtils';

function diasAtrasoFromVencimento(vencimento: Date): number {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const v = new Date(vencimento);
  v.setHours(0, 0, 0, 0);
  return Math.floor((hoje.getTime() - v.getTime()) / (24 * 60 * 60 * 1000));
}

function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

export interface TitulosForN8nFilters {
  limit?: number;
  /** Paginação: página (1-based). Usado com pageSize. */
  page?: number;
  /** Paginação: itens por página. Usado com page. */
  pageSize?: number;
  status?: string;
  /** Mínimo de dias em atraso (vencimento <= hoje - diasMin). */
  diasMin?: number;
  /** Máximo de dias em atraso (vencimento >= hoje - diasMax). */
  diasMax?: number;
}

export async function listTitulosForN8n(
  prisma: PrismaClient,
  filters: TitulosForN8nFilters = {}
): Promise<{ items: unknown[]; total: number }> {
  const usePagination = filters.page != null && filters.pageSize != null && filters.page >= 1 && filters.pageSize >= 1;
  const limit = usePagination
    ? Math.min(Math.max(1, filters.pageSize!), 500)
    : Math.min(Math.max(1, filters.limit ?? 100), 500);
  const skip = usePagination ? (filters.page! - 1) * limit : 0;
  const where: { vencimento?: { gte?: Date; lte?: Date } } = {};
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  if (filters.diasMin != null || filters.diasMax != null) {
    // Dias atraso = hoje - vencimento (positivo = atrasado). diasMin <= atraso <= diasMax
    // atraso >= diasMin => vencimento <= hoje - diasMin
    // atraso <= diasMax => vencimento >= hoje - diasMax
    where.vencimento = {};
    if (filters.diasMin != null) where.vencimento.lte = addDays(hoje, -filters.diasMin);
    if (filters.diasMax != null) where.vencimento.gte = addDays(hoje, -filters.diasMax);
  }

  const [items, total] = await Promise.all([
    prisma.japReceiveTitulo.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ vencimento: 'asc' }, { createdAt: 'desc' }],
      include: {
        cliente: {
          select: {
            id: true,
            nome: true,
            doc: true,
            externalId: true,
            contatos: {
              take: 1,
              orderBy: { updatedAt: 'desc' },
              select: {
                email: true,
                whatsapp: true,
                telefone: true,
                consentEmail: true,
                consentWhatsapp: true,
              },
            },
          },
        },
      },
    }),
    prisma.japReceiveTitulo.count({ where }),
  ]);

  interface TituloRow {
    id: string;
    externalId: string | null;
    valor: unknown;
    vencimento: Date;
    saldo: unknown;
    dataLiquidacao: Date | null;
    valorNominal: unknown;
    situacaoCobranca: string | null;
    tipoDocumento?: string | null;
    estabelecimento?: string | null;
    numeroDocumento?: string | null;
    nomeEmpresa?: string | null;
    doc?: string | null;
    cliente?: {
      id: string;
      nome: string;
      doc: string | null;
      externalId: string | null;
      contatos?: Array<{
        email: string | null;
        whatsapp: string | null;
        telefone: string | null;
        consentEmail: boolean;
        consentWhatsapp: boolean;
      }>;
    } | null;
  }
  const data = (items as TituloRow[]).map((t) => {
    const contato = t.cliente?.contatos?.[0];
    const diasAtraso = diasAtrasoFromVencimento(t.vencimento);
    const statusCalculado = calcularStatusTitulo({
      dataLiquidacao: t.dataLiquidacao,
      saldo: t.saldo as any,
      valorNominal: t.valorNominal as any,
      valor: t.valor as any,
    });
    return {
      id: t.id,
      externalId: t.externalId,
      valor: Number(t.valor),
      vencimento: t.vencimento,
      status: statusCalculado,
      saldo: Number(t.saldo),
      diasAtraso,
      situacaoCobranca: t.situacaoCobranca ?? undefined,
      tipoDocumento: t.tipoDocumento ?? undefined,
      estabelecimento: t.estabelecimento ?? undefined,
      numeroDocumento: t.numeroDocumento ?? undefined,
      nomeEmpresa: t.nomeEmpresa ?? undefined,
      doc: t.doc ?? undefined,
      cliente: t.cliente
        ? {
            id: t.cliente.id,
            nome: t.cliente.nome,
            doc: t.cliente.doc,
            externalId: t.cliente.externalId,
          }
        : null,
      contato: contato
        ? {
            email: contato.email,
            whatsapp: contato.whatsapp,
            telefone: contato.telefone,
            consentEmail: contato.consentEmail,
            consentWhatsapp: contato.consentWhatsapp,
          }
        : null,
    };
  });

  return { items: data, total };
}
