import { memo, useState, useRef, useEffect, type ReactNode } from 'react';
import ReactDOM from 'react-dom';
import { Search, User, LogOut, X } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '../../designTokens';

export interface HubTopbarUser {
  id: string;
  name?: string;
  email?: string;
  picture?: string;
}

export interface HubTopbarProps {
  sealImageSrc: string;
  title: string;
  subtitle?: string;
  /** Botão de menu mobile (ex.: hamburger para abrir sidebar). Não passar botões extras. */
  menuButton?: ReactNode;
  /** Não passar — design system: header só lupa e perfil. */
  actions?: ReactNode;
  user: HubTopbarUser | null;
  /** Chamado ao clicar em Sair (toast/redirecionamento ficam a cargo do app). */
  onLogout: () => void;
}

/**
 * Header principal do hub — mesmo markup e classes do Topbar do JapStation
 * (selo, tipografia, lupa, menu perfil/sair).
 */
function hubTopbarInitials(u: HubTopbarUser): string {
  if (u.name?.trim()) {
    const parts = u.name.trim().split(/\s+/);
    const a = parts[0]?.[0] ?? '';
    const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : parts[0]?.[1] ?? '';
    return (a + b).toUpperCase() || '?';
  }
  if (u.email?.trim()) return u.email.trim().slice(0, 2).toUpperCase();
  return '?';
}

export const HubTopbar = memo<HubTopbarProps>(
  ({ sealImageSrc, title, subtitle, menuButton, actions, user, onLogout }) => {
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

    const handleLogoutClick = () => {
      setShowProfileMenu(false);
      onLogout();
    };

    return (
      <div className={clsx('flex w-full items-center justify-between', DesignTokens.spacing.gap)}>
        <div className={clsx('flex min-w-0 flex-1 items-center', DesignTokens.spacing.gap)}>
          {menuButton}
          <img
            src={sealImageSrc}
            alt=""
            className="h-12 w-12 flex-shrink-0 object-contain"
            aria-hidden
          />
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
            'sm:' + DesignTokens.spacing.gap,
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
                  'w-full border-0 bg-zinc-100 py-1.5 pl-9 pr-9',
                  DesignTokens.typography.body,
                  DesignTokens.border.radiusSmall,
                  'focus:bg-white focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20',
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
            <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'sm:' + DesignTokens.spacing.gap)}>
              {actions}
            </div>
          ) : null}

          {user ? (
            <div ref={profileMenuRef}>
              <button
                ref={profileBtnRef}
                type="button"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className={clsx(
                  'hub-topbar-profile-trigger m-0 flex shrink-0 items-center justify-center border-0 bg-transparent p-0',
                  'rounded-full outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/25',
                  DesignTokens.animation.transition,
                )}
                style={{ backgroundColor: 'transparent' }}
                aria-label="Menu do usuário"
                title={user.name || user.email || 'Usuário'}
              >
                <span
                  className="hub-topbar-profile-avatar flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: user.picture ? 'transparent' : '#202121' }}
                >
                  {user.picture ? (
                    <img
                      src={user.picture}
                      alt=""
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : user.name || user.email ? (
                    hubTopbarInitials(user)
                  ) : (
                    <User
                      className="h-5 w-5 shrink-0 text-white"
                      strokeWidth={2}
                      aria-hidden
                      style={{ color: '#ffffff' }}
                    />
                  )}
                </span>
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
                      <p
                        className={clsx(
                          DesignTokens.typography.body,
                          'truncate font-medium',
                          DesignTokens.text.primary,
                        )}
                      >
                        {user.name}
                      </p>
                      {user.email ? (
                        <p
                          className={clsx(
                            DesignTokens.typography.bodySmall,
                            'mt-0.5 truncate',
                            DesignTokens.text.secondary,
                          )}
                        >
                          {user.email}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleLogoutClick}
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
);

HubTopbar.displayName = 'HubTopbar';
