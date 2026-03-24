import { memo, useState, useCallback } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

export interface FilterTab {
  id: string;
  label: string;
  count?: number;
  variant?: 'neutral' | 'success' | 'info' | 'warning' | 'danger';
}

interface FilterTabsProps {
  tabs: FilterTab[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
  stretch?: boolean;
  variant?: 'default' | 'minimal';
}

/* Identidade Japurá: abas ativas em cinza escuro; variantes ignoradas para padrão único */
const variantMap: Record<NonNullable<FilterTab['variant']>, { bg: string; text: string; border: string }> = {
  neutral: { bg: '#202121', text: '#FFFFFF', border: '#202121' },
  success: { bg: '#202121', text: '#FFFFFF', border: '#202121' },
  info: { bg: '#202121', text: '#FFFFFF', border: '#202121' },
  warning: { bg: '#202121', text: '#FFFFFF', border: '#202121' },
  danger: { bg: '#202121', text: '#FFFFFF', border: '#202121' },
};

export const FilterTabs = ({
  tabs,
  activeTab,
  onChange,
  className = '',
  stretch = true,
  variant = 'default',
}: FilterTabsProps) => {
  const [isChanging, setIsChanging] = useState(false);

  const handleChange = useCallback((tabId: string) => {
    if (isChanging || tabId === activeTab) {
      return;
    }

    setIsChanging(true);
    onChange(tabId);
    
    setTimeout(() => {
      setIsChanging(false);
    }, 300);
  }, [isChanging, activeTab, onChange]);

  if (variant === 'minimal') {
    return (
      <div className={clsx('flex gap-2', className)}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const colors = tab.variant ? variantMap[tab.variant] : variantMap.neutral;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleChange(tab.id)}
              disabled={isChanging}
              className={clsx(
                'rounded-full px-2.5 py-1 transition-colors whitespace-nowrap',
                DesignTokens.typography.label,
                DesignTokens.animation.transition,
                'border border-neutral-200 bg-white shadow-sm',
                stretch && 'flex-1',
                !isActive && 'text-japhub-gray-medium hover:border-gray-300 hover:text-japhub-text',
                isChanging && 'opacity-50 cursor-wait',
              )}
              style={
                isActive
                  ? { backgroundColor: colors.bg, color: colors.text, borderColor: colors.border }
                  : undefined
              }
            >
              <span className="inline-flex items-center justify-center gap-1">
                {tab.label}
                {typeof tab.count !== 'undefined' && tab.count !== null && (
                  <span className={clsx(DesignTokens.typography.bodySmall, isActive ? 'text-white/80' : 'text-japhub-gray-medium')}>
                    ({tab.count.toLocaleString('pt-BR')})
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  // Default variant — padrão sistema: bordas arredondadas e sombra
  return (
    <div
      className={clsx(
        'inline-flex w-full rounded-2xl border border-gray-200 bg-white p-1 shadow-md',
        className,
      )}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const colors = tab.variant ? variantMap[tab.variant] : variantMap.neutral;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleChange(tab.id)}
            disabled={isChanging}
            className={clsx(
              'relative flex-1 rounded-xl px-3 py-2 whitespace-nowrap',
              DesignTokens.typography.label,
              DesignTokens.animation.transition,
              'text-center select-none',
              !isActive && 'text-neutral-500 hover:text-neutral-700 hover:bg-gray-50',
              isActive && 'shadow-md',
              isChanging && 'opacity-50 cursor-wait',
            )}
            style={
              isActive
                ? { backgroundColor: colors.bg, color: colors.text }
                : undefined
            }
          >
            <span className="inline-flex items-center justify-center gap-1">
              {tab.label}
              {typeof tab.count !== 'undefined' && tab.count !== null && (
                <span className={clsx('text-xs', isActive ? 'opacity-75' : 'text-neutral-400')}>
                  {tab.count.toLocaleString('pt-BR')}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
