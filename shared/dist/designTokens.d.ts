/**
 * Design tokens JAPHub — classes Tailwind partilhadas entre apps (JapStation, etc.)
 */
export declare const DesignTokens: {
    readonly typography: {
        readonly sidebarHeaderTitle: "font-sans text-2xl font-bold tracking-tight leading-none";
        readonly mainHeaderTitle: "font-sans text-2xl font-bold tracking-tight leading-none";
        readonly pageTitle: "font-sans text-xl font-bold text-zinc-900";
        readonly sectionTitle: "font-sans text-xl font-semibold text-zinc-900";
        readonly modalTitle: "font-sans text-xl font-bold text-zinc-900";
        readonly cardTitle: "font-sans text-xl font-semibold text-zinc-900";
        readonly sidebarHeaderSubtitle: "font-sans text-sm font-semibold uppercase tracking-widest";
        readonly mainHeaderSubtitle: "font-sans text-sm font-semibold uppercase tracking-widest";
        readonly pageSubtitle: "font-sans text-sm font-semibold text-zinc-600";
        readonly sectionSubtitle: "font-sans text-sm font-semibold text-zinc-600 uppercase tracking-wide";
        readonly cardSubtitle: "font-sans text-sm text-zinc-600";
        readonly body: "font-sans text-base text-zinc-900";
        readonly bodySecondary: "font-sans text-base text-zinc-600";
        readonly bodySmall: "font-sans text-sm text-zinc-600";
        /**
         * Texto legível sobre fundo escuro (`bg-zinc-900`, `DesignTokens.bg.dark`).
         * Usar em badges, tooltips e botões escuros — `!text-white` evita que `bodySmall` (`text-zinc-600`)
         * ganhe a especificidade no mesmo elemento e deixe o texto ilegível.
         */
        readonly onDarkSurface: "font-sans text-sm font-medium !text-white";
        readonly label: "font-sans text-sm font-medium text-zinc-700";
        readonly value: "font-sans text-2xl font-bold text-zinc-900";
        readonly valueSmall: "font-sans text-xl font-semibold text-zinc-900";
    };
    readonly card: {
        readonly base: "bg-white rounded-xl border-0 shadow-card transition-all duration-200";
        readonly padding: "p-6";
        readonly paddingSmall: "p-4";
        readonly paddingLarge: "p-8";
        readonly hover: "hover:shadow-card-hover hover:bg-zinc-50";
        readonly container: "bg-white rounded-2xl border-0 shadow-card-strong p-6";
        readonly containerLarge: "bg-white rounded-2xl border-0 shadow-dashboard-container p-8";
    };
    readonly button: {
        readonly primary: "inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-base font-medium hover:bg-zinc-800 hover:text-white transition-colors shadow-sm";
        readonly secondary: "inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-4 py-2.5 rounded-xl border-0 bg-zinc-100 text-zinc-800 text-base font-medium hover:bg-zinc-200/80 transition-colors shadow-sm";
        readonly ghost: "inline-flex items-center justify-center gap-2 min-h-[2.75rem] px-3 py-2 rounded-lg text-zinc-600 text-base font-medium hover:bg-zinc-100 hover:text-zinc-900 transition-colors";
        readonly danger: "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-base font-medium hover:bg-red-700 hover:text-white transition-colors shadow-sm";
        readonly icon: "p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors";
        readonly active: "bg-zinc-900 !text-white hover:bg-zinc-800 hover:!text-white";
        readonly activeSecondary: "bg-zinc-800 !text-white hover:bg-zinc-700 hover:!text-white";
    };
    /**
     * Pilha de z-index (sidebars ~40, modais/portais acima — evita conflito com drawer mobile).
     * Ver também `hub-layout.css` (--japhub-z-*).
     */
    readonly layer: {
        readonly sidebarBackdrop: "z-[30]";
        readonly sidebar: "z-[40]";
        readonly sidebarFloatingToggle: "z-[45]";
        readonly dropdown: "z-[60]";
        /** Loading full-screen — abaixo de modais para diálogos poderem sobrepor */
        readonly loadingOverlay: "z-[180]";
        readonly modalBackdrop: "z-[220]";
        readonly modalContent: "z-[221]";
        readonly toast: "z-[340]";
    };
    readonly modal: {
        readonly overlay: "fixed inset-0 bg-black/50 backdrop-blur-sm z-[220] flex items-center justify-center p-4 sm:p-6";
        readonly container: "bg-white rounded-2xl shadow-2xl border-0 ring-0 w-full max-w-4xl max-h-[90dvh] overflow-y-auto overflow-x-hidden flex flex-col relative z-[221]";
        readonly header: "px-6 py-4 bg-zinc-50/80";
        readonly body: "px-6 py-6 overflow-y-auto flex-1 min-h-0 min-w-0 w-full";
        readonly footer: "px-6 py-4 bg-zinc-50/60 flex items-center justify-end gap-3 border-0";
    };
    readonly spacing: {
        readonly section: "space-y-6";
        readonly sectionLarge: "space-y-8";
        readonly gap: "gap-4";
        readonly gapSmall: "gap-2";
        readonly gapLarge: "gap-6";
        readonly pxSmall: "px-2";
        readonly px: "px-3";
        readonly pxMedium: "px-4";
        readonly pxLarge: "px-5";
        readonly pxXLarge: "px-6";
        readonly pySmall: "py-1";
        readonly py: "py-2";
        readonly pyMedium: "py-2.5";
        readonly pyLarge: "py-3";
        readonly pyXLarge: "py-4";
        readonly pSmall: "p-2";
        readonly p: "p-3";
        readonly pMedium: "p-4";
        readonly pLarge: "p-6";
        readonly pXLarge: "p-8";
    };
    readonly text: {
        readonly primary: "text-zinc-900";
        readonly secondary: "text-zinc-600";
        readonly tertiary: "text-zinc-500";
        readonly muted: "text-zinc-400";
        readonly white: "text-white";
        readonly success: "text-emerald-600";
        readonly warning: "text-amber-600";
        readonly error: "text-red-600";
    };
    readonly bg: {
        readonly primary: "bg-white";
        readonly secondary: "bg-zinc-50";
        readonly tertiary: "bg-zinc-100";
        readonly dark: "bg-zinc-900";
    };
    /** Variantes com paleta JAPHub (japhub-gray-dark, japhub-gray-medium, etc.) — apps com tailwind japhub */
    readonly japhub: {
        readonly text: {
            readonly primary: "text-japhub-gray-dark";
            readonly secondary: "text-japhub-gray-medium";
            readonly muted: "text-japhub-gray-medium";
        };
        readonly bg: {
            readonly dark: "bg-japhub-gray-dark";
            readonly light: "bg-japhub-gray-light";
        };
        readonly button: {
            readonly primary: "inline-flex items-center justify-center gap-2 min-h-[2.5rem] px-4 py-2 rounded-lg bg-japhub-gray-dark text-white text-sm font-medium hover:bg-japhub-gray-dark/90 transition-colors";
            readonly secondary: "inline-flex items-center justify-center gap-2 min-h-[2.5rem] px-4 py-2 rounded-lg border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark text-sm font-medium hover:bg-japhub-gray-light/50 transition-colors";
            /** Cancelar / secundário sem borda — modais e toolbars */
            readonly ghost: "inline-flex items-center justify-center gap-2 min-h-[2.5rem] px-4 py-2 rounded-lg text-sm font-medium text-zinc-600 hover:bg-zinc-100 transition-colors";
            /** Primário compacto (linhas de ação, chips) */
            readonly primarySm: "inline-flex items-center justify-center gap-1.5 min-h-[2rem] px-3 py-1.5 rounded-lg bg-japhub-gray-dark text-white text-xs font-semibold hover:bg-japhub-gray-dark/90 transition-colors disabled:opacity-40";
            /** Ghost compacto (Cancelar em formulários inline) */
            readonly ghostSm: "inline-flex items-center justify-center gap-1.5 min-h-[2rem] px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 transition-colors";
        };
        readonly card: {
            readonly base: "bg-white rounded-xl border-0 shadow-card transition-all duration-200";
            readonly baseBordered: "bg-white rounded-xl border border-japhub-gray-medium/15 transition-colors duration-150";
            readonly sectionLabel: "text-sm font-medium uppercase tracking-wide text-japhub-gray-medium";
        };
        readonly form: {
            readonly control: "w-full rounded-lg px-3 py-2 border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark placeholder:text-japhub-gray-medium transition-colors focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15";
            readonly controlWithIcon: "w-full rounded-lg border border-japhub-gray-medium/20 bg-white py-2 pr-3 text-sm text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15";
        };
    };
    /** Campos de formulário sem contorno fino (fundo + foco suave) */
    readonly form: {
        readonly control: "w-full rounded-xl px-3 py-2.5 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70 focus:ring-offset-0";
        readonly controlSm: "w-full rounded-lg px-3 py-2 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70 focus:ring-offset-0";
        readonly controlInline: "flex-1 min-w-0 rounded-lg px-3 py-2 border-0 bg-zinc-100 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70 focus:ring-offset-0";
    };
    readonly border: {
        readonly default: "border-0";
        readonly strong: "border-2 border-zinc-300";
        readonly radius: "rounded-xl";
        readonly radiusSmall: "rounded-lg";
        readonly radiusLarge: "rounded-2xl";
    };
    readonly animation: {
        readonly transition: "transition-[background-color,color,box-shadow,transform] duration-200";
        readonly transitionSlow: "transition-all duration-300";
        readonly hover: "hover:shadow-lg hover:scale-[1.02]";
    };
    /** Stats/resumo dentro de cards de abas */
    readonly tabStats: {
        readonly container: "flex flex-wrap items-center pb-4 mb-6";
        readonly item: "flex items-center gap-2";
        readonly value: "font-bold text-zinc-900";
        readonly label: "text-zinc-600 font-medium";
        readonly badge: "inline-flex items-center justify-center w-5 h-5 rounded-full text-sm font-bold";
        readonly separator: "text-zinc-400";
    };
    /** Bloco único da Visão Geral (progresso, datas, resumo, escopo) */
    readonly projectOverview: {
        readonly eyebrow: "text-sm font-semibold uppercase tracking-wider text-zinc-500";
        readonly sectionDivider: "pt-4 mt-2";
        readonly dateCell: "rounded-xl border-0 bg-zinc-100/90 px-3 py-2 min-h-[2.75rem] flex flex-col justify-center shadow-sm";
        readonly dateLabel: "text-sm font-medium text-zinc-500";
        readonly dateValue: "text-sm font-medium text-zinc-900 mt-0.5 tabular-nums";
        readonly statGrid: "grid grid-cols-2 lg:grid-cols-4 gap-2.5 w-full";
        readonly statCard: "flex items-center gap-2.5 rounded-xl border-0 bg-zinc-50 p-2.5 min-h-[3rem] shadow-sm hover:shadow-md transition-all duration-200";
        /** Como statCard, com alinhamento ao topo — métricas com título + valor + descrição (ex.: Treinamentos) */
        readonly statCardStart: "flex items-start gap-2.5 rounded-xl border-0 bg-zinc-50 px-3 py-3 shadow-sm hover:shadow-md transition-all duration-200";
        readonly statIconWrap: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg";
        readonly statValue: "text-base font-semibold tabular-nums text-zinc-900 leading-tight";
        readonly statLabel: "text-sm text-zinc-500 mt-0.5";
        readonly emptyScope: "rounded-xl border-0 bg-zinc-100/60 px-4 py-6 text-center shadow-inner shadow-zinc-950/5";
    };
    /**
     * Cartão + toolbar das abas internas do projeto (referência: Tarefas / ProjetoDetalhe).
     * Uma única barrinha: pills roláveis à esquerda; busca + trailing fixos à direita (com separador).
     */
    readonly projectTab: {
        readonly card: "rounded-3xl bg-white p-6 lg:p-8 shadow-dashboard-container transition-all duration-200";
        readonly toolbarWrap: "isolate flex w-full min-w-0 items-center gap-2 pb-4";
        readonly pillsScroll: "relative z-0 min-h-10 min-w-0 flex-1 overflow-x-auto overflow-y-hidden [-webkit-overflow-scrolling:touch] -mx-1 px-1";
        readonly pillsRow: "flex min-h-10 w-max min-w-0 items-center gap-2";
        readonly pill: "flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg transition-[background-color,color,box-shadow,transform] duration-200 text-sm font-medium active:scale-[0.98] outline-none ring-0";
        readonly pillActive: "bg-zinc-900 text-white";
        readonly pillInactive: "bg-white border border-zinc-200 text-zinc-900 hover:border-zinc-300";
        /** @deprecated use trailCluster — mantido para compat se algum import externo referenciar */
        readonly controlsRow: "flex flex-col sm:flex-row items-stretch sm:items-center gap-2";
        readonly trailCluster: "flex shrink-0 flex-wrap items-center gap-2 border-l border-zinc-200/90 pl-2 sm:flex-nowrap sm:pl-3";
        readonly trailClusterSolo: "ml-auto flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap";
        readonly searchWrap: "relative w-[10rem] min-w-0 shrink-0 sm:w-44";
        /**
         * Campo de busca na toolbar (ícone à esquerda). Altura h-10 alinhada a `pill` / abas externas;
         * não combinar com `form.controlSm` (usa py-2 e pode “empurrar” o visual).
         */
        readonly toolbarSearchInput: "box-border h-10 min-h-10 w-full min-w-0 rounded-lg border-0 bg-zinc-100 pl-10 pr-3 py-0 text-sm font-medium leading-5 text-zinc-900 placeholder:text-zinc-400 shadow-none transition-colors focus:border-0 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70";
        readonly iconBtn: "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-[background-color,color,transform] duration-200 hover:border-zinc-300 active:scale-[0.98] outline-none ring-0";
        readonly iconBtnPrimary: "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-0 bg-zinc-900 text-white transition-[background-color,color,transform] duration-200 hover:bg-zinc-800 active:scale-[0.98] outline-none ring-0";
        readonly viewSegment: "flex h-10 items-stretch overflow-hidden rounded-xl border-0 bg-zinc-100 px-1";
        readonly viewSegmentBtn: "inline-flex h-full min-h-0 min-w-0 flex-1 items-center justify-center px-2.5 transition-[background-color,color,box-shadow,transform] duration-200 rounded-lg active:scale-[0.98] outline-none ring-0";
        readonly viewSegmentBtnActive: "bg-zinc-900 text-white";
        readonly viewSegmentBtnIdle: "text-zinc-600 hover:bg-zinc-200/60";
    };
};
//# sourceMappingURL=designTokens.d.ts.map