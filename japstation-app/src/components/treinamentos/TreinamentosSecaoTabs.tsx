import { NavLink } from 'react-router-dom';
import { GraduationCap, BookOpen } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';

const tabs = [
  { to: '/treinamentos', end: true, label: 'Blocos', title: 'Blocos de treinamento', icon: GraduationCap },
  { to: '/treinamentos/conhecimento', end: false, label: 'Materiais', title: 'Base de conhecimento', icon: BookOpen },
] as const;

/**
 * Troca de seção — mesmas pills soltas que os filtros em PageToolbar / Tarefas (sem segmented control).
 */
export function TreinamentosSecaoTabs() {
  return (
    <div
      className={clsx('flex flex-shrink-0 items-center', DesignTokens.spacing.gapSmall)}
      role="tablist"
      aria-label="Seções de treinamentos"
    >
      {tabs.map(({ to, end, label, title, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          title={title}
          className={({ isActive }) =>
            clsx(
              'flex h-10 flex-shrink-0 items-center whitespace-nowrap',
              DesignTokens.spacing.gapSmall,
              'px-3',
              DesignTokens.border.radiusSmall,
              'text-sm font-semibold',
              DesignTokens.animation.transition,
              isActive
                ? clsx(DesignTokens.bg.dark, DesignTokens.text.white, 'shadow-md')
                : clsx(
                    DesignTokens.bg.secondary,
                    'border-0 shadow-sm',
                    DesignTokens.text.primary,
                    'hover:bg-zinc-200/70',
                  ),
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={clsx(
                  'h-4 w-4 flex-shrink-0',
                  isActive ? DesignTokens.text.white : DesignTokens.text.secondary
                )}
                strokeWidth={2}
                aria-hidden
              />
              <span className="truncate">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </div>
  );
}
