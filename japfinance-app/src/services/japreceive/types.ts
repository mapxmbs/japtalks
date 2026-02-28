/**
 * Tipos do módulo JAPReceive (Cobrança).
 * Expandir conforme novos endpoints e integrações forem adicionados.
 */

/** Resposta do health check do módulo */
export interface JapReceiveHealthResponse {
  ok: boolean;
  module: string;
  timestamp: string;
  version: string;
  integrations: Record<string, unknown>;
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
  totalTitulosAbertos: number;
  totalCobrancas: number;
  cobrancasPendentes: number;
  tarefasPendentes: number;
  totalNegativados: number;
  totalJuridico: number;
  totalTitulosPagos: number;
  ligacoesReativasPendentes: number;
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

/** Ligação reativa (cliente ligou) */
export interface JapReceiveLigacaoReativaItem {
  id: string;
  cliente: string;
  tituloId: string | null;
  telefoneOrigem: string;
  status: string;
  dataInicio: string;
}
