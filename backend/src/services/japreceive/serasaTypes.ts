/**
 * Tipos para integração com WebService Serasa/SPC (SOAP XML).
 * Baseado nos XSDs em docs/api-reference/Serasa/WebService.
 */

export type SerasaTipoPessoa = 'F' | 'J';

export interface SerasaCpf {
  numero: string;
  regiaoOrigem?: string | undefined;
}

export interface SerasaCnpj {
  numero: string;
}

export interface SerasaTelefone {
  numeroDdd?: number | undefined;
  numero?: number | string | undefined;
}

export interface SerasaCidade {
  nome?: string | undefined;
  estado?: { siglaUf?: string | undefined } | undefined;
}

export interface SerasaEnderecoWS {
  cep: string;
  logradouro?: string | undefined;
  bairro?: string | undefined;
  numero?: string | undefined;
  complemento?: string | undefined;
  cidade?: SerasaCidade | undefined;
}

export interface SerasaPessoaFisicaWS {
  cpf: SerasaCpf;
  nome?: string | undefined;
  numeroRg?: string | undefined;
  siglaEstadoRg?: string | undefined;
  idGenero?: string | undefined;
  dataNascimento?: string | undefined;
  nomePai?: string | undefined;
  nomeMae?: string | undefined;
  email?: string | undefined;
  telefone?: SerasaTelefone | undefined;
  estadoCivil?: string | undefined;
}

export interface SerasaPessoaJuridicaWS {
  cnpj: SerasaCnpj;
  razaoSocial?: string | undefined;
  nomeComercial?: string | undefined;
  email?: string | undefined;
}

export interface SerasaNaturezaInclusao {
  id?: number | undefined;
  nome?: string | undefined;
}

export interface SerasaMotivoExclusao {
  id?: number | undefined;
  descricaoMotivo?: string | undefined;
}

export interface SerasaTipoDevedor {
  value?: string | undefined;
  description?: string | undefined;
}

export interface SerasaDevedorComprador {
  documento?: string | undefined;
  tipoPessoa?: string | undefined;
}

export interface SerasaInsumoSpcWS {
  tipoPessoa: SerasaTipoPessoa;
  dadosPessoaFisica?: SerasaPessoaFisicaWS;
  dadosPessoaJuridica?: SerasaPessoaJuridicaWS;
  codigoAssociado?: number | undefined;
  dataCompra?: string | undefined;
  dataVencimento: string;
  codigoTipoDevedor?: string | undefined;
  numeroContrato: string;
  valorDebito?: number | undefined;
  naturezaInclusao?: SerasaNaturezaInclusao | undefined;
  motivoExclusao?: SerasaMotivoExclusao | undefined;
  enderecoPessoa?: SerasaEnderecoWS | undefined;
  contaContrato?: string | undefined;
  devedorComprador?: SerasaDevedorComprador | undefined;
  notificarViaEmail?: string | undefined;
}

export interface SerasaFiltroConsulta {
  codigoProduto: string;
  tipoConsumidor: SerasaTipoPessoa;
  documentoConsumidor: string;
  cepConsumidor?: string | undefined;
  cepOrigem?: string | undefined;
  codigoEstacaoConsultante?: string | undefined;
  codigoInsumoOpcional?: string | undefined;
  telefoneConsultar?: string | undefined;
}

export interface SerasaFiltroBuscaPF {
  nomeConsumidor: string;
  nomeMaeConsumidor?: string | undefined;
  dataNascimentoConsumidor?: string | undefined;
  nomeCidadeConsumidor?: string | undefined;
  siglaUfConsumidor?: string | undefined;
  cepOrigem?: string | undefined;
  codigoEstacaoConsultante?: string | undefined;
  idadeInicial?: number | undefined;
  idadeFinal?: number | undefined;
}

export interface SerasaFiltroBuscaPJ {
  nomeEmpresa: string;
  dataFundacaoEmpresa?: string | undefined;
  nomeCidadeEmpresa?: string | undefined;
  siglaUfEmpresa?: string | undefined;
  cepOrigem?: string | undefined;
  codigoEstacaoConsultante?: string | undefined;
}

export interface SerasaProtocoloConsulta {
  numero?: string | undefined;
  digito?: string | undefined;
}

export interface SerasaOperadorConsulta {
  codigo?: string | undefined;
  nome?: string | undefined;
}

export interface SerasaResultadoConsulta {
  restricao?: boolean | undefined;
  data?: string | undefined;
  protocolo?: SerasaProtocoloConsulta | undefined;
  operador?: SerasaOperadorConsulta | undefined;
  consumidor?: unknown | undefined;
  spc?: unknown | undefined;
  protesto?: unknown | undefined;
  ccf?: unknown | undefined;
  chequeLojista?: unknown | undefined;
  scorePf?: unknown | undefined;
  scorePj?: unknown | undefined;
  raw: unknown;
}

export interface SerasaBuscaFoneticaItem {
  cpf?: SerasaCpf | undefined;
  cnpj?: SerasaCnpj | undefined;
  nome?: string | undefined;
  nomeMae?: string | undefined;
  dataNascimento?: string | undefined;
  razaoSocial?: string | undefined;
  nomeComercial?: string | undefined;
  dataFundacao?: string | undefined;
  nomeCidade?: string | undefined;
  siglaUf?: string | undefined;
}

export interface SerasaResultadoBuscaPF {
  data?: string | undefined;
  quantidadeEncontrada?: number | undefined;
  protocolo?: SerasaProtocoloConsulta | undefined;
  operador?: SerasaOperadorConsulta | undefined;
  itens: SerasaBuscaFoneticaItem[];
  raw: unknown;
}

export interface SerasaResultadoBuscaPJ {
  data?: string | undefined;
  quantidadeEncontrada?: number | undefined;
  protocolo?: SerasaProtocoloConsulta | undefined;
  operador?: SerasaOperadorConsulta | undefined;
  itens: SerasaBuscaFoneticaItem[];
  raw: unknown;
}

export interface SerasaSoapSuccessResponse {
  sucesso: string;
}

export interface SerasaTitulosFiltro {
  status?: 'hibernacao' | 'negativado' | 'todos' | undefined;
  clienteNome?: string | undefined;
  doc?: string | undefined;
}
