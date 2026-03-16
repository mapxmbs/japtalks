import { ReactNode, memo } from 'react';
import { icons } from '../../config/icons';

interface TopbarProps {
  user?: {
    id?: string;
    name?: string;
    email?: string;
    department?: string;
    avatar?: string;
    picture?: string;
  } | null;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export const Topbar = memo<TopbarProps>(({ title, subtitle, actions }: TopbarProps) => {
  return (
    <header
      className="flex-shrink-0 flex items-center bg-japhub-gray-light border-b w-full z-30 px-6 lg:px-8 xl:px-10"
      style={{ height: 'var(--header-height, 120px)', borderBottomColor: 'rgba(32, 33, 33, 0.2)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 w-full">
        {/* Título + descrição — mesmo padrão do sistema_admin */}
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <img
            src={icons.circuloJapurabilidade}
            alt=""
            className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain"
            aria-hidden
          />
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-japhub-text truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-base text-japhub-gray-medium mt-0.5 line-clamp-2 max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Ações opcionais (ex.: botões da página) — sem notificações nem perfil */}
        {actions && (
          <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end flex-shrink-0">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}, (prevProps, nextProps) => {
  return prevProps.title === nextProps.title && prevProps.subtitle === nextProps.subtitle;
});

Topbar.displayName = 'Topbar';

