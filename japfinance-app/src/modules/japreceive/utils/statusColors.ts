/**
 * Utilitário centralizado de cores semânticas do JAPReceive.
 * Todas as funções de cor de status/badge devem importar daqui
 * em vez de definir mapeamentos locais em cada componente.
 *
 * Regra: usar exclusivamente os tokens do design system Japura:
 *   - success-* (verde)  → sucesso, pago, aprovado
 *   - error-*   (verm.)  → erro, cancelado, vencido, incobrável
 *   - warning-* (amarelo) → pendente, atenção, hibernação
 *   - info-*    (azul)    → informação, em andamento, previsto
 *   - neutral-* (cinza)   → diferenciação visual sem semântica
 */

// ---------------------------------------------------------------------------
// Badge classes (bg + text + optional border)
// ---------------------------------------------------------------------------

const STATUS_BADGE_MAP: Record<string, string> = {
  // === Sucesso / Positivo ===
  'Pago':                   'bg-success-100 text-success-800 border-success-200',
  'Recebido':               'bg-success-100 text-success-800 border-success-200',
  'Aprovado':               'bg-success-100 text-success-800 border-success-200',
  'Baixado':                'bg-success-100 text-success-800 border-success-200',
  'Enviado':                'bg-success-100 text-success-800 border-success-200',
  'Retirado':               'bg-success-100 text-success-800 border-success-200',
  'Concluído':              'bg-success-100 text-success-800 border-success-200',
  'concluido':              'bg-success-100 text-success-800 border-success-200',
  'Normal':                 'bg-success-100 text-success-800 border-success-200',

  // === Erro / Negativo ===
  'Erro':                   'bg-error-100 text-error-800 border-error-200',
  'Vencido':                'bg-error-100 text-error-800 border-error-200',
  'Cancelado':              'bg-error-100 text-error-800 border-error-200',
  'Negativado':             'bg-error-100 text-error-800 border-error-200',
  'Incobrável':             'bg-error-100 text-error-800 border-error-200',
  'SPC':                    'bg-error-100 text-error-800 border-error-200',
  'spc':                    'bg-error-100 text-error-800 border-error-200',
  'Rejeitado':              'bg-error-100 text-error-800 border-error-200',

  // === Alerta / Pendente ===
  'Pendente':               'bg-warning-100 text-warning-800 border-warning-200',
  'Aguardando Validação':   'bg-warning-100 text-warning-800 border-warning-200',
  'Em Hibernação':          'bg-warning-100 text-warning-800 border-warning-200',
  'Sentença':               'bg-warning-100 text-warning-800 border-warning-200',

  // === Info / Em andamento ===
  'Em Andamento':           'bg-info-100 text-info-800 border-info-200',
  'Em andamento':           'bg-info-100 text-info-800 border-info-200',
  'Previsto':               'bg-info-100 text-info-800 border-info-200',
  'Em análise':             'bg-info-100 text-info-800 border-info-200',
  'Protocolado':            'bg-info-100 text-info-800 border-info-200',
  'Em Negociação':          'bg-info-100 text-info-800 border-info-200',
  'Recurso':                'bg-info-100 text-info-800 border-info-200',
  'enviado':                'bg-info-100 text-info-800 border-info-200',

  // === Neutro / Diferenciação ===
  'Arquivado':              'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/20',
  'Petição elaborada':      'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/20',
  'Antecipado':             'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/20',
  'Aguardando Retirada':    'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/20',
  'pendente':               'bg-warning-100 text-warning-800 border-warning-200',
};

const DEFAULT_BADGE = 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/20';

/**
 * Retorna classes Tailwind para badge de status.
 * Inclui bg, text e border — compatível com `<span className={...}>`.
 */
export function getStatusBadgeClasses(status: string): string {
  return STATUS_BADGE_MAP[status] ?? DEFAULT_BADGE;
}

// ---------------------------------------------------------------------------
// Tipo de baixa
// ---------------------------------------------------------------------------

const TIPO_BAIXA_MAP: Record<string, string> = {
  'Automática': 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30',
  'Manual':     'bg-japhub-gray-light/60 text-japhub-gray-medium border-japhub-gray-medium/20',
  'Parcial':    'bg-warning-100 text-warning-700 border-warning-300',
};

export function getTipoBaixaBadgeClasses(tipo: string): string {
  return TIPO_BAIXA_MAP[tipo] ?? DEFAULT_BADGE;
}

// ---------------------------------------------------------------------------
// Regras da régua de cobrança (D-7, D-3, D-0, D+1, etc.)
// Diferenciação puramente visual → escala neutra
// ---------------------------------------------------------------------------

const REGRA_MAP: Record<string, string> = {
  'D-7':  'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/20',
  'D-3':  'bg-japhub-gray-light text-japhub-gray-medium border-japhub-gray-medium/20',
  'D-0':  'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30',
  'D+1':  'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30',
  'D+3':  'bg-japhub-gray-medium/20 text-japhub-gray-dark border-japhub-gray-medium/40',
  'D+5':  'bg-japhub-gray-medium/20 text-japhub-gray-dark border-japhub-gray-medium/40',
  'D+7':  'bg-japhub-gray-medium text-white border-japhub-gray-medium',
  'D+10': 'bg-japhub-gray-dark text-white border-japhub-gray-dark',
};

export function getRegraBadgeClasses(regra: string): string {
  return REGRA_MAP[regra] ?? DEFAULT_BADGE;
}

// ---------------------------------------------------------------------------
// Tipo de ação jurídica → neutro (diferenciação visual, não semântico)
// ---------------------------------------------------------------------------

export function getTipoAcaoBadgeClasses(_tipo: string): string {
  return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/20';
}

// ---------------------------------------------------------------------------
// Performance levels (semântico: bom/ruim)
// ---------------------------------------------------------------------------

const PERFORMANCE_MAP: Record<string, { bg: string; text: string }> = {
  excelente: { bg: 'bg-success-500', text: 'text-white' },
  otimo:     { bg: 'bg-success-400', text: 'text-white' },
  bom:       { bg: 'bg-info-500',    text: 'text-white' },
  regular:   { bg: 'bg-warning-500', text: 'text-white' },
  ruim:      { bg: 'bg-error-500',   text: 'text-white' },
};

export function getPerformanceBadge(level: string): { bg: string; text: string } {
  return PERFORMANCE_MAP[level.toLowerCase()] ?? { bg: 'bg-japhub-gray-medium', text: 'text-white' };
}

// ---------------------------------------------------------------------------
// Cores para diferenciação de módulos/seções (grayscale only)
// ---------------------------------------------------------------------------

export function getModuleBgClasses(_module: string): {
  bg: string; text: string; border: string; borderCard: string; bgCard: string;
} {
  return {
    bg: 'bg-japhub-gray-medium',
    text: 'text-japhub-gray-medium',
    border: 'border-japhub-gray-medium/20',
    borderCard: 'border-japhub-gray-medium/20',
    bgCard: 'bg-white',
  };
}

// ---------------------------------------------------------------------------
// Hex para charts (Recharts, etc.)
// ---------------------------------------------------------------------------

export const CHART_COLORS = {
  success:  '#059669',
  error:    '#DC2626',
  warning:  '#D97706',
  info:     '#2563EB',
  neutral1: '#202121', // japhub-gray-dark
  neutral2: '#8A8A8A', // japhub-gray-medium
  neutral3: '#B0B0B0',
  neutral4: '#D4D4D4',
  neutral5: '#E8E8E8',
  neutral6: '#F5F5F5', // japhub-gray-light
  grid:     '#E8E8E8',
  axis:     '#8A8A8A', // japhub-gray-medium
  white:    '#FFFFFF',
  black:    '#000000',
} as const;

/**
 * Paleta para charts com múltiplas séries/fatias (barras, pizza).
 * Cores distintas e legíveis sobre fundo claro; alinhadas ao DS (info/success/warning) + acentos.
 */
export const CHART_PALETTE = [
  CHART_COLORS.info,
  CHART_COLORS.success,
  CHART_COLORS.warning,
  '#7C3AED', // violeta
  '#DB2777', // rose
  '#0891B2', // ciano
  CHART_COLORS.error,
  '#4F46E5', // índigo
] as const;

// ---------------------------------------------------------------------------
// Trend indicators (setas up/down)
// ---------------------------------------------------------------------------

export const TREND_CLASSES = {
  up:   'text-success-600',
  down: 'text-error-600',
  flat: 'text-japhub-gray-medium',
} as const;
