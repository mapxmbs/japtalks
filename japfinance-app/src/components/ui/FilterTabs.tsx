import { useState, useCallback } from 'react';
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

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleChange(tab.id)}
              disabled={isChanging}
              className={clsx(
                'flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-full transition-all duration-200 text-sm font-medium active:scale-[0.98]',
                stretch && 'flex-1 justify-center',
                isActive
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'border border-neutral-200 bg-white text-zinc-900 shadow-sm hover:bg-zinc-200/70 hover:shadow-md',
                isChanging && 'opacity-50 cursor-wait',
              )}
            >
              <span className="inline-flex items-center justify-center gap-1">
                {tab.label}
                {typeof tab.count !== 'undefined' && tab.count !== null && (
                  <span className={clsx('text-xs font-bold', isActive ? 'text-white/80' : 'text-zinc-500')}>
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

  return (
    <div
      className={clsx(
        'inline-flex w-full rounded-2xl border border-zinc-200 bg-white p-1 shadow-sm',
        className,
      )}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => handleChange(tab.id)}
            disabled={isChanging}
            className={clsx(
              DesignTokens.projectTab.pill,
              'flex-1 justify-center',
              isActive
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive,
              isChanging && 'opacity-50 cursor-wait',
            )}
          >
            <span className="inline-flex items-center justify-center gap-1">
              {tab.label}
              {typeof tab.count !== 'undefined' && tab.count !== null && (
                <span className={clsx('text-xs font-bold', isActive ? 'text-white/80' : 'text-zinc-500')}>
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
