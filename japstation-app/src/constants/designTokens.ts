/**
 * Design Tokens - JapStation
 * Padrões de design padronizados para toda a aplicação
 */

export const DesignTokens = {
  // Tipografia - Padronização JAPStation (4 níveis)
  typography: {
    // Nível 1: Título da sidebar e do header (maior)
    sidebarHeaderTitle: 'text-2xl font-extrabold tracking-tight leading-none',
    mainHeaderTitle: 'text-2xl font-extrabold tracking-tight leading-none',
    
    // Nível 2: Títulos gerais das páginas (segundo maior)
    pageTitle: 'text-xl font-bold text-zinc-900',
    sectionTitle: 'text-xl font-semibold text-zinc-900',
    modalTitle: 'text-xl font-bold text-zinc-900',
    cardTitle: 'text-xl font-semibold text-zinc-900',
    
    // Nível 3: Subtítulos (terceiro maior)
    sidebarHeaderSubtitle: 'text-xs font-semibold uppercase tracking-widest',
    mainHeaderSubtitle: 'text-xs font-semibold uppercase tracking-widest',
    pageSubtitle: 'text-sm font-semibold text-zinc-600',
    sectionSubtitle: 'text-sm font-semibold text-zinc-600 uppercase tracking-wide',
    cardSubtitle: 'text-sm text-zinc-600',
    
    // Nível 4: Texto corrido (padrão, menor)
    body: 'text-base text-zinc-900',
    bodySecondary: 'text-base text-zinc-600',
    bodySmall: 'text-sm text-zinc-600',
    label: 'text-sm font-medium text-zinc-700',
    
    // Números/Valores (mantidos para compatibilidade)
    value: 'text-3xl font-bold text-zinc-900',
    valueSmall: 'text-xl font-semibold text-zinc-900',
  },

  // Cards
  card: {
    base: 'bg-white rounded-xl border border-zinc-200 shadow-card transition-all duration-200',
    padding: 'p-6',
    paddingSmall: 'p-4',
    paddingLarge: 'p-8',
    hover: 'hover:shadow-card-hover hover:bg-zinc-50',
    container: 'bg-white rounded-2xl border border-zinc-200 shadow-card-strong p-6',
    containerLarge: 'bg-white rounded-2xl border border-zinc-200 shadow-dashboard-container p-8',
  },

  // Botões
  button: {
    primary: 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-base font-medium hover:bg-zinc-800 hover:text-white transition-colors shadow-sm',
    secondary: 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-300 bg-white text-zinc-700 text-base font-medium hover:bg-zinc-50 hover:border-zinc-400 transition-colors',
    ghost: 'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-zinc-600 text-base font-medium hover:bg-zinc-100 hover:text-zinc-900 transition-colors',
    danger: 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-base font-medium hover:bg-red-700 hover:text-white transition-colors shadow-sm',
    icon: 'p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors',
    // Botão ativo/selecionado com fundo escuro - sempre com texto branco
    active: 'bg-zinc-900 text-white hover:bg-zinc-800 hover:text-white',
    activeSecondary: 'bg-zinc-800 text-white hover:bg-zinc-700 hover:text-white',
  },

  // Modals
  modal: {
    overlay: 'fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4',
    container: 'bg-white rounded-2xl shadow-2xl border border-zinc-200 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col relative z-10',
    header: 'px-6 py-4 border-b border-zinc-200',
    body: 'px-6 py-6 overflow-y-auto flex-1 min-h-0',
    footer: 'px-6 py-4 border-t border-zinc-200 flex items-center justify-end gap-3',
  },

  // Espaçamento
  spacing: {
    section: 'space-y-6',
    sectionLarge: 'space-y-8',
    gap: 'gap-4',
    gapSmall: 'gap-2',
    gapLarge: 'gap-6',
    // Padding horizontal
    pxSmall: 'px-2',
    px: 'px-3',
    pxMedium: 'px-4',
    pxLarge: 'px-5',
    pxXLarge: 'px-6',
    // Padding vertical
    pySmall: 'py-1',
    py: 'py-2',
    pyMedium: 'py-2.5',
    pyLarge: 'py-3',
    pyXLarge: 'py-4',
    // Padding combinado
    pSmall: 'p-2',
    p: 'p-3',
    pMedium: 'p-4',
    pLarge: 'p-6',
    pXLarge: 'p-8',
  },

  // Cores de texto
  text: {
    primary: 'text-zinc-900',
    secondary: 'text-zinc-600',
    tertiary: 'text-zinc-500',
    muted: 'text-zinc-400',
    white: 'text-white',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
    error: 'text-red-600',
  },

  // Cores de fundo
  bg: {
    primary: 'bg-white',
    secondary: 'bg-zinc-50',
    tertiary: 'bg-zinc-100',
    dark: 'bg-zinc-900',
  },

  // Bordas
  border: {
    default: 'border border-zinc-200',
    strong: 'border-2 border-zinc-300',
    radius: 'rounded-xl',
    radiusSmall: 'rounded-lg',
    radiusLarge: 'rounded-2xl',
  },

  // Animações
  animation: {
    transition: 'transition-all duration-200',
    transitionSlow: 'transition-all duration-300',
    hover: 'hover:shadow-lg hover:scale-[1.02]',
  },

  /** Stats/resumo dentro de cards de abas */
  tabStats: {
    container: 'flex flex-wrap items-center pb-4 mb-6 border-b border-zinc-200',
    item: 'flex items-center gap-2',
    value: 'font-bold text-zinc-900',
    label: 'text-zinc-600 font-medium',
    badge: 'inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold',
    separator: 'text-zinc-400',
  },

  /** Bloco único da Visão Geral (progresso, datas, resumo, escopo) */
  projectOverview: {
    eyebrow: 'text-xs font-semibold uppercase tracking-wider text-zinc-500',
    sectionDivider: 'border-t border-zinc-100',
    dateCell:
      'rounded-xl border border-zinc-200 bg-zinc-50/90 px-3 py-2 min-h-[2.75rem] flex flex-col justify-center',
    dateLabel: 'text-xs font-medium text-zinc-500',
    dateValue: 'text-sm font-medium text-zinc-900 mt-0.5 tabular-nums',
    statGrid: 'grid grid-cols-2 lg:grid-cols-4 gap-2.5 w-full',
    statCard:
      'flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white p-2.5 min-h-[3rem] shadow-sm hover:border-zinc-300 hover:shadow transition-all duration-200',
    statIconWrap: 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
    statValue: 'text-base font-semibold tabular-nums text-zinc-900 leading-tight',
    statLabel: 'text-xs text-zinc-500 mt-0.5',
    emptyScope:
      'rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-center',
  },
} as const;
