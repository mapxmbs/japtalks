import clsx from 'clsx';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { DesignTokens } from '../../designTokens';

export interface HubShellSidebarFooterProps {
  collapsed: boolean;
  showBackButton?: boolean;
  onBack?: () => void;
  onToggleCollapsed: () => void;
}

/** Rodapé da sidebar escura: Voltar (opcional) + Recolher — alinhado ao JapStation. */
export function HubShellSidebarFooter({
  collapsed,
  showBackButton = false,
  onBack,
  onToggleCollapsed,
}: HubShellSidebarFooterProps) {
  return (
    <div
      className={clsx(
        'flex-shrink-0 space-y-0.5 border-t border-white/10',
        DesignTokens.spacing.py,
        DesignTokens.spacing.pxSmall,
      )}
    >
      {showBackButton && onBack ? (
        <button
          type="button"
          onClick={onBack}
          className={clsx(
            'flex w-full items-center',
            DesignTokens.border.radius,
            'text-base font-medium text-white/85 hover:bg-white/10',
            DesignTokens.text.white,
            DesignTokens.animation.transition,
            DesignTokens.spacing.pyMedium,
            'focus:outline-none focus-visible:outline-none',
            collapsed
              ? clsx(DesignTokens.spacing.px, 'justify-center')
              : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall),
          )}
          title={collapsed ? 'Voltar' : undefined}
          style={{ minHeight: '40px' }}
        >
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/20">
            <ArrowLeft className="h-5 w-5" strokeWidth={2} />
          </div>
          {!collapsed ? <span className="truncate">Voltar</span> : null}
        </button>
      ) : null}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
        className={clsx(
          'flex w-full items-center',
          DesignTokens.border.radius,
          'text-base font-medium text-white/70 hover:bg-white/10',
          DesignTokens.text.white,
          DesignTokens.animation.transition,
          DesignTokens.spacing.pyMedium,
          'focus:outline-none focus-visible:outline-none',
          collapsed
            ? clsx(DesignTokens.spacing.px, 'justify-center')
            : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall),
        )}
        style={{ minHeight: '40px' }}
      >
        <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/20">
          {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </div>
        {!collapsed ? <span>Recolher</span> : null}
      </button>
    </div>
  );
}
