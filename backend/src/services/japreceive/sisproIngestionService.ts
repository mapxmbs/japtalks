import { prisma } from '../../lib/prisma';
import { getSerasaService } from './serasaService';

type JapReceiveTituloStatusFinanceiro = 'ABERTO' | 'PAGO' | 'CANCELADO' | 'RENEGOCIADO' | 'PARCIAL';

interface JapReceiveClienteContatoDTO {
  email?: string;
  telefone?: string;
  whatsapp?: string;
  consentWhatsapp?: boolean;
  consentEmail?: boolean;
  preferenciaCanal?: 'email' | 'whatsapp';
}

interface JapReceiveClienteDTO {
  externalId?: string;
  nome: string;
  cpfCnpj?: string;
  contatos?: JapReceiveClienteContatoDTO[];
}

interface SisproTituloDTO {
  externalId: string;
  numeroTitulo: string;
  numeroDocumento?: string;
  parcela?: string;
  filial?: string;
  estabelecimento?: string;
  nomeEmpresa?: string;
  tipoDocumento?: string;
  cliente: JapReceiveClienteDTO;
  valor: number;
  saldo?: number;
  dataVencimento: string;
  statusFinanceiro: JapReceiveTituloStatusFinanceiro;
  diasAtraso?: number;
}

interface SisproBaixaDTO {
  externalId: string;
  dataBaixa: string;
  statusFinanceiro: JapReceiveTituloStatusFinanceiro;
  valorPago?: number;
}

/**
 * Serviço de ingestão de dados do SISPRO para a base local do JAPReceive.
 * Pode ser usado tanto por endpoints REST (n8n) quanto por jobs/adapters diretos.
 */
export class SisproIngestionService {
  /**
   * Importa ou atualiza clientes, contatos e títulos a partir de uma lista
   * de títulos vindos do SISPRO.
   */
  static async importTitulos(titulos: SisproTituloDTO[]): Promise<{ processed: number }> {
    let processed = 0;

    for (const t of titulos) {
      const clienteDto = t.cliente;

      // 1) Upsert de cliente
      let cliente =
        (clienteDto.externalId
          ? await prisma.japReceiveCliente.findFirst({ where: { externalId: clienteDto.externalId } })
          : null) ??
        (clienteDto.cpfCnpj
          ? await prisma.japReceiveCliente.findFirst({ where: { doc: clienteDto.cpfCnpj } })
          : null);

      if (!cliente) {
        cliente = await prisma.japReceiveCliente.create({
          data: {
            nome: clienteDto.nome,
            doc: clienteDto.cpfCnpj ?? null,
            externalId: clienteDto.externalId ?? null,
          },
        });
      } else {
        await prisma.japReceiveCliente.update({
          where: { id: cliente.id },
          data: {
            nome: clienteDto.nome,
            doc: clienteDto.cpfCnpj ?? null,
            externalId: clienteDto.externalId ?? cliente.externalId,
          },
        });
      }

      // 2) Substitui contatos do cliente pelo snapshot atual do ERP
      if (clienteDto.contatos && clienteDto.contatos.length > 0) {
        await prisma.japReceiveContatoCliente.deleteMany({ where: { clienteId: cliente.id } });

        for (const c of clienteDto.contatos) {
          await prisma.japReceiveContatoCliente.create({
            data: {
              clienteId: cliente.id,
              email: c.email ?? null,
              whatsapp: c.whatsapp ?? null,
              telefone: c.telefone ?? null,
              consentWhatsapp: c.consentWhatsapp ?? false,
              consentEmail: c.consentEmail ?? false,
              preferenciaCanal: c.preferenciaCanal ?? null,
            },
          });
        }
      }

      // 3) Upsert de título
      const saldo = t.saldo ?? t.valor;
      const vencimento = new Date(t.dataVencimento);
      const payload = t as SisproTituloDTO & { numeroDocumento?: string; tipoDocumento?: string };
      const numeroDocumento = payload.numeroDocumento ?? t.numeroTitulo;
      const tipoDocumento = payload.tipoDocumento ?? null;
      const estabelecimento = t.estabelecimento ?? null;
      const nomeEmpresa = (t as SisproTituloDTO & { nomeEmpresa?: string }).nomeEmpresa?.trim() || null;

      const titulo = await prisma.japReceiveTitulo.upsert({
        where: {
          externalId: t.externalId,
        },
        create: {
          clienteId: cliente.id,
          valor: t.valor,
          vencimento,
          saldo,
          externalId: t.externalId,
          tipoDocumento,
          estabelecimento,
          nomeEmpresa,
          numeroDocumento: numeroDocumento ?? null,
        },
        update: {
          clienteId: cliente.id,
          valor: t.valor,
          vencimento,
          saldo,
          tipoDocumento,
          estabelecimento,
          nomeEmpresa,
          numeroDocumento: numeroDocumento ?? null,
        },
      });

      // 4) Garante estado da régua em andamento para o título
      await prisma.japReceiveTituloReguaEstado.upsert({
        where: { tituloId: titulo.id },
        create: {
          tituloId: titulo.id,
          statusRegua: 'EM_ANDAMENTO',
        },
        update: {},
      });

      // 5) Registra interação simples de importação (para auditoria mínima)
      await prisma.japReceiveInteracao.create({
        data: {
          tituloId: titulo.id,
          canal: 'SISTEMA',
          origem: 'SISTEMA_EXTERNO',
          providerId: 'SISPRO',
          status: 'IMPORTADO',
        },
      });

      processed++;
    }

    return { processed };
  }

  /**
   * Registra baixas/pagamentos vindos do SISPRO.
   * Atualiza o status financeiro e encerra o ciclo de cobrança.
   */
  static async importBaixas(baixas: SisproBaixaDTO[]): Promise<{ processed: number }> {
    let processed = 0;

    for (const b of baixas) {
      const titulo = await prisma.japReceiveTitulo.findFirst({
        where: { externalId: b.externalId },
        include: { reguaEstado: true },
      });
      if (!titulo) continue;

      const isPago = b.statusFinanceiro === 'PAGO';
      const saldo = isPago ? 0 : titulo.saldo;

      await prisma.japReceiveTitulo.update({
        where: { id: titulo.id },
        data: {
          saldo,
          ...(isPago ? { dataLiquidacao: new Date(b.dataBaixa) } : {}),
        },
      });

      await prisma.japReceiveTituloReguaEstado.upsert({
        where: { tituloId: titulo.id },
        create: {
          tituloId: titulo.id,
          statusRegua: 'CANCELADA_POR_BAIXA',
        },
        update: {
          statusRegua: 'CANCELADA_POR_BAIXA',
          dataUltimaExecucao: new Date(b.dataBaixa),
        },
      });

      await prisma.japReceiveInteracao.create({
        data: {
          tituloId: titulo.id,
          canal: 'SISTEMA',
          origem: 'SISTEMA_EXTERNO',
          providerId: 'SISPRO',
          status: 'BAIXA_ERP',
        },
      });

      const statusReguaAtual = (titulo.reguaEstado?.statusRegua ?? '').toUpperCase();
      if (isPago && (statusReguaAtual.includes('SERASA') || statusReguaAtual.includes('NEGATIV') || statusReguaAtual.includes('HIBERN'))) {
        try {
          await getSerasaService().excluirSpc(titulo.id);
        } catch {
          // Não interrompe a baixa do ERP por falha externa no Serasa.
        }
      }

      processed++;
    }

    return { processed };
  }
}

