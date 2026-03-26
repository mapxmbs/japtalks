import clsx from 'clsx';
import { DesignTokens } from '../../designTokens';

/** Rótulo de secção acima da lista de navegação (ex.: JAPForm, Admin). */
export function hubSidebarNavSectionLabelClass(_collapsed?: boolean): string {
  return clsx(
    DesignTokens.spacing.px,
    'pt-4 pb-1',
    DesignTokens.typography.bodySmall,
    'font-medium text-white/60 uppercase tracking-wider',
  );
}

/** Item de navegação na sidebar escura — alinhado ao JapStation. */
export function hubSidebarNavItemClass(opts: { collapsed: boolean; active: boolean }): string {
  const { collapsed, active } = opts;
  return clsx(
    'relative flex min-h-[40px] w-full items-center',
    DesignTokens.border.radius,
    'text-base font-medium',
    DesignTokens.animation.transition,
    DesignTokens.spacing.pyMedium,
    'focus:outline-none focus-visible:outline-none',
    collapsed
      ? clsx(DesignTokens.spacing.px, 'justify-center')
      : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall),
    active
      ? clsx('bg-white/20', DesignTokens.text.white)
      : clsx('text-white/90 hover:bg-white/10', DesignTokens.text.white),
  );
}
