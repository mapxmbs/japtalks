/**
 * Design tokens JAPHub — classes Tailwind partilhadas entre apps (JapStation, etc.)
 */
export const DesignTokens = {
    // Tipografia - Padronização JAPStation (4 níveis)
    typography: {
        // Nível 1: Título da sidebar e do header principal — padrão JapStation (HubTopbar / Sidebar)
        sidebarHeaderTitle: 'font-sans text-2xl font-bold tracking-tight leading-none',
        mainHeaderTitle: 'font-sans text-2xl font-bold tracking-tight leading-none',
        // Nível 2: Títulos gerais das páginas (segundo maior)
        pageTitle: 'font-sans text-xl font-bold text-zinc-900',
        sectionTitle: 'font-sans text-xl font-semibold text-zinc-900',
        modalTitle: 'font-sans text-xl font-bold text-zinc-900',
        cardTitle: 'font-sans text-xl font-semibold text-zinc-900',
        // Nível 3: Subtítulos (terceiro maior)
        sidebarHeaderSubtitle: 'font-sans text-sm font-semibold uppercase tracking-widest',
        mainHeaderSubtitle: 'font-sans text-sm font-semibold uppercase tracking-widest',
        pageSubtitle: 'font-sans text-sm font-semibold text-zinc-600',
        sectionSubtitle: 'font-sans text-sm font-semibold text-zinc-600 uppercase tracking-wide',
        cardSubtitle: 'font-sans text-sm text-zinc-600',
        // Nível 4: Texto corrido (padrão, menor)
        body: 'font-sans text-base text-zinc-900',
        bodySecondary: 'font-sans text-base text-zinc-600',
        bodySmall: 'font-sans text-sm text-zinc-600',
        /**
         * Texto legível sobre fundo escuro (`bg-zinc-900`, `DesignTokens.bg.dark`).
         * Usar em badges, tooltips e botões escuros — `!text-white` evita que `bodySmall` (`text-zinc-600`)
         * ganhe a especificidade no mesmo elemento e deixe o texto ilegível.
         */
        onDarkSurface: 'font-sans text-sm font-medium !text-white',
        label: 'font-sans text-sm font-medium text-zinc-700',
        // Números/Valores (mantidos para compatibilidade)
        value: 'font-sans text-2xl font-bold text-zinc-900',
        valueSmall: 'font-sans text-xl font-semibold text-zinc-900',
    },
    // Cards (sem contorno fino — só sombra)
    card: {
        base: 'bg-white rounded-xl border-0 shadow-card transition-all duration-200',
        padding: 'p-6',
        paddingSmall: 'p-4',
        paddingLarge: 'p-8',
        hover: 'hover:shadow-card-hover hover:bg-zinc-50',
        container: 'bg-white rounded-2xl border-0 shadow-card-strong p-6',
        containerLarge: 'bg-white rounded-2xl border-0 shadow-dashboard-container p-8',
    },
    // Botões
    button: {
        primary: 'inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-base font-medium hover:bg-zinc-800 hover:text-white transition-colors shadow-sm',
        secondary: 'inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-4 py-2.5 rounded-xl border-0 bg-zinc-100 text-zinc-800 text-base font-medium hover:bg-zinc-200/80 transition-colors shadow-sm',
        ghost: 'inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-3 py-2 rounded-lg text-zinc-600 text-base font-medium hover:bg-zinc-100 hover:text-zinc-900 transition-colors',
        danger: 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-base font-medium hover:bg-red-700 hover:text-white transition-colors shadow-sm',
        icon: 'p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors',
        // Botão ativo/selecionado com fundo escuro — texto branco com ! para vencer utilities de tipografia (ex.: bodySmall)
        active: 'bg-zinc-900 !text-white hover:bg-zinc-800 hover:!text-white',
        activeSecondary: 'bg-zinc-800 !text-white hover:bg-zinc-700 hover:!text-white',
    },
    /**
     * Pilha de z-index (sidebars ~40, modais/portais acima — evita conflito com drawer mobile).
     * Ver também `hub-layout.css` (--japhub-z-*).
     */
    layer: {
        sidebarBackdrop: 'z-[30]',
        sidebar: 'z-[40]',
        sidebarFloatingToggle: 'z-[45]',
        dropdown: 'z-[60]',
        /** Loading full-screen — abaixo de modais para diálogos poderem sobrepor */
        loadingOverlay: 'z-[180]',
        modalBackdrop: 'z-[220]',
        modalContent: 'z-[221]',
        toast: 'z-[340]',
    },
    // Modals (sem moldura fina no container / header / footer)
    modal: {
        overlay: 'fixed inset-0 bg-black/50 backdrop-blur-sm z-[220] flex items-center justify-center p-4 sm:p-6',
        container: 'bg-white rounded-2xl shadow-2xl border-0 ring-0 w-full max-w-4xl max-h-[90dvh] overflow-y-auto overflow-x-hidden flex flex-col relative z-[221]',
        header: 'px-6 py-4 bg-zinc-50/80',
        body: 'px-6 py-6 overflow-y-auto flex-1 min-h-0 min-w-0 w-full',
        footer: 'px-6 py-4 bg-zinc-50/60 flex items-center justify-end gap-3 border-0',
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
    /** Variantes com paleta JAPHub (japhub-gray-dark, japhub-gray-medium, etc.) — apps com tailwind japhub */
    japhub: {
        text: {
            primary: 'text-japhub-gray-dark',
            secondary: 'text-japhub-gray-medium',
            muted: 'text-japhub-gray-medium',
        },
        bg: {
            dark: 'bg-japhub-gray-dark',
            light: 'bg-japhub-gray-light',
        },
        button: {
            primary: 'inline-flex items-center justify-center gap-2 min-h-[2.5rem] px-4 py-2 rounded-lg bg-japhub-gray-dark text-white text-sm font-medium hover:bg-japhub-gray-dark/90 transition-colors',
            secondary: 'inline-flex items-center justify-center gap-2 min-h-[2.5rem] px-4 py-2 rounded-lg border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark text-sm font-medium hover:bg-japhub-gray-light/50 transition-colors',
            /** Cancelar / secundário sem borda — modais e toolbars */
            ghost: 'inline-flex items-center justify-center gap-2 min-h-[2.5rem] px-4 py-2 rounded-lg text-sm font-medium text-zinc-600 hover:bg-zinc-100 transition-colors',
            /** Primário compacto (linhas de ação, chips) */
            primarySm: 'inline-flex items-center justify-center gap-1.5 min-h-[2rem] px-3 py-1.5 rounded-lg bg-japhub-gray-dark text-white text-xs font-semibold hover:bg-japhub-gray-dark/90 transition-colors disabled:opacity-40',
            /** Ghost compacto (Cancelar em formulários inline) */
            ghostSm: 'inline-flex items-center justify-center gap-1.5 min-h-[2rem] px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 transition-colors',
        },
        card: {
            base: 'bg-white rounded-xl border-0 shadow-card transition-all duration-200',
            baseBordered: 'bg-white rounded-xl border border-japhub-gray-medium/15 transition-colors duration-150',
            sectionLabel: 'text-sm font-medium uppercase tracking-wide text-japhub-gray-medium',
        },
        form: {
            control: 'w-full rounded-lg px-3 py-2 border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark placeholder:text-japhub-gray-medium transition-colors focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15',
            controlWithIcon: 'w-full rounded-lg border border-japhub-gray-medium/20 bg-white py-2 pr-3 text-sm text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15',
        },
    },
    /** Campos de formulário sem contorno fino (fundo + foco suave) */
    form: {
        control: 'w-full rounded-xl px-3 py-2.5 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70 focus:ring-offset-0',
        controlSm: 'w-full rounded-lg px-3 py-2 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70 focus:ring-offset-0',
        controlInline: 'flex-1 min-w-0 rounded-lg px-3 py-2 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70 focus:ring-offset-0',
    },
    // Bordas: evitar “caixa” com linha fina — preferir sombra/fundo; use strong só quando necessário
    border: {
        default: 'border-0',
        strong: 'border-2 border-zinc-300',
        radius: 'rounded-xl',
        radiusSmall: 'rounded-lg',
        radiusLarge: 'rounded-2xl',
    },
    // Animações
    animation: {
        transition: 'transition-[background-color,color,box-shadow,transform] duration-200',
        transitionSlow: 'transition-all duration-300',
        hover: 'hover:shadow-lg hover:scale-[1.02]',
    },
    /** Stats/resumo dentro de cards de abas */
    tabStats: {
        container: 'flex flex-wrap items-center pb-4 mb-6',
        item: 'flex items-center gap-2',
        value: 'font-bold text-zinc-900',
        label: 'text-zinc-600 font-medium',
        badge: 'inline-flex items-center justify-center w-5 h-5 rounded-full text-sm font-bold',
        separator: 'text-zinc-400',
    },
    /** Bloco único da Visão Geral (progresso, datas, resumo, escopo) */
    projectOverview: {
        eyebrow: 'text-sm font-semibold uppercase tracking-wider text-zinc-500',
        sectionDivider: 'pt-4 mt-2',
        dateCell: 'rounded-xl border-0 bg-zinc-100/90 px-3 py-2 min-h-[2.75rem] flex flex-col justify-center shadow-sm',
        dateLabel: 'text-sm font-medium text-zinc-500',
        dateValue: 'text-sm font-medium text-zinc-900 mt-0.5 tabular-nums',
        statGrid: 'grid grid-cols-2 lg:grid-cols-4 gap-2.5 w-full',
        statCard: 'flex items-center gap-2.5 rounded-xl border-0 bg-zinc-50 p-2.5 min-h-[3rem] shadow-sm hover:shadow-md transition-all duration-200',
        /** Como statCard, com alinhamento ao topo — métricas com título + valor + descrição (ex.: Treinamentos) */
        statCardStart: 'flex items-start gap-2.5 rounded-xl border-0 bg-zinc-50 px-3 py-3 shadow-sm hover:shadow-md transition-all duration-200',
        statIconWrap: 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
        statValue: 'text-base font-semibold tabular-nums text-zinc-900 leading-tight',
        statLabel: 'text-sm text-zinc-500 mt-0.5',
        emptyScope: 'rounded-xl border-0 bg-zinc-100/60 px-4 py-6 text-center shadow-inner shadow-zinc-950/5',
    },
    /**
     * Cartão + toolbar das abas internas do projeto (referência: Tarefas / ProjetoDetalhe).
     * Uma única barrinha: pills roláveis à esquerda; busca + trailing fixos à direita (com separador).
     */
    projectTab: {
        card: 'rounded-3xl bg-white p-6 lg:p-8 shadow-dashboard-container transition-all duration-200',
        toolbarWrap: 'isolate flex w-full min-w-0 items-center gap-2 pb-4',
        pillsScroll: 'relative z-0 min-h-10 min-w-0 flex-1 overflow-x-auto overflow-y-hidden [-webkit-overflow-scrolling:touch] -mx-1 px-1',
        pillsRow: 'flex min-h-10 w-max min-w-0 items-center gap-2',
        pill: 'flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg transition-[background-color,color,box-shadow,transform] duration-200 text-sm font-medium active:scale-[0.98] outline-none ring-0',
        pillActive: 'bg-zinc-900 text-white',
        pillInactive: 'bg-white border border-zinc-200 text-zinc-900 hover:border-zinc-300',
        /** @deprecated use trailCluster — mantido para compat se algum import externo referenciar */
        controlsRow: 'flex flex-col sm:flex-row items-stretch sm:items-center gap-2',
        trailCluster: 'flex shrink-0 flex-wrap items-center gap-2 border-l border-zinc-200/90 pl-2 sm:flex-nowrap sm:pl-3',
        trailClusterSolo: 'ml-auto flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap',
        searchWrap: 'relative w-[10rem] min-w-0 shrink-0 sm:w-44',
        /**
         * Campo de busca na toolbar (ícone à esquerda). Altura h-10 alinhada a `pill` / abas externas;
         * não combinar com `form.controlSm` (usa py-2 e pode “empurrar” o visual).
         */
        toolbarSearchInput: 'box-border h-10 min-h-10 w-full min-w-0 rounded-lg border-0 bg-zinc-100 pl-10 pr-3 py-0 text-sm font-medium leading-5 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70',
        iconBtn: 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-[background-color,color,transform] duration-200 hover:border-zinc-300 active:scale-[0.98] outline-none ring-0',
        iconBtnPrimary: 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-0 bg-zinc-900 text-white transition-[background-color,color,transform] duration-200 hover:bg-zinc-800 active:scale-[0.98] outline-none ring-0',
        viewSegment: 'flex h-10 items-stretch overflow-hidden rounded-xl border-0 bg-zinc-100 px-1',
        viewSegmentBtn: 'inline-flex h-full min-h-0 min-w-0 flex-1 items-center justify-center px-2.5 transition-[background-color,color,box-shadow,transform] duration-200 rounded-lg active:scale-[0.98] outline-none ring-0',
        viewSegmentBtnActive: 'bg-zinc-900 text-white',
        viewSegmentBtnIdle: 'text-zinc-600 hover:bg-zinc-200/60',
    },
};
