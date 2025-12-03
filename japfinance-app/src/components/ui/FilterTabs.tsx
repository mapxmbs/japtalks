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
  return (
    <div
      className={clsx(
        'flex',
        variant === 'default'
          ? 'rounded-xl border border-neutral-200 bg-white p-1 shadow-sm'
          : 'gap-2',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const colors = tab.variant ? variantMap[tab.variant] : variantMap.neutral;

        const baseClasses =
          variant === 'default'
            ? 'rounded-lg px-4 py-2'
            : 'rounded-full px-3 py-1 border border-neutral-200 bg-white shadow-sm';
        const inactiveClasses =
          variant === 'default'
            ? 'text-japhub-gray-medium hover:bg-japhub-gray-light'
            : 'text-japhub-gray-medium hover:border-info-200 hover:text-japhub-black';

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={clsx(
              'text-sm font-semibold transition-colors duration-200',
              stretch ? 'flex-1' : '',
              baseClasses,
              !isActive && inactiveClasses,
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
              {typeof tab.count !== 'undefined' && <span className="text-xs text-japhub-gray-medium">({tab.count})</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
};


