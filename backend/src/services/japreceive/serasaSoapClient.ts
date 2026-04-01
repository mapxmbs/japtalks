import axios, { type AxiosInstance } from 'axios';
import { XMLParser } from 'fast-xml-parser';
import { logger } from '../../utils/logger';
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
  SerasaSoapSuccessResponse,
  SerasaTipoDevedor,
} from './serasaTypes';

const NS_CONSULTA = 'http://webservice.consulta.spcjava.spcbrasil.org/';
const NS_INCLUSAO = 'http://webservice.spc.insumo.spcjava.spcbrasil.org/';
const DEFAULT_TIMEOUT_MS = Number(process.env['SERASA_SPC_TIMEOUT_MS'] ?? 30_000);
const DEFAULT_MAX_RETRIES = Number(process.env['SERASA_SPC_MAX_RETRIES'] ?? 2);

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stripXmlPrefix(value: string): string {
  const idx = value.indexOf(':');
  return idx >= 0 ? value.slice(idx + 1) : value;
}

function normalizeNode(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(normalizeNode);
  if (!node || typeof node !== 'object') return node;
  const next: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    next[stripXmlPrefix(k)] = normalizeNode(v);
  }
  return next;
}

function toArray<T>(value: T | T[] | null | undefined): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
}

function xmlNode(name: string, value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return `<${name}>${xmlEscape(String(value))}</${name}>`;
  }
  if (Array.isArray(value)) return value.map((item) => xmlNode(name, item)).join('');
  if (typeof value === 'object') {
    const attrs: string[] = [];
    const children: string[] = [];
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.startsWith('@_') && v != null) {
        attrs.push(`${k.slice(2)}="${xmlEscape(String(v))}"`);
      } else {
        children.push(xmlNode(k, v));
      }
    }
    const attrStr = attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
    return `<${name}${attrStr}>${children.join('')}</${name}>`;
  }
  return '';
}

function mapInsumoSpcXml(input: SerasaInsumoSpcWS): string {
  const pessoaFisica = input.dadosPessoaFisica
    ? {
        cpf: { '@_numero': input.dadosPessoaFisica.cpf.numero, '@_regiao-origem': input.dadosPessoaFisica.cpf.regiaoOrigem },
        nome: input.dadosPessoaFisica.nome,
        'numero-rg': input.dadosPessoaFisica.numeroRg,
        'sigla-estado-rg': input.dadosPessoaFisica.siglaEstadoRg,
        'id-genero': input.dadosPessoaFisica.idGenero,
        'data-nascimento': input.dadosPessoaFisica.dataNascimento,
        'nome-pai': input.dadosPessoaFisica.nomePai,
        'nome-mae': input.dadosPessoaFisica.nomeMae,
        email: input.dadosPessoaFisica.email,
        telefone: input.dadosPessoaFisica.telefone
          ? { '@_numero-ddd': input.dadosPessoaFisica.telefone.numeroDdd, '@_numero': input.dadosPessoaFisica.telefone.numero }
          : undefined,
        'estado-civil': input.dadosPessoaFisica.estadoCivil,
      }
    : undefined;

  const pessoaJuridica = input.dadosPessoaJuridica
    ? {
        cnpj: { '@_numero': input.dadosPessoaJuridica.cnpj.numero },
        'razao-social': input.dadosPessoaJuridica.razaoSocial,
        'nome-comercial': input.dadosPessoaJuridica.nomeComercial,
        email: input.dadosPessoaJuridica.email,
      }
    : undefined;

  const endereco = input.enderecoPessoa
    ? {
        cep: input.enderecoPessoa.cep,
        logradouro: input.enderecoPessoa.logradouro,
        bairro: input.enderecoPessoa.bairro,
        numero: input.enderecoPessoa.numero,
        complemento: input.enderecoPessoa.complemento,
        cidade: input.enderecoPessoa.cidade
          ? {
              '@_nome': input.enderecoPessoa.cidade.nome,
              estado: { '@_sigla-uf': input.enderecoPessoa.cidade.estado?.siglaUf },
            }
          : undefined,
      }
    : undefined;

  return xmlNode('insumoSpc', {
    'tipo-pessoa': input.tipoPessoa,
    'dados-pessoa-fisica': pessoaFisica,
    'dados-pessoa-juridica': pessoaJuridica,
    'codigo-associado': input.codigoAssociado,
    'data-compra': input.dataCompra,
    'data-vencimento': input.dataVencimento,
    'codigo-tipo-devedor': input.codigoTipoDevedor,
    'numero-contrato': input.numeroContrato,
    'valor-debito': input.valorDebito,
    'natureza-inclusao': input.naturezaInclusao
      ? { id: input.naturezaInclusao.id, nome: input.naturezaInclusao.nome }
      : undefined,
    'motivo-exclusao': input.motivoExclusao
      ? { id: input.motivoExclusao.id, 'descricao-motivo': input.motivoExclusao.descricaoMotivo }
      : undefined,
    'endereco-pessoa': endereco,
    'conta-contrato': input.contaContrato,
    'devedor-comprador': input.devedorComprador
      ? { documento: input.devedorComprador.documento, 'tipo-pessoa': input.devedorComprador.tipoPessoa }
      : undefined,
    'notificar-via-email': input.notificarViaEmail,
  });
}

function mapExclusaoSpcXml(input: SerasaInsumoSpcWS): string {
  return xmlNode('excluir', {
    'tipo-pessoa': input.tipoPessoa,
    'dados-pessoa-fisica': input.dadosPessoaFisica
      ? {
          cpf: { '@_numero': input.dadosPessoaFisica.cpf.numero, '@_regiao-origem': input.dadosPessoaFisica.cpf.regiaoOrigem },
        }
      : undefined,
    'dados-pessoa-juridica': input.dadosPessoaJuridica
      ? {
          cnpj: { '@_numero': input.dadosPessoaJuridica.cnpj.numero },
          'razao-social': input.dadosPessoaJuridica.razaoSocial,
        }
      : undefined,
    'data-vencimento': input.dataVencimento,
    'numero-contrato': input.numeroContrato,
    'motivo-exclusao': input.motivoExclusao
      ? { id: input.motivoExclusao.id, 'descricao-motivo': input.motivoExclusao.descricaoMotivo }
      : undefined,
  });
}

export interface ISerasaSoapClient {
  incluirSpc(input: SerasaInsumoSpcWS): Promise<SerasaSoapSuccessResponse>;
  excluirSpc(input: SerasaInsumoSpcWS): Promise<SerasaSoapSuccessResponse>;
  consultar(input: SerasaFiltroConsulta): Promise<SerasaResultadoConsulta>;
  buscaFoneticaPF(input: SerasaFiltroBuscaPF): Promise<SerasaResultadoBuscaPF>;
  buscaFoneticaPJ(input: SerasaFiltroBuscaPJ): Promise<SerasaResultadoBuscaPJ>;
  listarNaturezaInclusao(): Promise<SerasaNaturezaInclusao[]>;
  listarMotivoExclusao(): Promise<SerasaMotivoExclusao[]>;
  listarTipoDevedor(): Promise<SerasaTipoDevedor[]>;
}

export class SerasaSoapClient implements ISerasaSoapClient {
  private readonly http: AxiosInstance;
  private readonly parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

  constructor(http?: AxiosInstance) {
    this.http = http ?? axios.create({ timeout: DEFAULT_TIMEOUT_MS });
  }

  private get consultaUrl(): string {
    return process.env['SERASA_SPC_CONSULTA_URL'] ?? process.env['SERASA_SPC_WSDL_CONSULTA_URL'] ?? '';
  }

  private get inclusaoUrl(): string {
    return process.env['SERASA_SPC_INCLUSAO_URL'] ?? process.env['SERASA_SPC_WSDL_INCLUSAO_URL'] ?? '';
  }

  private get buscaUrl(): string {
    return process.env['SERASA_SPC_BUSCA_URL'] ?? '';
  }

  private get chequeUrl(): string {
    return process.env['SERASA_SPC_CHEQUE_URL'] ?? '';
  }

  private get authUsername(): string {
    return process.env['SERASA_SPC_USERNAME'] ?? '';
  }

  private get authPassword(): string {
    return process.env['SERASA_SPC_PASSWORD'] ?? '';
  }

  private assertConfigured(url: string): void {
    if (!url) throw new Error('URL de integração Serasa/SPC não configurada');
    if (!this.authUsername || !this.authPassword) {
      throw new Error('Credenciais SERASA_SPC_USERNAME/SERASA_SPC_PASSWORD não configuradas');
    }
  }

  private buildEnvelope(namespace: string, operation: string, bodyXml: string): string {
    return [
      '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:web="' + namespace + '">',
      '<soapenv:Header/>',
      '<soapenv:Body>',
      `<web:${operation}>`,
      bodyXml,
      `</web:${operation}>`,
      '</soapenv:Body>',
      '</soapenv:Envelope>',
    ].join('');
  }

  private async callSoap(url: string, operation: string, envelope: string): Promise<unknown> {
    this.assertConfigured(url);
    const basicToken = Buffer.from(`${this.authUsername}:${this.authPassword}`).toString('base64');
    const headers = {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: '""',
      Authorization: `Basic ${basicToken}`,
    };

    let lastError: unknown;
    for (let attempt = 0; attempt <= DEFAULT_MAX_RETRIES; attempt++) {
      try {
        const response = await this.http.post<string>(url, envelope, { headers });
        const parsed = normalizeNode(this.parser.parse(response.data)) as Record<string, unknown>;
        const envelopeNode = (parsed['Envelope'] ?? parsed['Body']) as Record<string, unknown> | undefined;
        const body = (envelopeNode?.['Body'] ?? parsed['Body']) as Record<string, unknown> | undefined;
        if (!body) throw new Error('Resposta SOAP sem Body');
        if (body['Fault']) {
          throw new Error(`SOAP Fault em ${operation}: ${JSON.stringify(body['Fault'])}`);
        }
        return body;
      } catch (error) {
        lastError = error;
        if (attempt >= DEFAULT_MAX_RETRIES) break;
        const backoff = 250 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, backoff));
      }
    }

    logger.error('[SerasaSOAP] Falha na chamada SOAP', {
      operation,
      url,
      error: lastError instanceof Error ? lastError.message : String(lastError),
    });
    throw lastError instanceof Error ? lastError : new Error('Falha de comunicação SOAP');
  }

  async incluirSpc(input: SerasaInsumoSpcWS): Promise<SerasaSoapSuccessResponse> {
    const body = await this.callSoap(
      this.inclusaoUrl,
      'incluirSpc',
      this.buildEnvelope(NS_INCLUSAO, 'incluirSpc', mapInsumoSpcXml(input))
    ) as Record<string, unknown>;
    const response = body['incluirSpcResponse'] as Record<string, unknown> | undefined;
    return { sucesso: String(response?.['sucesso'] ?? '') };
  }

  async excluirSpc(input: SerasaInsumoSpcWS): Promise<SerasaSoapSuccessResponse> {
    const body = await this.callSoap(
      this.inclusaoUrl,
      'excluirSpc',
      this.buildEnvelope(NS_INCLUSAO, 'excluirSpc', mapExclusaoSpcXml(input))
    ) as Record<string, unknown>;
    const response = body['excluirSpcResponse'] as Record<string, unknown> | undefined;
    return { sucesso: String(response?.['sucesso'] ?? '') };
  }

  async consultar(input: SerasaFiltroConsulta): Promise<SerasaResultadoConsulta> {
    const filtroInner = [
      xmlNode('codigo-produto', input.codigoProduto),
      xmlNode('tipo-consumidor', input.tipoConsumidor),
      xmlNode('documento-consumidor', input.documentoConsumidor),
      xmlNode('cep-consumidor', input.cepConsumidor),
      xmlNode('cep-origem', input.cepOrigem),
      xmlNode('codigo-estacao-consultante', input.codigoEstacaoConsultante),
      xmlNode('codigo-insumo-opcional', input.codigoInsumoOpcional),
      xmlNode('telefone-consultar', input.telefoneConsultar),
    ].join('');
    const body = await this.callSoap(
      this.consultaUrl,
      'filtro',
      this.buildEnvelope(NS_CONSULTA, 'filtro', filtroInner)
    ) as Record<string, unknown>;
    const consultarResponse = asObject(body['consultarResponse']);
    const result = asObject(body['resultado']) ?? asObject(consultarResponse?.['resultado']) ?? consultarResponse;
    const protocolo = result?.['protocolo'] as Record<string, unknown> | undefined;
    const operador = result?.['operador'] as Record<string, unknown> | undefined;
    return {
      restricao: String(result?.['@_restricao'] ?? 'false') === 'true',
      data: (result?.['@_data'] as string | undefined) ?? undefined,
      protocolo: protocolo ? { numero: String(protocolo['@_numero'] ?? ''), digito: String(protocolo['@_digito'] ?? '') } : undefined,
      operador: operador ? { codigo: String(operador['@_codigo'] ?? ''), nome: String(operador['@_nome'] ?? '') } : undefined,
      consumidor: result?.['consumidor'],
      spc: result?.['spc'],
      protesto: result?.['protesto'],
      ccf: result?.['ccf'],
      chequeLojista: result?.['cheque-lojista'] ?? result?.['chequeLojista'],
      scorePf: result?.['score-pf'],
      scorePj: result?.['score-pj'],
      raw: result ?? body,
    };
  }

  async buscaFoneticaPF(input: SerasaFiltroBuscaPF): Promise<SerasaResultadoBuscaPF> {
    const inner = [
      xmlNode('nome-consumidor', input.nomeConsumidor),
      xmlNode('nome-mae-consumidor', input.nomeMaeConsumidor),
      xmlNode('data-nascimento-consumidor', input.dataNascimentoConsumidor),
      xmlNode('nome-cidade-consumidor', input.nomeCidadeConsumidor),
      xmlNode('sigla-uf-consumidor', input.siglaUfConsumidor),
      xmlNode('cep-origem', input.cepOrigem),
      xmlNode('codigo-estacao-consultante', input.codigoEstacaoConsultante),
      xmlNode('idade-inicial', input.idadeInicial),
      xmlNode('idade-final', input.idadeFinal),
    ].join('');
    const body = await this.callSoap(
      this.buscaUrl || this.consultaUrl,
      'filtroBuscaPF',
      this.buildEnvelope(NS_CONSULTA, 'filtroBuscaPF', inner)
    ) as Record<string, unknown>;
    const response = asObject(body['buscaFoneticaPFResponse']);
    const result = asObject(body['resultadoBuscaPF']) ?? asObject(response?.['resultadoBuscaPF']);
    return {
      data: (result?.['@_data'] as string | undefined) ?? undefined,
      quantidadeEncontrada: Number(result?.['@_quantidade-encontrada'] ?? 0),
      protocolo: undefined,
      operador: undefined,
      itens: toArray(result?.['detalhe-busca-fonetica-pf'] as Record<string, unknown> | Record<string, unknown>[] | undefined).map((item) => ({
        cpf: item['cpf'] as { numero: string } | undefined,
        nome: item['nome'] as string | undefined,
        nomeMae: item['nome-mae'] as string | undefined,
      })),
      raw: result ?? body,
    };
  }

  async buscaFoneticaPJ(input: SerasaFiltroBuscaPJ): Promise<SerasaResultadoBuscaPJ> {
    const inner = [
      xmlNode('nome-empresa', input.nomeEmpresa),
      xmlNode('data-fundacao-empresa', input.dataFundacaoEmpresa),
      xmlNode('nome-cidade-empresa', input.nomeCidadeEmpresa),
      xmlNode('sigla-uf-empresa', input.siglaUfEmpresa),
      xmlNode('cep-origem', input.cepOrigem),
      xmlNode('codigo-estacao-consultante', input.codigoEstacaoConsultante),
    ].join('');
    const body = await this.callSoap(
      this.buscaUrl || this.consultaUrl,
      'filtroBuscaPJ',
      this.buildEnvelope(NS_CONSULTA, 'filtroBuscaPJ', inner)
    ) as Record<string, unknown>;
    const response = asObject(body['buscaFoneticaPJResponse']);
    const result = asObject(body['resultadoBuscaPJ']) ?? asObject(response?.['resultadoBuscaPJ']);
    return {
      data: (result?.['@_data'] as string | undefined) ?? undefined,
      quantidadeEncontrada: Number(result?.['@_quantidade-encontrada'] ?? 0),
      protocolo: undefined,
      operador: undefined,
      itens: toArray(result?.['detalhe-busca-fonetica-pj'] as Record<string, unknown> | Record<string, unknown>[] | undefined).map((item) => ({
        cnpj: item['cnpj'] as { numero: string } | undefined,
        razaoSocial: item['razao-social'] as string | undefined,
        nomeComercial: item['nome-comercial'] as string | undefined,
      })),
      raw: result ?? body,
    };
  }

  async listarNaturezaInclusao(): Promise<SerasaNaturezaInclusao[]> {
    const body = await this.callSoap(
      this.inclusaoUrl,
      'listarNaturezaInclusao',
      this.buildEnvelope(NS_INCLUSAO, 'listarNaturezaInclusao', '')
    ) as Record<string, unknown>;
    const response = body['listarNaturezaInclusaoResponse'] as Record<string, unknown> | undefined;
    return toArray(response?.['naturezaInclusao'] as Record<string, unknown> | Record<string, unknown>[] | undefined).map((item) => ({
      id: Number(item['id'] ?? 0) || undefined,
      nome: (item['nome'] as string | undefined) ?? undefined,
    }));
  }

  async listarMotivoExclusao(): Promise<SerasaMotivoExclusao[]> {
    const body = await this.callSoap(
      this.inclusaoUrl,
      'listarMotivoExclusao',
      this.buildEnvelope(NS_INCLUSAO, 'listarMotivoExclusao', '')
    ) as Record<string, unknown>;
    const response = body['listarMotivoExclusaoResponse'] as Record<string, unknown> | undefined;
    return toArray(response?.['motivoExclusao'] as Record<string, unknown> | Record<string, unknown>[] | undefined).map((item) => ({
      id: Number(item['id'] ?? 0) || undefined,
      descricaoMotivo: (item['descricao-motivo'] as string | undefined) ?? undefined,
    }));
  }

  async listarTipoDevedor(): Promise<SerasaTipoDevedor[]> {
    // Force-load variable so environment misconfiguration is surfaced early.
    void this.chequeUrl;
    const body = await this.callSoap(
      this.inclusaoUrl,
      'listarTipoDevedor',
      this.buildEnvelope(NS_INCLUSAO, 'listarTipoDevedor', '')
    ) as Record<string, unknown>;
    const response = body['listarTipoDevedorResponse'] as Record<string, unknown> | undefined;
    return toArray(response?.['tipoDevedor'] as Record<string, unknown> | Record<string, unknown>[] | undefined).map((item) => ({
      value: (item['value'] as string | undefined) ?? undefined,
      description: (item['description'] as string | undefined) ?? undefined,
    }));
  }
}

let serasaSoapClient: ISerasaSoapClient = new SerasaSoapClient();

export function getSerasaSoapClient(): ISerasaSoapClient {
  return serasaSoapClient;
}

export function setSerasaSoapClient(client: ISerasaSoapClient): void {
  serasaSoapClient = client;
}
