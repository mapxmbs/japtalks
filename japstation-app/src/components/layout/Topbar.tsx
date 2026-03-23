import { memo, useState, useRef, useEffect } from 'react';
import { Search, User, LogOut, X } from 'lucide-react';
import clsx from 'clsx';
import { icons } from '@/config/icons';
import { clearAuth } from '@japhub/shared';
import toast from 'react-hot-toast';
import { DesignTokens } from '@/constants/designTokens';

interface TopbarProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
}

/** Conteúdo do header (Círculo Japurabilidade + título + subtítulo). Padrão dashboard/JAPForm. */
export const Topbar = memo<TopbarProps>(({ title, subtitle, actions, user }) => {
  const [searchValue, setSearchValue] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Fechar menu ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };

    if (showProfileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showProfileMenu]);

  // Focar no input quando mostrar busca
  useEffect(() => {
    if (showSearch && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [showSearch]);

  const handleLogout = () => {
    clearAuth();
    toast.success('Sessão encerrada');
    window.location.href = '/';
  };

  return (
    <div className={clsx('flex items-center justify-between', DesignTokens.spacing.gap, 'w-full')}>
      <div className={clsx('flex items-center', DesignTokens.spacing.gap, 'min-w-0 flex-1')}>
        <img
          src={icons.circuloJapurabilidade}
          alt=""
          className="w-12 h-12 flex-shrink-0 object-contain"
          aria-hidden
        />
        <div className="min-w-0">
          <h1 className={clsx('font-display', DesignTokens.typography.mainHeaderTitle, DesignTokens.text.primary, 'truncate')}>
            {title}
          </h1>
          {subtitle && (
            <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, DesignTokens.text.secondary, 'mt-0.5 line-clamp-2 max-w-2xl')}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'sm:' + DesignTokens.spacing.gap, 'flex-shrink-0')}>
        {/* Barra de pesquisa */}
        {showSearch ? (
          <div className="relative w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-japhub-gray-medium" strokeWidth={2} />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Buscar..."
              className={clsx('w-full pl-9 pr-9 py-1.5', DesignTokens.typography.body, DesignTokens.border.radiusSmall, 'border-0 bg-zinc-100', 'focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:bg-white', DesignTokens.animation.transition)}
            />
            <button
              onClick={() => {
                setShowSearch(false);
                setSearchValue('');
              }}
              className={clsx('absolute inset-y-0 right-0 pr-2 flex items-center', DesignTokens.text.secondary, 'hover:text-zinc-900', DesignTokens.animation.transition)}
              aria-label="Fechar busca"
            >
              <X className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowSearch(true)}
            className={clsx('w-8 h-8 flex items-center justify-center', DesignTokens.border.radiusSmall, DesignTokens.text.secondary, 'hover:text-zinc-900', 'hover:bg-zinc-50', DesignTokens.animation.transition)}
            aria-label="Buscar"
            title="Buscar"
          >
            <Search className="w-6 h-6" strokeWidth={2} />
          </button>
        )}

        {/* Menu de perfil */}
        {user && (
          <div className="relative" ref={profileMenuRef}>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className={clsx('w-8 h-8 flex items-center justify-center rounded-full', DesignTokens.bg.dark, DesignTokens.text.white, 'hover:bg-japhub-gray-dark/90', DesignTokens.animation.transition)}
              aria-label="Menu do usuário"
              title={user.name || user.email || 'Usuário'}
            >
              <User className="w-5 h-5" strokeWidth={2} />
            </button>

            {showProfileMenu && (
              <div className={clsx('absolute right-0 mt-2 w-56', DesignTokens.bg.primary, DesignTokens.border.radiusSmall, 'shadow-lg border-0', 'py-1 z-50')}>
                {user.name && (
                  <div className={clsx(DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, 'bg-zinc-50/80')}>
                    <p className={clsx(DesignTokens.typography.body, 'font-medium', DesignTokens.text.primary, 'truncate')}>{user.name}</p>
                    {user.email && (
                      <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'truncate mt-0.5')}>{user.email}</p>
                    )}
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  className={clsx('w-full flex items-center', DesignTokens.spacing.gapSmall, DesignTokens.spacing.pxMedium, DesignTokens.spacing.py, DesignTokens.typography.body, DesignTokens.text.secondary, 'hover:bg-zinc-50', 'hover:text-zinc-900', DesignTokens.animation.transition)}
                >
                  <LogOut className="w-5 h-5" strokeWidth={2} />
                  <span>Sair</span>
                </button>
              </div>
            )}
          </div>
        )}

        {actions && (
          <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'sm:' + DesignTokens.spacing.gap)}>
            {actions}
          </div>
        )}
      </div>
    </div>
  );
});

Topbar.displayName = 'Topbar';
