import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

/**
 * Shell visual único das páginas JAPPay.
 */
export const jappayPageRoot = clsx(
  'min-w-0 space-y-4 animate-fade-in antialiased',
  DesignTokens.typography.body,
  'text-japhub-gray-dark',
);

/** Grade de métricas (3 colunas) */
export const jappayMetricGrid3 = 'grid items-stretch gap-3 sm:grid-cols-3';

/** Grade de métricas (4 colunas) */
export const jappayMetricGrid4 = 'grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4';

/** Classe do cartão de métrica */
export const jappayMetricCardClass = 'h-full flex flex-col';

/** Ícones da toolbar */
export const jappayToolbarIconClass = 'h-4 w-4 flex-shrink-0 text-japhub-gray-dark';

/** Avisos / permissões */
export const jappayNotice = clsx(
  'flex items-center gap-2 rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/60 px-3 py-2',
  'text-sm text-japhub-gray-dark',
);

/** Faixa de filtros ativos + bulk (tabela) */
export const jappayFilterStrip = clsx(
  'rounded-lg border border-japhub-gray-medium/15 bg-white p-3 md:p-4',
  DesignTokens.animation.transition,
);

/** Cartão de superfície (agrupador) */
export const jappaySurfaceCard = clsx(
  'overflow-hidden rounded-xl border border-japhub-gray-medium/15 bg-white',
  DesignTokens.animation.transition,
);

/** Cabeçalho de agrupador */
export const jappaySurfaceCardHeader = 'border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40';

/** Pilha de cards na lista */
export const jappayCardStack = 'flex flex-col gap-2';

/** Shell base dos itens de lista */
export const jappayPayListItemOuter = clsx(
  'overflow-hidden rounded-xl border border-japhub-gray-medium/15 bg-white',
  DesignTokens.animation.transition,
);

/** Agrupador de 1.º nível (mês) */
export const jappayPayListGroupRoot = clsx(
  jappayPayListItemOuter,
  'border-l-2 border-l-japhub-gray-medium/40',
);

/** Coluna da lista: banner + pilha + paginação */
export const jappayListBlock = 'flex min-w-0 flex-col gap-2';

/** Barra secundária (ordenação, limpar filtros) */
export const jappaySecondaryBar = clsx(
  'flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-japhub-gray-medium/10 bg-white px-3 py-2',
);

/** Cabeçalho de agrupador — padding */
export const jappaySurfaceHeaderPadding = 'px-4 py-3';

/** Corpo do agrupador */
export const jappaySurfaceBodyPadding = 'px-4 pb-4 pt-3';

/** Linha dentro de agrupador (assinatura, despesa) */
export const jappayNestedListRow = clsx(
  'rounded-lg border border-japhub-gray-medium/12 bg-white p-3',
  DesignTokens.animation.transition,
  'hover:border-japhub-gray-medium/25 hover:bg-japhub-gray-light/30',
);

/** Blocos empilhados (meses) */
export const jappayStackLoose = 'flex flex-col gap-4';

// --- Despesas de cartão ---

/** Corpo abaixo do cabeçalho do mês */
export const jappayCardExpenseMonthBody = 'px-4 pb-4 pt-3';

/** Pilha de faturas */
export const jappayCardExpenseInvoiceStack = 'flex flex-col gap-2';

/** Cartão de fatura */
export const jappayCardExpenseInvoiceShell = clsx(
  jappayPayListItemOuter,
  'border-l-2 border-l-japhub-gray-dark/30',
);

/** Cabeçalho da fatura */
export const jappayCardExpenseInvoiceHeader = 'border-b border-japhub-gray-medium/8 px-4 py-3';

/** Área de despesas */
export const jappayCardExpenseListArea = 'border-t border-japhub-gray-medium/8 bg-japhub-gray-light/30 px-4 py-3';

/** Título de secção dentro da fatura */
export const jappayCardExpenseSectionLabel = 'text-sm font-medium uppercase tracking-wide text-japhub-gray-medium';

/** Pilha de linhas de despesa */
export const jappayCardExpenseRowStack = clsx(jappayCardStack);

/** Linha de despesa */
export const jappayCardExpenseRow = clsx(
  'rounded-lg border border-japhub-gray-medium/12 bg-white p-3',
  DesignTokens.animation.transition,
  'hover:border-japhub-gray-medium/25 hover:bg-japhub-gray-light/30',
);

/** Ícone em caixa */
export const jappayIconTile = clsx(
  'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light/80 text-japhub-gray-medium',
);

/** Selects compactos — h-10 alinhado a pills e iconBtn da toolbar */
export const jappaySelect = clsx(
  'h-10 rounded-lg border border-japhub-gray-medium/20 bg-white px-2.5 text-sm',
  'text-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15',
);

/** Loading de página inteira */
export const jappayFullPageLoading = clsx(
  'flex min-h-[400px] flex-col items-center justify-center animate-fade-in antialiased',
  'text-sm text-japhub-gray-medium',
);

/** Tiles de estatística (legado — usar MetricCard) */
export const jappayStatTile = {
  base: clsx(
    'flex flex-col justify-center rounded-xl border border-japhub-gray-medium/15 bg-white p-4',
    DesignTokens.animation.transition,
    'hover:bg-japhub-gray-light/20',
  ),
  accent: clsx(
    'flex flex-col justify-center rounded-xl border border-japhub-gray-medium/15 bg-japhub-gray-light/40 p-4',
    DesignTokens.animation.transition,
    'hover:bg-japhub-gray-light/60',
  ),
  success: clsx(
    'flex flex-col justify-center rounded-xl border border-japhub-gray-medium/15 bg-white p-4',
    DesignTokens.animation.transition,
    'hover:bg-japhub-gray-light/20',
  ),
} as const;

type LoadingBannerProps = {
  message?: string;
  compact?: boolean;
};

export function JappayListLoadingBanner({ message, compact }: LoadingBannerProps) {
  const label = message ?? (compact ? 'Atualizando…' : 'Atualizando lista…');
  if (compact) {
    return (
      <div className="flex items-center justify-center py-2 text-sm text-japhub-gray-medium">
        <span
          className="mr-2 inline-flex h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-japhub-gray-medium/25 border-t-japhub-gray-dark"
          aria-hidden
        />
        {label}
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center gap-2 rounded-lg border border-japhub-gray-medium/10 bg-japhub-gray-light/40 px-4 py-2.5 text-sm text-japhub-gray-medium">
      <span
        className="inline-flex h-4 w-4 animate-spin rounded-full border-[1.5px] border-japhub-gray-medium/25 border-t-japhub-gray-dark"
        aria-hidden
      />
      {label}
    </div>
  );
}
