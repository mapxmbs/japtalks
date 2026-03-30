import { Search } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';

const PILLS_SCROLL_STYLE: React.CSSProperties = {
  scrollbarWidth: 'thin',
  scrollbarColor: '#d4d4d8 transparent',
};

export function ProjectTabCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={clsx(DesignTokens.projectTab.card, className)}>{children}</div>;
}

/**
 * Toolbar padronizada (linha de pills opcional + busca opcional + ações à direita).
 * Mesmo padrão visual da aba Tarefas.
 */
export function ProjectTabToolbar({
  topRow,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  searchAriaLabel,
  trailing,
}: {
  topRow?: React.ReactNode;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchAriaLabel?: string;
  trailing?: React.ReactNode;
}) {
  const pt = DesignTokens.projectTab;
  const hasSearch =
    searchPlaceholder != null && onSearchChange != null && searchValue != null;
  const hasTop = topRow != null && topRow !== false;
  const hasTrail = hasSearch || Boolean(trailing);

  return (
    <div className={pt.toolbarWrap} role="toolbar">
      {hasTop && (
        <div className={pt.pillsScroll} style={PILLS_SCROLL_STYLE}>
          <div className={pt.pillsRow}>{topRow}</div>
        </div>
      )}
      {hasTrail && (
        <div
          className={clsx(
            hasTop ? pt.trailCluster : pt.trailClusterSolo,
            !hasSearch && trailing && 'justify-end'
          )}
        >
          {hasSearch && (
            <div className={pt.searchWrap}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                className={clsx(DesignTokens.form.controlSm, 'h-10 w-full min-w-0 pl-10 pr-3 text-sm')}
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label={searchAriaLabel ?? searchPlaceholder}
              />
            </div>
          )}
          {trailing ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">{trailing}</div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function projectTabPillClass(active: boolean) {
  const pt = DesignTokens.projectTab;
  return clsx(pt.pill, active ? pt.pillActive : pt.pillInactive);
}
