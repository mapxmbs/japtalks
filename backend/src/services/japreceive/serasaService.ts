import NodeCache from 'node-cache';
import { prisma } from '../../lib/prisma';
import { getSerasaSoapClient, type ISerasaSoapClient } from './serasaSoapClient';
import type {
  SerasaFiltroBuscaPF,
  SerasaFiltroBuscaPJ,
  SerasaFiltroConsulta,
  SerasaInsumoSpcWS,
  SerasaMotivoExclusao,
  SerasaNaturezaInclusao,
  SerasaResultadoBuscaPF,
  SerasaResultadoBuscaPJ,
  SerasaResultadoConsulta,
  SerasaTipoDevedor,
  SerasaTitulosFiltro,
} from './serasaTypes';

type SerasaPainelStatus = 'Em Hibernação' | 'Negativado' | 'Em Negociação' | 'Aguardando Retirada' | 'Retirado';

const cache = new NodeCache({ stdTTL: 60 * 30, useClones: false });

function onlyDigits(value?: string | null): string {
  return (value ?? '').replace(/\D/g, '');
}

function inferTipoPessoa(doc: string): 'F' | 'J' {
  return onlyDigits(doc).length > 11 ? 'J' : 'F';
}

function toDateIso(date: Date): string {
  return new Date(date).toISOString();
}

function firstDefined(...values: Array<string | null | undefined>): string | undefined {
  for (const value of values) {
    if (value && value.trim()) return value.trim();
  }
  return undefined;
}

function parseCidadeEstado(localidade?: string | null): { cidade?: string; uf?: string } {
  const value = (localidade ?? '').trim();
  if (!value) return {};
  const slash = value.match(/^(.+?)\s*\/\s*([A-Za-z]{2})$/);
  if (slash) {
    const cidade = slash[1]?.trim();
    const uf = slash[2]?.trim().toUpperCase();
    return {
      ...(cidade ? { cidade } : {}),
      ...(uf ? { uf } : {}),
    };
  }
  const dash = value.match(/^(.+?)\s*-\s*([A-Za-z]{2})$/);
  if (dash) {
    const cidade = dash[1]?.trim();
    const uf = dash[2]?.trim().toUpperCase();
    return {
      ...(cidade ? { cidade } : {}),
      ...(uf ? { uf } : {}),
    };
  }
  return { cidade: value };
}

function requiredField(value: string | undefined, fieldName: string, tituloId?: string): string {
  if (value && value.trim()) return value.trim();
  throw new Error(`Campo obrigatório ausente para inclusão SPC: ${fieldName}${tituloId ? ` (título ${tituloId})` : ''}`);
}

function mapPainelStatus(args: { statusRegua?: string | null; saldo: number; statusCobranca?: string | null }): SerasaPainelStatus {
  if (args.saldo <= 0) return 'Retirado';
  const status = (args.statusRegua ?? '').toUpperCase();
  const cobranca = (args.statusCobranca ?? '').toUpperCase();
  if (status.includes('HIBERNACAO') || status.includes('HIBERNAÇÃO')) return 'Em Hibernação';
  if (status.includes('NEGATIV') || cobranca === 'NEGATIVADO') return 'Negativado';
  if (cobranca === 'AGUARDANDO') return 'Aguardando Retirada';
  if (cobranca === 'EM_ANDAMENTO') return 'Em Negociação';
  return 'Negativado';
}

function buildInsumoExclusaoByTitulo(titulo: {
  id: string;
  valor: unknown;
  saldo: unknown;
  vencimento: Date;
  externalId?: string | null;
  numeroDocumento?: string | null;
  doc?: string | null;
  cliente?: { nome?: string | null; doc?: string | null } | null;
}): SerasaInsumoSpcWS {
  const documento = titulo.doc ?? titulo.cliente?.doc ?? '';
  const tipoPessoa = inferTipoPessoa(documento);
  const numeroContrato = titulo.externalId ?? titulo.numeroDocumento ?? `TIT-${Date.now()}`;
  const saldo = Number(titulo.saldo ?? 0);

  const base: SerasaInsumoSpcWS = {
    tipoPessoa,
    dataVencimento: toDateIso(titulo.vencimento),
    numeroContrato,
    valorDebito: saldo > 0 ? saldo : Number(titulo.valor ?? 0),
    notificarViaEmail: 'NAO',
  };

  if (tipoPessoa === 'F') {
    base.dadosPessoaFisica = {
      cpf: { numero: onlyDigits(documento) },
      nome: titulo.cliente?.nome ?? undefined,
    };
  } else {
    base.dadosPessoaJuridica = {
      cnpj: { numero: onlyDigits(documento) },
      razaoSocial: titulo.cliente?.nome ?? undefined,
      nomeComercial: titulo.cliente?.nome ?? undefined,
    };
  }

  return base;
}

function buildInsumoInclusaoByTitulo(
  titulo: {
    id: string;
    valor: unknown;
    saldo: unknown;
    vencimento: Date;
    dataEmissao?: Date | null;
    vencimentoOriginal?: Date | null;
    externalId?: string | null;
    numeroDocumento?: string | null;
    doc?: string | null;
    razaoSocial?: string | null;
    endereco?: string | null;
    numeroEndereco?: string | null;
    bairro?: string | null;
    cep?: string | null;
    localidade?: string | null;
    cliente?: { nome?: string | null; doc?: string | null } | null;
  },
  naturezaInclusaoId: number
): SerasaInsumoSpcWS {
  const base = buildInsumoExclusaoByTitulo(titulo);
  const enderecoCep = requiredField(onlyDigits(titulo.cep), 'endereco-pessoa.cep', titulo.id);
  const enderecoLogradouro = requiredField(firstDefined(titulo.endereco), 'endereco-pessoa.logradouro', titulo.id);
  const enderecoBairro = requiredField(firstDefined(titulo.bairro), 'endereco-pessoa.bairro', titulo.id);
  const enderecoNumero = requiredField(firstDefined(titulo.numeroEndereco), 'endereco-pessoa.numero', titulo.id);
  const parsedLocalidade = parseCidadeEstado(titulo.localidade);
  const cidadeNome = requiredField(firstDefined(parsedLocalidade.cidade), 'endereco-pessoa.cidade.nome', titulo.id);
  const estadoUf = requiredField(firstDefined(parsedLocalidade.uf), 'endereco-pessoa.cidade.estado.sigla-uf', titulo.id);
  const tipoDevedor = (process.env['SERASA_SPC_CODIGO_TIPO_DEVEDOR'] ?? 'C').trim().toUpperCase();
  const dataCompraRef = titulo.dataEmissao ?? titulo.vencimentoOriginal ?? titulo.vencimento;

  base.dataCompra = toDateIso(dataCompraRef);
  base.codigoTipoDevedor = tipoDevedor || 'C';
  base.naturezaInclusao = { id: naturezaInclusaoId };
  base.enderecoPessoa = {
    cep: enderecoCep,
    logradouro: enderecoLogradouro,
    bairro: enderecoBairro,
    numero: enderecoNumero,
    cidade: {
      nome: cidadeNome,
      estado: { siglaUf: estadoUf },
    },
  };

  if (base.tipoPessoa === 'F') {
    const dataNascimentoPf = requiredField(
      process.env['SERASA_SPC_DEFAULT_DATA_NASCIMENTO'],
      'dados-pessoa-fisica.data-nascimento (configure SERASA_SPC_DEFAULT_DATA_NASCIMENTO)',
      titulo.id
    );
    base.dadosPessoaFisica = {
      ...(base.dadosPessoaFisica ?? { cpf: { numero: onlyDigits(titulo.doc ?? titulo.cliente?.doc ?? '') } }),
      dataNascimento: dataNascimentoPf,
      nome: firstDefined(base.dadosPessoaFisica?.nome, titulo.cliente?.nome) ?? undefined,
    };
  } else {
    const razaoSocial = requiredField(
      firstDefined(titulo.razaoSocial, titulo.cliente?.nome, base.dadosPessoaJuridica?.razaoSocial),
      'dados-pessoa-juridica.razao-social',
      titulo.id
    );
    base.dadosPessoaJuridica = {
      ...(base.dadosPessoaJuridica ?? { cnpj: { numero: onlyDigits(titulo.doc ?? titulo.cliente?.doc ?? '') } }),
      razaoSocial,
      nomeComercial: firstDefined(base.dadosPessoaJuridica?.nomeComercial, titulo.cliente?.nome, razaoSocial) ?? undefined,
    };
  }

  return base;
}

export class SerasaService {
  constructor(private readonly soap: ISerasaSoapClient = getSerasaSoapClient()) {}

  async incluirSpc(tituloId: string): Promise<{ sucesso: string; tituloId: string }> {
    const titulo = await prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: { cliente: true, reguaEstado: true },
    });
    if (!titulo) throw new Error('Título não encontrado');
    const naturezas = await this.listarNaturezasInclusao();
    const naturezaEnv = Number(process.env['SERASA_SPC_NATUREZA_INCLUSAO_ID'] ?? 0);
    const naturezaId = naturezaEnv > 0 ? naturezaEnv : Number(naturezas.find((n) => (n.id ?? 0) > 0)?.id ?? 0);
    if (!naturezaId) {
      throw new Error('Natureza de inclusão não configurada. Defina SERASA_SPC_NATUREZA_INCLUSAO_ID');
    }
    const insumo = buildInsumoInclusaoByTitulo(titulo, naturezaId);
    const result = await this.soap.incluirSpc(insumo);

    await prisma.$transaction([
      prisma.japReceiveTituloReguaEstado.upsert({
        where: { tituloId },
        create: {
          tituloId,
          statusRegua: 'EM_HIBERNACAO_SERASA',
          etapaAtualCodigo: 'D+30',
          dataUltimaExecucao: new Date(),
        },
        update: {
          statusRegua: 'EM_HIBERNACAO_SERASA',
          etapaAtualCodigo: 'D+30',
          dataUltimaExecucao: new Date(),
        },
      }),
      prisma.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: 'SERASA',
          origem: 'SISTEMA_EXTERNO',
          providerId: 'SERASA',
          status: `ENVIO_SERASA:${result.sucesso || 'OK'}`,
        },
      }),
    ]);

    return { sucesso: result.sucesso, tituloId };
  }

  async excluirSpc(tituloId: string, motivoExclusaoId?: number): Promise<{ sucesso: string; tituloId: string }> {
    const titulo = await prisma.japReceiveTitulo.findUnique({
      where: { id: tituloId },
      include: { cliente: true, reguaEstado: true },
    });
    if (!titulo) throw new Error('Título não encontrado');
    const insumo = buildInsumoExclusaoByTitulo(titulo);
    if (motivoExclusaoId) {
      insumo.motivoExclusao = { id: motivoExclusaoId };
    }

    const result = await this.soap.excluirSpc(insumo);

    await prisma.$transaction([
      prisma.japReceiveTituloReguaEstado.upsert({
        where: { tituloId },
        create: {
          tituloId,
          statusRegua: 'RETIRADO_SERASA',
          etapaAtualCodigo: 'D+48',
          dataUltimaExecucao: new Date(),
        },
        update: {
          statusRegua: 'RETIRADO_SERASA',
          etapaAtualCodigo: 'D+48',
          dataUltimaExecucao: new Date(),
        },
      }),
      prisma.japReceiveInteracao.create({
        data: {
          tituloId,
          canal: 'SERASA',
          origem: 'SISTEMA_EXTERNO',
          providerId: 'SERASA',
          status: `RETIRADA_SERASA:${result.sucesso || 'OK'}`,
        },
      }),
    ]);

    return { sucesso: result.sucesso, tituloId };
  }

  async consultarSpc(input: SerasaFiltroConsulta): Promise<SerasaResultadoConsulta> {
    return this.soap.consultar(input);
  }

  async buscaFoneticaPF(input: SerasaFiltroBuscaPF): Promise<SerasaResultadoBuscaPF> {
    return this.soap.buscaFoneticaPF(input);
  }

  async buscaFoneticaPJ(input: SerasaFiltroBuscaPJ): Promise<SerasaResultadoBuscaPJ> {
    return this.soap.buscaFoneticaPJ(input);
  }

  async listarNaturezasInclusao(): Promise<SerasaNaturezaInclusao[]> {
    const key = 'serasa:naturezas';
    const cached = cache.get<SerasaNaturezaInclusao[]>(key);
    if (cached) return cached;
    const value = await this.soap.listarNaturezaInclusao();
    cache.set(key, value);
    return value;
  }

  async listarMotivosExclusao(): Promise<SerasaMotivoExclusao[]> {
    const key = 'serasa:motivos';
    const cached = cache.get<SerasaMotivoExclusao[]>(key);
    if (cached) return cached;
    const value = await this.soap.listarMotivoExclusao();
    cache.set(key, value);
    return value;
  }

  async listarTiposDevedor(): Promise<SerasaTipoDevedor[]> {
    const key = 'serasa:tipos';
    const cached = cache.get<SerasaTipoDevedor[]>(key);
    if (cached) return cached;
    const value = await this.soap.listarTipoDevedor();
    cache.set(key, value);
    return value;
  }

  async listarTitulosSerasa(filtros: SerasaTitulosFiltro = {}) {
    const rows = await prisma.japReceiveTitulo.findMany({
      where: {
        saldo: { gte: 0 },
        ...(filtros.clienteNome
          ? { cliente: { nome: { contains: filtros.clienteNome, mode: 'insensitive' } } }
          : {}),
        ...(filtros.doc
          ? {
              OR: [
                { doc: { contains: filtros.doc, mode: 'insensitive' } },
                { cliente: { doc: { contains: filtros.doc, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        cliente: { select: { nome: true, doc: true } },
        reguaEstado: true,
        atribuicoes: {
          orderBy: { dataAtribuicao: 'desc' },
          take: 1,
          select: { statusCobranca: true },
        },
      },
      orderBy: { vencimento: 'asc' },
      take: 500,
    });

    const data = rows
      .map((row) => {
        const status = mapPainelStatus({
          ...(row.reguaEstado?.statusRegua ? { statusRegua: row.reguaEstado.statusRegua } : {}),
          saldo: Number(row.saldo ?? 0),
          ...(row.atribuicoes[0]?.statusCobranca ? { statusCobranca: row.atribuicoes[0].statusCobranca } : {}),
        });
        const dataEntrada = row.reguaEstado?.dataUltimaExecucao ?? row.updatedAt;
        const diasSerasa = Math.max(
          0,
          Math.floor((Date.now() - new Date(dataEntrada).getTime()) / (24 * 60 * 60 * 1000))
        );
        return {
          id: row.id,
          cliente: row.cliente?.nome ?? '—',
          doc: row.doc ?? row.cliente?.doc ?? undefined,
          valorOriginal: Number(row.valor ?? 0),
          saldoDevedor: Number(row.saldo ?? 0),
          vencimento: row.vencimento.toISOString().slice(0, 10),
          dataEntrada: dataEntrada.toISOString().slice(0, 10),
          status,
          diasSerasa,
          protocolo: undefined as string | undefined,
          temNegociacao: row.atribuicoes[0]?.statusCobranca === 'EM_ANDAMENTO',
          observacoes: undefined as string | undefined,
        };
      })
      .filter((item) => {
        if (filtros.status === 'hibernacao') return item.status === 'Em Hibernação';
        if (filtros.status === 'negativado') return item.status !== 'Em Hibernação';
        return true;
      });

    return data;
  }
}

let serasaService: SerasaService = new SerasaService();

export function getSerasaService(): SerasaService {
  return serasaService;
}

export function setSerasaService(service: SerasaService): void {
  serasaService = service;
}
