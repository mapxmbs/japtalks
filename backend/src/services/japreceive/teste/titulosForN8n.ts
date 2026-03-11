/**
 * Serviço de teste: listar títulos para consumo no N8N (dados reais da base local).
 * Ref.: backend/src/services/japreceive/teste/README.md
 */

import { PrismaClient } from '@prisma/client';

export interface TitulosForN8nFilters {
  limit?: number;
  /** Paginação: página (1-based). Usado com pageSize. */
  page?: number;
  /** Paginação: itens por página. Usado com page. */
  pageSize?: number;
  status?: string;
  diasMin?: number;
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
  const where: {
    status?: string;
    diasAtraso?: { gte?: number; lte?: number };
  } = {};

  if (filters.status) where.status = filters.status;
  if (filters.diasMin != null || filters.diasMax != null) {
    where.diasAtraso = {};
    if (filters.diasMin != null) where.diasAtraso.gte = filters.diasMin;
    if (filters.diasMax != null) where.diasAtraso.lte = filters.diasMax;
  }

  // Modelo japReceiveTitulo existe no schema; use "npx prisma generate" se o tipo não for reconhecido.
  const japTitulo = (prisma as unknown as { japReceiveTitulo: { findMany: (args: unknown) => Promise<unknown[]>; count: (args: unknown) => Promise<number> } }).japReceiveTitulo;
  const [items, total] = await Promise.all([
    japTitulo.findMany({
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
    japTitulo.count({ where }),
  ]);

  interface TituloRow {
    id: string;
    externalId: string | null;
    valor: unknown;
    vencimento: Date;
    status: string;
    saldo: unknown;
    diasAtraso: number | null;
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
    return {
      id: t.id,
      externalId: t.externalId,
      valor: Number(t.valor),
      vencimento: t.vencimento,
      status: t.status,
      saldo: Number(t.saldo),
      diasAtraso: t.diasAtraso,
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
