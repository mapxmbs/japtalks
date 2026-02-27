/**
 * Motor da Régua de Cobrança.
 * Calcula dias relativos, gera ExecucaoEtapa, decide canal (regra 20k + consentimento), idempotência.
 * Ref.: docs/REGUA_COBRANCA.md §4.2, §6
 */

import { PrismaClient } from '@prisma/client';
import {
  REGUA_ETAPAS,
  REGUA_VALOR_LIMITE_CANAL,
  EXECUCAO_ETAPA_STATUS,
  CICLO_STATUS,
  getEtapaByCode,
  type ReguaTipo,
} from './reguaConstants';
import type { SisproPullFiltros } from './sisproAdapter';
import { getSisproAdapter } from './sisproAdapter';

const DEFAULT_VERSAO_REGUA = 'v1';

/** Retorna dias entre hoje e a data de vencimento (positivo = atrasado). */
export function calcularDiasRelativos(vencimento: Date): number {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const v = new Date(vencimento);
  v.setHours(0, 0, 0, 0);
  return Math.floor((hoje.getTime() - v.getTime()) / (24 * 60 * 60 * 1000));
}

/** Decide canal automático: valor > 20k → WHATSAPP, senão → EMAIL. Respeita consentimento (fallback ou tarefa manual). */
export function decidirCanalAutomatico(
  valor: number,
  contato?: { email?: string | null; whatsapp?: string | null; consent_email?: boolean; consent_whatsapp?: boolean } | null
): 'EMAIL' | 'WHATSAPP' | 'TAREFA_MANUAL' {
  const usarWhatsApp = valor > REGUA_VALOR_LIMITE_CANAL;
  if (usarWhatsApp) {
    if (contato?.consent_whatsapp && contato?.whatsapp) return 'WHATSAPP';
    if (contato?.consent_email && contato?.email) return 'EMAIL';
    return 'TAREFA_MANUAL';
  }
  if (contato?.consent_email && contato?.email) return 'EMAIL';
  if (contato?.consent_whatsapp && contato?.whatsapp) return 'WHATSAPP';
  return 'TAREFA_MANUAL';
}

/** Gera chave de idempotência para uma execução de etapa. */
export function buildIdempotencyKey(tituloId: string, etapaCode: string, versaoRegua: string): string {
  return `${tituloId}|${etapaCode}|${versaoRegua}`;
}

/** Data prevista para executar a etapa: vencimento + diaOffset (às 09:00 no timezone local). */
export function dataPrevistaParaEtapa(vencimento: Date, diaOffset: number): Date {
  const d = new Date(vencimento);
  d.setDate(d.getDate() + diaOffset);
  d.setHours(9, 0, 0, 0);
  return d;
}

export interface ReguaEngineOptions {
  versaoRegua?: string;
}

export class ReguaEngineService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Recalcula etapas para um título e cria/atualiza ExecucaoEtapa para o dia atual.
   * Chamado pelo job diário (ex.: 05:00).
   */
  async recalcularEtapasParaTitulo(
    tituloId: string,
    options: ReguaEngineOptions = {}
  ): Promise<{ created: number; updated: number }> {
    const versao = options.versaoRegua ?? DEFAULT_VERSAO_REGUA;
    const titulo = await this.prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: {
        cliente: { include: { contatos: true } },
      },
    });
    if (!titulo || titulo.status !== 'ABERTO') return { created: 0, updated: 0 };

    const vencimento = new Date(titulo.vencimento);
    void (titulo.diasAtraso ?? calcularDiasRelativos(vencimento)); // usado quando filtrar etapas por dia
    let created = 0;
    let updated = 0;

    for (const etapa of REGUA_ETAPAS) {
      const dataPrevista = dataPrevistaParaEtapa(vencimento, etapa.diaOffset);
      const idempotencyKey = buildIdempotencyKey(tituloId, etapa.code, versao);

      const contato = titulo.cliente?.contatos?.[0];
      void decidirCanalAutomatico(Number(titulo.valor), {
        email: contato?.email ?? null,
        whatsapp: contato?.whatsapp ?? null,
        consent_email: contato?.consentEmail ?? false,
        consent_whatsapp: contato?.consentWhatsapp ?? false,
      });

      const existing = await this.prisma.japReceiveExecucaoEtapa.findUnique({
        where: {
          tituloId_etapaCode_versaoRegua: { tituloId, etapaCode: etapa.code, versaoRegua: versao },
        },
      });

      if (existing) {
        if (existing.status === EXECUCAO_ETAPA_STATUS.PENDENTE) {
          await this.prisma.japReceiveExecucaoEtapa.update({
            where: { id: existing.id },
            data: { dataPrevista },
          });
          updated++;
        }
        continue;
      }

      await this.prisma.japReceiveExecucaoEtapa.create({
        data: {
          tituloId,
          etapaCode: etapa.code,
          versaoRegua: versao,
          dataPrevista,
          status: EXECUCAO_ETAPA_STATUS.PENDENTE,
          idempotencyKey,
        },
      });
      created++;
    }

    return { created, updated };
  }

  /**
   * Garante ciclo de cobrança ativo para o título e versão.
   */
  async garantirCiclo(tituloId: string, versaoRegua: string): Promise<string> {
    const ciclo = await this.prisma.japReceiveCicloCobranca.upsert({
      where: {
        tituloId_versaoRegua: { tituloId, versaoRegua },
      },
      create: { tituloId, versaoRegua, status: CICLO_STATUS.ATIVO },
      update: {},
    });
    return ciclo.id;
  }

  /**
   * Lista execuções PENDENTE com dataPrevista <= agora (para o job contínuo).
   */
  async listarExecucoesPendentesParaHoje(limite: number = 500): Promise<
    Array<{
      id: string;
      tituloId: string;
      etapaCode: string;
      versaoRegua: string;
      tipo: ReguaTipo;
      dataPrevista: Date;
    }>
  > {
    const agora = new Date();
    const rows = await this.prisma.japReceiveExecucaoEtapa.findMany({
      where: {
        status: EXECUCAO_ETAPA_STATUS.PENDENTE,
        dataPrevista: { lte: agora },
      },
      take: limite,
      orderBy: { dataPrevista: 'asc' },
      select: {
        id: true,
        tituloId: true,
        etapaCode: true,
        versaoRegua: true,
        dataPrevista: true,
      },
    });

    return rows.map((r) => {
      const etapa = getEtapaByCode(r.etapaCode);
      return {
        id: r.id,
        tituloId: r.tituloId,
        etapaCode: r.etapaCode,
        versaoRegua: r.versaoRegua,
        tipo: etapa?.tipo ?? 'MANUAL',
        dataPrevista: r.dataPrevista,
      };
    });
  }

  /**
   * Marca execução como DISPARADO (após enviar para Marketing Cloud) ou ENTREGUE/FALHOU (webhook).
   */
  async atualizarStatusExecucao(
    execucaoId: string,
    status: 'DISPARADO' | 'ENTREGUE' | 'FALHOU' | 'CANCELADO',
    providerMessageId?: string
  ): Promise<void> {
    await this.prisma.japReceiveExecucaoEtapa.update({
      where: { id: execucaoId },
      data: { status, ...(typeof providerMessageId === 'string' ? { providerMessageId } : {}) },
    });
  }

  /**
   * Cria tarefa para cobrador (etapa MANUAL).
   */
  async criarTarefaCobrador(
    tituloId: string,
    etapaCode: string,
    responsavelId: string
  ): Promise<string> {
    const tarefa = await this.prisma.japReceiveTarefaCobrador.create({
      data: {
        tituloId,
        etapaCode,
        responsavelId,
        status: 'PENDENTE',
      },
    });
    return tarefa.id;
  }

  /**
   * Sincroniza títulos do SISPRO para a base local e recalcula etapas.
   * Chamado pelo job diário após pull do adapter.
   */
  async syncFromSispro(filtros: SisproPullFiltros, options: ReguaEngineOptions = {}): Promise<{ titulos: number; created: number; updated: number }> {
    const adapter = getSisproAdapter();
    const titulosSispro = await adapter.pullTitulos(filtros);
    const versao = options.versaoRegua ?? DEFAULT_VERSAO_REGUA;
    let created = 0;
    let updated = 0;

    for (const t of titulosSispro) {
      if (t.status !== 'ABERTO') continue;

      let cliente = await this.prisma.japReceiveCliente.findFirst({
        where: { externalId: t.cliente_id },
      });
      if (!cliente) {
        cliente = await this.prisma.japReceiveCliente.create({
          data: {
            nome: t.cliente_nome,
            doc: t.cliente_doc ?? null,
            externalId: t.cliente_id,
          },
        });
      } else {
        await this.prisma.japReceiveCliente.update({
          where: { id: cliente.id },
          data: { nome: t.cliente_nome, doc: t.cliente_doc ?? null },
        });
      }

      if (t.contato) {
        const contatos = await this.prisma.japReceiveContatoCliente.findMany({ where: { clienteId: cliente.id } });
        if (contatos.length === 0) {
          await this.prisma.japReceiveContatoCliente.create({
            data: {
              clienteId: cliente.id,
              email: t.contato.email ?? null,
              whatsapp: t.contato.whatsapp ?? null,
              telefone: t.contato.telefone ?? null,
              consentEmail: t.contato.consent_email ?? false,
              consentWhatsapp: t.contato.consent_whatsapp ?? false,
            },
          });
        }
      }

      let titulo = await this.prisma.japReceiveTitulo.findFirst({
        where: { externalId: t.titulo_id },
      });
      if (!titulo) {
        titulo = await this.prisma.japReceiveTitulo.create({
          data: {
            clienteId: cliente.id,
            valor: t.valor,
            vencimento: new Date(t.vencimento),
            status: t.status,
            saldo: t.saldo,
            diasAtraso: t.dias_atraso ?? null,
            externalId: t.titulo_id,
          },
        });
      } else {
        titulo = await this.prisma.japReceiveTitulo.update({
          where: { id: titulo.id },
          data: {
            valor: t.valor,
            vencimento: new Date(t.vencimento),
            status: t.status,
            saldo: t.saldo,
            diasAtraso: t.dias_atraso ?? null,
          },
        });
      }

      await this.garantirCiclo(titulo.id, versao);
      const result = await this.recalcularEtapasParaTitulo(titulo.id, options);
      created += result.created;
      updated += result.updated;
    }

    return { titulos: titulosSispro.length, created, updated };
  }
}
