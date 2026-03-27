import clsx from 'clsx';
import { LogOut, Search, User, X } from 'lucide-react';
import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import ReactDOM from 'react-dom';
import { DesignTokens } from '../../designTokens';
import { clearAuth } from '../../utils/auth';
import { redirectTo } from '../../utils/config';

export type HubShellTopbarUser = {
  id: string;
  name?: string;
  email?: string;
  picture?: string;
};

export interface HubShellTopbarProps {
  title: string;
  subtitle?: string;
  sealImageSrc: string;
  user: HubShellTopbarUser | null;
  actions?: ReactNode;
  onLogout?: () => void;
}

/** Topbar rica (busca + menu utilizador) — mesmo comportamento base do JapStation. */
export const HubShellTopbar = memo<HubShellTopbarProps>(
  ({ title, subtitle, sealImageSrc, user, actions, onLogout }) => {
    const [searchValue, setSearchValue] = useState('');
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [showSearch, setShowSearch] = useState(false);
    const [profilePos, setProfilePos] = useState({ top: 0, right: 0 });
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const profileBtnRef = useRef<HTMLButtonElement>(null);
    const profilePanelRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      if (!showProfileMenu) return;
      const handleClickOutside = (event: MouseEvent) => {
        const t = event.target as Node;
        if (
          profileBtnRef.current && !profileBtnRef.current.contains(t) &&
          profilePanelRef.current && !profilePanelRef.current.contains(t)
        ) {
          setShowProfileMenu(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showProfileMenu]);

    useEffect(() => {
      if (showProfileMenu && profileBtnRef.current) {
        const rect = profileBtnRef.current.getBoundingClientRect();
        setProfilePos({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
      }
    }, [showProfileMenu]);

    useEffect(() => {
      if (showSearch && searchInputRef.current) {
        searchInputRef.current.focus();
      }
    }, [showSearch]);

    const handleLogout = () => {
      if (onLogout) {
        onLogout();
        return;
      }
      clearAuth();
      redirectTo.login({ endSession: true });
    };

    return (
      <div className={clsx('flex w-full items-center justify-between', DesignTokens.spacing.gap)}>
        <div className={clsx('flex min-w-0 flex-1 items-center', DesignTokens.spacing.gap)}>
          <img src={sealImageSrc} alt="" className="h-12 w-12 flex-shrink-0 object-contain" aria-hidden />
          <div className="min-w-0">
            <h1 className={clsx('truncate', DesignTokens.typography.mainHeaderTitle, DesignTokens.text.primary)}>
              {title}
            </h1>
            {subtitle ? (
              <p
                className={clsx(
                  DesignTokens.typography.mainHeaderSubtitle,
                  DesignTokens.text.secondary,
                  'mt-0.5 line-clamp-2 max-w-2xl',
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div
          className={clsx(
            'flex flex-shrink-0 items-center',
            DesignTokens.spacing.gapSmall,
            'sm:gap-4',
          )}
        >
          {showSearch ? (
            <div className="relative w-64">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-5 w-5 text-japhub-gray-medium" strokeWidth={2} />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Buscar..."
                className={clsx(
                  'w-full py-1.5 pl-9 pr-9',
                  DesignTokens.typography.body,
                  DesignTokens.border.radiusSmall,
                  'border-0 bg-zinc-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20',
                  DesignTokens.animation.transition,
                )}
              />
              <button
                type="button"
                onClick={() => {
                  setShowSearch(false);
                  setSearchValue('');
                }}
                className={clsx(
                  'absolute inset-y-0 right-0 flex items-center pr-2',
                  DesignTokens.text.secondary,
                  'hover:text-zinc-900',
                  DesignTokens.animation.transition,
                )}
                aria-label="Fechar busca"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              className={clsx(
                'flex h-8 w-8 items-center justify-center',
                DesignTokens.border.radiusSmall,
                DesignTokens.text.secondary,
                'hover:bg-zinc-50 hover:text-zinc-900',
                DesignTokens.animation.transition,
              )}
              aria-label="Buscar"
              title="Buscar"
            >
              <Search className="h-6 w-6" strokeWidth={2} />
            </button>
          )}

          {actions ? (
            <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'sm:gap-4')}>{actions}</div>
          ) : null}

          {user ? (
            <div ref={profileMenuRef}>
              <button
                ref={profileBtnRef}
                type="button"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className={clsx(
                  'flex h-8 w-8 items-center justify-center rounded-full',
                  DesignTokens.bg.dark,
                  DesignTokens.text.white,
                  'hover:bg-japhub-gray-dark/90',
                  DesignTokens.animation.transition,
                )}
                aria-label="Menu do usuário"
                title={user.name || user.email || 'Usuário'}
              >
                <User className="h-5 w-5" strokeWidth={2} />
              </button>

              {showProfileMenu ? ReactDOM.createPortal(
                <div
                  ref={profilePanelRef}
                  className={clsx(
                    'fixed w-56 border-0 py-1 shadow-2xl',
                    DesignTokens.bg.primary,
                    DesignTokens.border.radiusSmall,
                  )}
                  style={{ top: profilePos.top, right: profilePos.right, zIndex: 9999 }}
                >
                  {user.name ? (
                    <div className={clsx(DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'bg-zinc-50/80')}>
                      <p className={clsx(DesignTokens.typography.body, 'font-medium', DesignTokens.text.primary, 'truncate')}>
                        {user.name}
                      </p>
                      {user.email ? (
                        <p
                          className={clsx(
                            DesignTokens.typography.bodySmall,
                            DesignTokens.text.secondary,
                            'mt-0.5 truncate',
                          )}
                        >
                          {user.email}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={clsx(
                      'flex w-full items-center',
                      DesignTokens.spacing.gapSmall,
                      DesignTokens.spacing.pxMedium,
                      DesignTokens.spacing.py,
                      DesignTokens.typography.body,
                      DesignTokens.text.secondary,
                      'hover:bg-zinc-50 hover:text-zinc-900',
                      DesignTokens.animation.transition,
                    )}
                  >
                    <LogOut className="h-5 w-5" strokeWidth={2} />
                    <span>Sair</span>
                  </button>
                </div>,
                document.body
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.title === next.title &&
    prev.subtitle === next.subtitle &&
    prev.user === next.user &&
    prev.actions === next.actions &&
    prev.onLogout === next.onLogout,
);

HubShellTopbar.displayName = 'HubShellTopbar';
