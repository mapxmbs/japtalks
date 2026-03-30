/**
 * Tipos e DTOs compartilhados do módulo JAPReceive (Cobrança).
 * Usados por backend, frontends e integrações (ex.: n8n).
 */

// ============================================================================
// Enums / string unions de status
// ============================================================================

/** Status financeiro do título vindo do ERP (Sispro) */
export type JapReceiveTituloStatusFinanceiro =
  | 'ABERTO'
  | 'PAGO'
  | 'CANCELADO'
  | 'RENEGOCIADO'
  | 'PARCIAL'

/** Status operacional da cobrança no JAPReceive */
export type JapReceiveTituloStatusOperacional =
  | 'EM_REGUA'
  | 'EM_FILA'
  | 'EM_REVISITA'
  | 'NEGATIVADO'
  | 'ENCERRADO'
  | 'JURIDICO'

/** Códigos das etapas da régua (D-7, D-3, D0, D+1, ..., ADM_D30, ADM_D48) */
export type JapReceiveReguaEtapaCodigo =
  | 'D_M7'
  | 'D_M3'
  | 'D_0'
  | 'D_P1'
  | 'D_P5'
  | 'D_P10'
  | 'D_P15'
  | 'D_P20'
  | 'D_P27'
  | 'D_P30'
  | 'D_P33'
  | 'D_P40'
  | 'D_P47'
  | 'D_P48'
  | 'D_P60'
  | 'D_P75'
  | 'D_P90'
  | 'ADM_D30'
  | 'ADM_D48'

/** Status do ciclo da régua para um título */
export type JapReceiveReguaStatus =
  | 'EM_ANDAMENTO'
  | 'CONCLUIDA'
  | 'SUSPENSA'
  | 'CANCELADA_POR_BAIXA'
  | 'CANCELADA_POR_JURIDICO'

/** Tipo da etapa na configuração da régua */
export type JapReceiveReguaTipo = 'AUTOMATICA' | 'MANUAL' | 'ADMINISTRATIVA'

/** Canal de comunicação utilizado na cobrança */
export type JapReceiveInteracaoCanal =
  | 'EMAIL'
  | 'WHATSAPP'
  | 'TELEFONE'
  | 'SERASA'
  | 'JURIDICO'

/** Origem da interação de cobrança */
export type JapReceiveInteracaoOrigem =
  | 'REGUA'
  | 'COBRADOR'
  | 'ADMIN'
  | 'SISTEMA_EXTERNO'

/** Tipo da interação de cobrança registrada */
export type JapReceiveInteracaoTipo =
  | 'EMAIL_AUTOMATICO'
  | 'WHATSAPP_AUTOMATICO'
  | 'LIGACAO_MANUAL'
  | 'MSG_MANUAL'
  | 'ENVIO_SERASA'
  | 'MOVIMENTO_REGUA'
  | 'REVISITA'
  | 'IMPORTACAO_SISPRO'
  | 'BAIXA_ERP'

/** Resultado/efeito da interação (quando aplicável) */
export type JapReceiveInteracaoResultado =
  | 'SUCESSO'
  | 'FALHA'
  | 'SEM_CONTATO'
  | 'PROMESSA_PAGAMENTO'
  | 'ACORDO_FECHADO'

// ============================================================================
// DTOs de integração com o Sispro (via n8n ou adapter direto)
// ============================================================================

export interface JapReceiveClienteContatoDTO {
  email?: string
  telefone?: string
  whatsapp?: string
  consentWhatsapp?: boolean
  consentEmail?: boolean
  /** Canal preferencial de contato (email | whatsapp) */
  preferenciaCanal?: 'email' | 'whatsapp'
}

export interface JapReceiveClienteDTO {
  /** ID do cliente no ERP (Sispro), se existir */
  externalId?: string
  nome: string
  /** CPF ou CNPJ já normalizado */
  cpfCnpj?: string
  contatos?: JapReceiveClienteContatoDTO[]
}

/**
 * Payload de título vindo do Sispro.
 * Usado pelo n8n (ou outro integrador) para enviar dados ao backend do JAPReceive.
 */
export interface SisproTituloDTO {
  /** ID único do título no Sispro */
  externalId: string
  /** Número do título / documento */
  numeroTitulo: string
  /** Número do documento para exibição (se diferente de numeroTitulo) */
  numeroDocumento?: string
  parcela?: string
  filial?: string
  estabelecimento?: string
  /** Nome da empresa (ex.: do Supabase nome_empresa / CD_EMPRESA → Nome_Empresa) */
  nomeEmpresa?: string
  /** Tipo do documento (ex: DUP, NF, BOLETO) */
  tipoDocumento?: string

  cliente: JapReceiveClienteDTO

  /** Valor total do título (bruto) */
  valor: number
  /** Saldo em aberto, se existir distinção no ERP */
  saldo?: number

  /** Data de vencimento no fuso UTC (ISO 8601) */
  dataVencimento: string

  /** Status financeiro reportado pelo ERP */
  statusFinanceiro: JapReceiveTituloStatusFinanceiro

  /** Dias de atraso calculados pelo ERP (opcional) */
  diasAtraso?: number
}

/**
 * Payload de baixa/pagamento vindo do Sispro.
 * Permite reconciliar o status financeiro e encerrar o ciclo de cobrança.
 */
export interface SisproBaixaDTO {
  /** ID único do título no Sispro (mesmo campo de SisproTituloDTO.externalId) */
  externalId: string
  /** Data/hora da baixa registrada no ERP (ISO 8601) */
  dataBaixa: string
  /** Novo status financeiro após a baixa */
  statusFinanceiro: JapReceiveTituloStatusFinanceiro
  /** Valor efetivamente pago, quando informado pelo ERP */
  valorPago?: number
}

