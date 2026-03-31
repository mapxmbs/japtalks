import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

/**
 * Shell visual único das páginas JAPPay — tipografia, cor de texto marca e entrada.
 */
export const jappayPageRoot = clsx(
  'min-w-0 space-y-5 animate-fade-in antialiased',
  DesignTokens.typography.body,
  'text-japhub-gray-dark',
);

/** Grade de métricas (3 colunas em desktop) — altura uniforme */
export const jappayMetricGrid3 = 'grid items-stretch gap-3 sm:grid-cols-3 sm:gap-3';

/** Grade de métricas (4 colunas em desktop) — altura uniforme */
export const jappayMetricGrid4 = 'grid items-stretch gap-3 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4';

/** Cartão de métrica nas telas JAPPay: preenche célula da grelha com altura mínima igual */
export const jappayMetricCardClass = 'h-full min-h-[148px] flex flex-col';

/** Ícones nos botões da toolbar (filtro, relatório, etc.) */
export const jappayToolbarIconClass = 'h-4 w-4 flex-shrink-0 text-japhub-gray-dark';

/** Avisos / permissões limitadas */
export const jappayNotice = clsx(
  'flex items-center gap-2 rounded-2xl border border-japhub-gray-medium/25 bg-japhub-gray-light/90 px-3 py-2.5',
  DesignTokens.typography.bodySmall,
  'text-japhub-gray-dark',
);

/** Faixa de filtros ativos + bulk (tabela) */
export const jappayFilterStrip = clsx(
  'rounded-2xl border border-japhub-gray-medium/25 bg-white p-3 shadow-[0_1px_4px_rgba(32,33,33,0.06)] md:p-4',
  DesignTokens.animation.transition,
);

/** Cartão de superfície (agrupador mês/cartão em despesas e assinaturas) */
export const jappaySurfaceCard = clsx(
  'overflow-hidden rounded-2xl border border-japhub-gray-medium/20 bg-white shadow-[0_1px_4px_rgba(32,33,33,0.06)]',
  DesignTokens.animation.transition,
);

/** Cabeçalho interno de agrupador (gradiente leve JAPHub) */
export const jappaySurfaceCardHeader = clsx(
  'border-b border-japhub-gray-medium/15 bg-gradient-to-r from-japhub-gray-light/90 to-white',
);

/** Pilha de cards na lista */
export const jappayCardStack = 'flex flex-col gap-2';

/**
 * Shell base dos itens de lista JAPPay — mesma família visual de `PaymentRequestCard`
 * (anel fino + sombra, sem borda completa).
 */
export const jappayPayListItemOuter = clsx(
  'overflow-hidden rounded-2xl bg-white shadow-[0_1px_4px_rgba(32,33,33,0.06)] ring-1 ring-japhub-gray-medium/12',
  DesignTokens.animation.transition,
);

/** Agrupador de 1.º nível (ex.: mês em despesas de cartão) — traço lateral neutro */
export const jappayPayListGroupRoot = clsx(
  jappayPayListItemOuter,
  'border-l-[3px] border-l-japhub-gray-medium',
);

/**
 * Coluna da lista: banner de loading + pilha + paginação com espaçamento fixo entre si.
 * Use dentro do `JappayPageScaffold` como único `children` quando a lista está ativa.
 */
export const jappayListBlock = 'flex min-w-0 flex-col gap-3';

/** Barra abaixo das métricas (ordenar, limpar filtros, chips) */
export const jappaySecondaryBar = clsx(
  'flex min-w-0 flex-wrap items-center gap-2 rounded-2xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 shadow-[0_1px_3px_rgba(32,33,33,0.04)]',
);

/** Cabeçalho de cartão agrupador (assinaturas, etc.) — sempre px-4 py-4 */
export const jappaySurfaceHeaderPadding = 'px-4 py-4';

/** Corpo interno do agrupador (lista de itens) */
export const jappaySurfaceBodyPadding = 'px-4 pb-4';

/** Linha dentro de um agrupador (ex.: uma assinatura) — alinhado às linhas de despesa */
export const jappayNestedListRow = clsx(
  'rounded-xl border border-japhub-gray-medium/20 bg-white p-4 shadow-sm',
  DesignTokens.animation.transition,
  'hover:border-japhub-gray-medium/35 hover:shadow-md',
);

/** Blocos empilhados (ex.: meses em despesas de cartão) — mesmo ritmo vertical da página */
export const jappayStackLoose = 'flex flex-col gap-5';

// --- Despesas de cartão (hierarquia mês → fatura → linhas) ---

/** Corpo abaixo do cabeçalho do mês (sem “mt” duplicado) */
export const jappayCardExpenseMonthBody = 'px-4 pb-4';

/** Pilha de faturas dentro do mês */
export const jappayCardExpenseInvoiceStack = 'flex flex-col gap-3';

/** Cartão de fatura (nível intermediário) — alinhado ao shell da lista + traço info */
export const jappayCardExpenseInvoiceShell = clsx(
  jappayPayListItemOuter,
  'border-l-[3px] border-l-info-500',
);

/** Cabeçalho da fatura (cartão / vencimento / total) */
export const jappayCardExpenseInvoiceHeader = clsx(
  'border-b border-japhub-gray-medium/10 px-4 py-4',
);

/** Área listagem de despesas (fundo suave) */
export const jappayCardExpenseListArea = 'border-t border-japhub-gray-medium/10 bg-japhub-gray-light/50 px-4 py-4';

/** Título de secção dentro da fatura (ex.: “Despesas da fatura”) */
export const jappayCardExpenseSectionLabel = clsx(
  DesignTokens.typography.bodySmall,
  'font-semibold uppercase tracking-wide text-japhub-gray-medium',
);

/** Pilha de linhas de despesa */
export const jappayCardExpenseRowStack = clsx(jappayCardStack);

/** Uma linha de despesa */
export const jappayCardExpenseRow = clsx(
  'rounded-xl border border-japhub-gray-medium/20 bg-white p-4 shadow-sm',
  DesignTokens.animation.transition,
  'hover:border-japhub-gray-medium/35 hover:shadow-md',
);

/** Ícone em caixa (alinhado às métricas / solicitações) */
export const jappayIconTile = clsx(
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-japhub-gray-light text-japhub-gray-dark',
);

/** Selects compactos (toolbar / filtros secundários) */
export const jappaySelect = clsx(
  'rounded-xl border border-japhub-gray-medium/35 bg-white px-3 py-1.5',
  DesignTokens.typography.bodySmall,
  'text-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/15 focus-visible:ring-offset-1',
);

/** Estado de carregamento inicial de página (ex.: assinaturas) */
export const jappayFullPageLoading = clsx(
  'flex min-h-[400px] flex-col items-center justify-center animate-fade-in antialiased',
  DesignTokens.typography.body,
  'text-japhub-gray-dark',
);

/** Mini cartões de estatística (assinaturas, resumos) */
export const jappayStatTile = {
  base: clsx(
    'flex min-h-[148px] flex-col justify-center rounded-2xl border border-japhub-gray-medium/25 bg-white p-4 shadow-[0_1px_4px_rgba(32,33,33,0.06)]',
    DesignTokens.animation.transition,
    'hover:border-japhub-gray-medium/40 hover:shadow-md',
  ),
  accent: clsx(
    'flex min-h-[148px] flex-col justify-center rounded-2xl border border-info-200/80 bg-gradient-to-br from-info-50/80 to-japhub-gray-light/90 p-4 shadow-[0_1px_4px_rgba(32,33,33,0.06)]',
    DesignTokens.animation.transition,
    'hover:border-info-300/90 hover:shadow-md',
  ),
  success: clsx(
    'flex min-h-[148px] flex-col justify-center rounded-2xl border border-success-200/80 bg-success-50/35 p-4 shadow-[0_1px_4px_rgba(32,33,33,0.06)]',
    DesignTokens.animation.transition,
    'hover:border-success-300/80 hover:shadow-md',
  ),
} as const;

type LoadingBannerProps = {
  message?: string;
  /** Lista densa (ex.: solicitações em cards) */
  compact?: boolean;
};

export function JappayListLoadingBanner({ message, compact }: LoadingBannerProps) {
  const label = message ?? (compact ? 'Atualizando…' : 'Atualizando lista…');
  if (compact) {
    return (
      <div
        className={clsx(
          'flex items-center justify-center py-2.5',
          DesignTokens.typography.bodySmall,
          'text-japhub-gray-medium',
        )}
      >
        <span
          className="mr-2 inline-flex h-4 w-4 animate-spin rounded-full border-2 border-japhub-gray-medium/30 border-t-japhub-gray-dark"
          aria-hidden
        />
        {label}
      </div>
    );
  }
  return (
    <div
      className={clsx(
        'flex items-center justify-center gap-3 rounded-2xl border border-japhub-gray-medium/25 bg-japhub-gray-light/90 px-4 py-3',
        DesignTokens.typography.bodySmall,
        'text-japhub-gray-medium',
      )}
    >
      <span
        className="inline-flex h-5 w-5 animate-spin rounded-full border-2 border-japhub-gray-medium/30 border-t-japhub-gray-dark"
        aria-hidden
      />
      {label}
    </div>
  );
}
