import clsx from 'clsx';
import { LayoutGrid } from 'lucide-react';
import { DesignTokens } from '../../designTokens';

export interface HubSidebarBrandPanelProps {
  collapsed: boolean;
  brandLogoSrc: string;
  brandLogoAlt: string;
  title: string;
  /** Omitir ou vazio = sem linha de subtítulo (sidebar mais limpa). */
  subtitle?: string;
  onReturnToApps: () => void;
  hideReturnToApps?: boolean;
  sidebarBg?: string;
}

/**
 * Topo da sidebar — **markup espelhado** de `japstation-app/.../Sidebar.tsx` (triângulo, absolutos, altura 160px).
 */
export function HubSidebarBrandPanel({
  collapsed,
  brandLogoSrc,
  brandLogoAlt,
  title,
  subtitle,
  onReturnToApps,
  hideReturnToApps = false,
  sidebarBg = '#202121',
}: HubSidebarBrandPanelProps) {
  return (
    <div
      className={clsx(
        'relative flex-shrink-0 border-b border-white/10',
        collapsed ? DesignTokens.spacing.px : DesignTokens.spacing.pxLarge,
      )}
      style={{
        /* Mínimo 172px: evita o botão "Todos os Apps" sobrepor o bloco do logo quando --header-height é baixo (ex.: 128px). */
        height: 'max(172px, var(--header-height, var(--sidebar-brand-height, 160px)))',
      }}
    >
      <div
        className="pointer-events-none absolute right-0 z-[100]"
        style={{
          /* Centro vertical da faixa do topbar (HubMainHeaderShell = 96px), alinhado ao JapStation. */
          top: 'calc(var(--hub-topbar-strip-height, 96px) / 2)',
          transform: 'translateX(100%) translateY(-50%)',
        }}
      >
        <div
          className="h-0 w-0"
          style={{
            borderTop: '24px solid transparent',
            borderBottom: '24px solid transparent',
            borderLeft: `24px solid ${sidebarBg}`,
            filter: 'drop-shadow(4px 0 6px rgba(0,0,0,0.18))',
          }}
          aria-hidden
        />
      </div>

      <div
        className={clsx('relative z-[1] flex items-start', DesignTokens.spacing.gapSmall)}
        style={{
          position: 'absolute',
          top: '1.75rem',
          left: collapsed ? '50%' : '1.25rem',
          transform: collapsed ? 'translateX(-50%)' : 'none',
          width: collapsed ? 'auto' : 'calc(100% - 2.5rem)',
        }}
      >
        <div
          className={clsx(
            'flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden bg-white/10 p-1.5',
            DesignTokens.border.radiusSmall,
          )}
        >
          <img
            src={brandLogoSrc}
            alt={brandLogoAlt}
            className="h-full w-full object-contain object-center"
          />
        </div>
        {!collapsed && (
          <div
            className="min-w-0 flex-1"
            style={{
              whiteSpace: 'nowrap',
              opacity: collapsed ? 0 : 1,
              transition: 'opacity 0ms',
            }}
          >
            <h1 className={clsx('truncate', DesignTokens.typography.sidebarHeaderTitle, DesignTokens.text.white)}>
              {title}
            </h1>
            {subtitle?.trim() ? (
              <p className={clsx(DesignTokens.typography.sidebarHeaderSubtitle, 'mt-0.5 text-white/70')}>
                {subtitle}
              </p>
            ) : null}
          </div>
        )}
      </div>

      {!hideReturnToApps ? (
        <button
          type="button"
          onClick={onReturnToApps}
          className={clsx(
            'absolute z-[2] flex items-center border border-white/10 bg-white/10 text-base font-medium text-white/90',
            DesignTokens.border.radius,
            DesignTokens.animation.transition,
            'hover:bg-white/20 focus:outline-none focus-visible:outline-none',
            'top-[calc(1.75rem+5rem)]',
            collapsed
              ? clsx('h-10 min-h-[40px] justify-center px-0', 'left-1/2 w-[calc(100%-1.5rem)] -translate-x-1/2')
              : clsx('h-auto min-h-[40px]', DesignTokens.spacing.pyMedium, DesignTokens.spacing.px, 'left-5 right-5'),
          )}
          title="Todos os Apps"
        >
          {collapsed ? (
            <LayoutGrid className="h-5 w-5 flex-shrink-0" strokeWidth={2} aria-hidden />
          ) : (
            <>
              <LayoutGrid
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 flex-shrink-0"
                strokeWidth={2}
                aria-hidden
              />
              <span className="ml-8 truncate">Todos os Apps</span>
            </>
          )}
        </button>
      ) : null}
    </div>
  );
}
