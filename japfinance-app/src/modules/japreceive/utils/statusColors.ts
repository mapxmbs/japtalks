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
  'Arquivado':              'bg-neutral-100 text-neutral-700 border-neutral-200',
  'Petição elaborada':      'bg-neutral-100 text-neutral-700 border-neutral-200',
  'Antecipado':             'bg-neutral-100 text-neutral-700 border-neutral-200',
  'Aguardando Retirada':    'bg-neutral-100 text-neutral-700 border-neutral-200',
  'pendente':               'bg-warning-100 text-warning-800 border-warning-200',
};

const DEFAULT_BADGE = 'bg-neutral-100 text-neutral-700 border-neutral-200';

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
  'Automática': 'bg-neutral-100 text-neutral-700 border-neutral-300',
  'Manual':     'bg-neutral-50 text-neutral-600 border-neutral-200',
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
  'D-7':  'bg-neutral-100 text-neutral-700 border-neutral-200',
  'D-3':  'bg-neutral-100 text-neutral-600 border-neutral-200',
  'D-0':  'bg-neutral-200 text-neutral-800 border-neutral-300',
  'D+1':  'bg-neutral-200 text-neutral-700 border-neutral-300',
  'D+3':  'bg-neutral-300 text-neutral-800 border-neutral-400',
  'D+5':  'bg-neutral-300 text-neutral-800 border-neutral-400',
  'D+7':  'bg-neutral-400 text-white border-neutral-500',
  'D+10': 'bg-neutral-500 text-white border-neutral-600',
};

export function getRegraBadgeClasses(regra: string): string {
  return REGRA_MAP[regra] ?? DEFAULT_BADGE;
}

// ---------------------------------------------------------------------------
// Tipo de ação jurídica → neutro (diferenciação visual, não semântico)
// ---------------------------------------------------------------------------

export function getTipoAcaoBadgeClasses(_tipo: string): string {
  return 'bg-neutral-100 text-neutral-700 border-neutral-200';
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
  return PERFORMANCE_MAP[level.toLowerCase()] ?? { bg: 'bg-neutral-400', text: 'text-white' };
}

// ---------------------------------------------------------------------------
// Cores para diferenciação de módulos/seções (grayscale only)
// ---------------------------------------------------------------------------

export function getModuleBgClasses(_module: string): {
  bg: string; text: string; border: string; borderCard: string; bgCard: string;
} {
  return {
    bg: 'bg-neutral-500',
    text: 'text-japhub-gray-medium',
    border: 'border-neutral-200',
    borderCard: 'border-neutral-200',
    bgCard: 'bg-white',
  };
}

// ---------------------------------------------------------------------------
// Hex para charts (Recharts, etc.)
// ---------------------------------------------------------------------------

export const CHART_COLORS = {
  success:  '#059669', // success-600
  error:    '#DC2626', // error-600
  warning:  '#D97706', // warning-600
  info:     '#2563EB', // info-600
  neutral1: '#202121', // japhub-gray-dark
  neutral2: '#6B7280', // neutral-500
  neutral3: '#9CA3AF', // neutral-400
  neutral4: '#D1D5DB', // neutral-300
  neutral5: '#E5E7EB', // neutral-200
  neutral6: '#F3F4F6', // neutral-100
  grid:     '#E5E7EB', // neutral-200
  axis:     '#9CA3AF', // neutral-400
  white:    '#FFFFFF',
  black:    '#000000',
} as const;

/**
 * Paleta sequencial para charts com múltiplas séries/fatias.
 * Usa tons neutros para diferenciação sem cor.
 */
export const CHART_PALETTE = [
  CHART_COLORS.neutral1,
  CHART_COLORS.neutral2,
  CHART_COLORS.neutral3,
  CHART_COLORS.neutral4,
  CHART_COLORS.success,
  CHART_COLORS.error,
] as const;

// ---------------------------------------------------------------------------
// Trend indicators (setas up/down)
// ---------------------------------------------------------------------------

export const TREND_CLASSES = {
  up:   'text-success-600',
  down: 'text-error-600',
  flat: 'text-neutral-500',
} as const;
