import { memo } from 'react';
import { icons } from '@/config/icons';

interface TopbarProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

/** Conteúdo do header (Círculo Japurabilidade + título + subtítulo). Padrão dashboard/JAPForm. */
export const Topbar = memo<TopbarProps>(({ title, subtitle, actions }) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 w-full">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <img
          src={icons.circuloJapurabilidade}
          alt=""
          className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain"
          aria-hidden
        />
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-japhub-black truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-base text-japhub-gray-medium mt-0.5 line-clamp-2 max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
});

Topbar.displayName = 'Topbar';
