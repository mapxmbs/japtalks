import { memo, useState, useCallback } from 'react';
import clsx from 'clsx';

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

const variantMap: Record<NonNullable<FilterTab['variant']>, { bg: string; text: string }> = {
  neutral: { bg: '#3E3F40', text: '#FFFFFF' },
  success: { bg: '#059669', text: '#FFFFFF' },
  info: { bg: '#2563EB', text: '#FFFFFF' },
  warning: { bg: '#F59E0B', text: '#FFFFFF' },
  danger: { bg: '#DC2626', text: '#FFFFFF' },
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
    // Prevenir múltiplos cliques rápidos
    if (isChanging || tabId === activeTab) {
      return;
    }

    setIsChanging(true);
    onChange(tabId);
    
    // Resetar após 300ms
    setTimeout(() => {
      setIsChanging(false);
    }, 300);
  }, [isChanging, activeTab, onChange]);

  return (
    <div
      className={clsx(
        'flex',
        variant === 'default'
          ? 'rounded-xl border border-neutral-200 bg-white p-1 shadow-sm'
          : 'gap-2',
        !stretch && 'gap-0.5',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const colors = tab.variant ? variantMap[tab.variant] : variantMap.neutral;

        const baseClasses =
          variant === 'default'
            ? 'rounded-lg px-2.5 py-1 text-xs'
            : 'rounded-full px-2.5 py-1 text-xs border border-neutral-200 bg-white shadow-sm';
        const inactiveClasses =
          variant === 'default'
            ? 'text-japhub-gray-medium hover:bg-japhub-gray-light'
            : 'text-japhub-gray-medium hover:border-info-200 hover:text-japhub-black';

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleChange(tab.id)}
            disabled={isChanging}
            className={clsx(
              'text-sm font-semibold transition-colors duration-200 whitespace-nowrap',
              stretch ? 'flex-1' : '',
              baseClasses,
              !isActive && inactiveClasses,
              isChanging && 'opacity-50 cursor-wait',
            )}
            style={
              isActive
                ? {
                    backgroundColor: tab.variant ? colors.bg : variantMap.neutral.bg,
                    color: tab.variant ? colors.text : variantMap.neutral.text,
                    borderColor: variant === 'minimal' ? colors.bg : undefined,
                  }
                : undefined
            }
          >
            <span className="inline-flex items-center gap-1">
              {tab.label}
              {typeof tab.count !== 'undefined' && tab.count !== null && (
                <span 
                  className={clsx(
                    'text-xs',
                    isActive 
                      ? 'text-white/80' 
                      : 'text-japhub-gray-medium'
                  )}
                >
                  ({tab.count.toLocaleString('pt-BR')})
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};


