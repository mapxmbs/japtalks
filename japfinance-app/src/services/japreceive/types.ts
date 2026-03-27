/**
 * Tipos do módulo JAPReceive (Cobrança).
 * Expandir conforme novos endpoints e integrações forem adicionados.
 */

/** Item da listagem de títulos (tela Títulos / campo de cobrança) */
export interface JapReceiveTituloListItem {
  id: string;
  externalId?: string | null;
  valor: number;
  vencimento: string;
  status: string;
  saldo: number;
  diasAtraso?: number | null;
  /** Situação de cobrança vinda do ERP (situacao_cobranca) */
  situacaoCobranca?: string;
  tipoDocumento?: string;
  nomeEmpresa?: string;
  estabelecimento?: string;
  numeroDocumento?: string;
  /** Documento do devedor (CPF/CNPJ). Ex-pessoa_2. */
  doc?: string;
  cliente: {
    id: string;
    nome: string;
    doc: string | null;
    externalId: string | null;
  } | null;
  contato?: {
    email: string | null;
    whatsapp: string | null;
    telefone: string | null;
    consentEmail: boolean;
    consentWhatsapp: boolean;
  } | null;
}

/** Configuração do módulo (feature flags, integrações ativas) */
export interface JapReceiveConfigData {
  features: {
    dashboard: boolean;
    cobranca: boolean;
    metas: boolean;
    relatorios: boolean;
  };
  integrations: Record<string, { enabled: boolean; baseUrl?: string }>;
}

export interface JapReceiveConfigResponse {
  success: boolean;
  data: JapReceiveConfigData;
}

/** Foco do dia (admin define; usuário vê) */
export interface FocoDiaData {
  tipoCobranca?: string;
  metaLigacoes?: number;
  revisitasPendentes?: number;
  acordosConfirmar?: number;
}
/** Item da agenda do dia */
export interface AgendaDiaItem {
  horario?: string;
  atividade?: string;
}

/** Resumo de um cobrador (painel colaboradores) */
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

/** Desempenho mensal */
export interface MonthlyPerformanceItem {
  month: string;
  monthKey: string;
  collected: number;
  meta: number;
  percentage: number;
}

/** Metas por semana (detalhe do mês) */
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

/** Detalhe do cobrador (resumo + mensal + semanal por mês) */
export interface CobradorDetalhe extends CobradorResumoItem {
  monthlyPerformance: MonthlyPerformanceItem[];
  semanalPorMes: Record<string, SemanaMetaItem[]>;
}

/** Estatísticas do dashboard admin (dados reais) */
export interface JapReceiveDashboardStats {
  previsaoEntrada: number;
  totalVencido?: number;
  emCobrancaAtiva?: number;
  emSerasa?: number;
  emJuridicoValor?: number;
  totalTitulosAbertos: number;
  totalCobrancas: number;
  cobrancasPendentes: number;
  tarefasPendentes: number;
  totalNegativados: number;
  totalJuridico: number;
  totalTitulosPagos: number;
  ligacoesReativasPendentes: number;
}

/** Dados pré-computados dos gráficos do dashboard admin */
export interface JapReceiveDashboardCharts {
  aging: { name: string; valor: number }[];
  recuperacao: { name: string; previsto: number; realizado: number }[];
  promessas: { cumpridas: number; quebradas: number; taxa: number };
}

/** Tarefa da régua para o cobrador (fila) */
export interface JapReceiveTarefaItem {
  id: string;
  tituloId: string;
  etapaCode: string;
  status: string;
  observacao: string | null;
  createdAt: string;
  titulo: {
    valor: number;
    vencimento: string;
    cliente: { nome: string; contato?: { telefone?: string; email?: string } | null } | null;
  } | null;
}

/** Item de cobrança semanal (título atribuído ao usuário logado) */
export interface CobrancaSemanalItem {
  id: string;
  cliente: string;
  empresa: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  statusCobranca?: string;
  estabelecimento?: string;
  doc?: string;
  /** Telefone do contato ou denormalizado no título (SISPRO) — usado em Ligar/WhatsApp */
  telefone?: string;
}

/** Item de revisita (título movido para fora da fila semanal — statusFila = MOVIDO_REVISITA) */
export interface RevisitaItem {
  id: string;
  cliente: string;
  empresa: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  statusCobranca?: string;
  estabelecimento?: string;
  doc?: string;
  dataMovido?: string | null;
}

/** Ligação reativa (cliente ligou) */
export interface JapReceiveLigacaoReativaItem {
  id: string;
  cliente: string;
  tituloId: string | null;
  /** CPF/CNPJ do cliente (JapReceiveCliente.doc) */
  doc?: string | null;
  /** E-mail do contato mais recente que tiver e-mail preenchido */
  email?: string | null;
  telefoneOrigem: string;
  status: string;
  dataInicio: string;
  /** Opcional (pode não existir no GET atual) */
  tipoSolicitacao?: string;
  /** Opcional (pode não existir no GET atual) */
  descricao?: string;
}

/** Item do histórico de cobrança (admin) */
export interface JapReceiveHistoricoItem {
  id: string;
  tituloId?: string;
  /** true quando é evento bruto vindo da API GoTo (sem vínculo de título). */
  rawGoTo?: boolean;
  cliente: string;
  doc?: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  empresa: string;
  estabelecimento: string;
  situacaoTitulo: 'normal' | 'spc';
  statusCobranca: string;
  cobrador: string;
  cobradorId: string;
  ultimaAcao: string;
  dataUltimaAcao: string;
  reguaAtual: string;
  tentativasContato: number;
  canalUltimoContato: string;
  fonteHistorico?: 'GOTO' | 'INTERNO';
  /** Campos opcionais para layout tipo "Histórico e integridade" da GoTo. */
  directionLabel?: string;
  durationHms?: string;
  qualityLabel?: string;
  qualityScore?: number;
  peerLabel?: string;
  extensionNumber?: string;
}

/** Ligações na linha GoTo do cobrador (GET /me/goto-historico) — espelha o painel GoTo por ramal. */
export interface JapReceiveGoToCallEvent {
  callId: string;
  startedAt?: string;
  endedAt?: string;
  durationSeconds?: number;
  durationHms?: string;
  direction?: string;
  directionLabel?: string;
  tipo?: string;
  peerLabel?: string;
  remoteDigits?: string;
  extensionNumber?: string;
  /** Nome do agente (nome_usuario no Supabase) */
  userName?: string;
  qualityScore?: number;
  qualityLabel?: string;
  lineId?: string;
}

export interface JapReceiveHistoricoDetalheInteracao {
  id: string;
  canal: string;
  origem: string;
  status: string;
  providerId?: string;
  createdAt: string;
}

export interface JapReceiveHistoricoDetalhe {
  tituloId: string;
  cliente: string;
  doc?: string;
  empresa: string;
  estabelecimento?: string;
  valor: number;
  saldo: number;
  vencimento: string;
  diasAtraso: number;
  statusCobranca: string;
  cobrador: string;
  cobradorId: string;
  interacoes: JapReceiveHistoricoDetalheInteracao[];
}

export interface JapReceiveSalvarHistoricoPayload {
  tituloId: string;
  statusCobranca: 'Em Andamento' | 'Pago' | 'Negativado' | 'Juridico' | 'Aguardando';
  tipoCobranca?: string;
  historico?: string;
  valorRecuperado?: number;
}

/** Resposta do click-to-call */
export interface JapReceiveCallResponse {
  success: boolean;
  data?: { callId: string; dialNumber?: string };
  message?: string;
}

/** Resposta do envio de mensagem */
export interface JapReceiveSendMessageResponse {
  success: boolean;
  data?: { messageId: string };
  message?: string;
}

/** Cliente credor configurado na integração Solute (Japura, MSM, …). */
export interface SoluteClientOption {
  key: 'japura' | 'msm';
  label: string;
}

/** Página retornada pelo proxy admin `/admin/solute/*`. */
export interface SoluteListPage<T = unknown> {
  limit: number;
  page: number;
  query: T[];
  client: 'japura' | 'msm';
}

export interface JapReceiveSerasaTituloItem {
  id: string;
  cliente: string;
  doc?: string;
  valorOriginal: number;
  saldoDevedor: number;
  vencimento: string;
  dataEntrada: string;
  status: 'Em Hibernação' | 'Negativado' | 'Em Negociação' | 'Aguardando Retirada' | 'Retirado';
  diasSerasa: number;
  protocolo?: string;
  temNegociacao: boolean;
  observacoes?: string;
}

export interface JapReceiveSerasaNatureza {
  id?: number;
  nome?: string;
}

export interface JapReceiveSerasaMotivoExclusao {
  id?: number;
  descricaoMotivo?: string;
}

export interface JapReceiveSerasaTipoDevedor {
  value?: string;
  description?: string;
}

export interface JapReceiveSerasaResultadoConsulta {
  restricao?: boolean;
  data?: string;
  protocolo?: { numero?: string; digito?: string };
  operador?: { codigo?: string; nome?: string };
  consumidor?: unknown;
  spc?: unknown;
  protesto?: unknown;
  ccf?: unknown;
  chequeLojista?: unknown;
  scorePf?: unknown;
  scorePj?: unknown;
  raw: unknown;
}
