import React, { useState, useRef, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '../../designTokens';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type IconComponent = React.ComponentType<any>;

export interface PageToolbarFilterOption {
  id: string;
  label: string;
  icon?: IconComponent;
  badge?: number;
}

export interface PageToolbarViewOption {
  id: string;
  label: string;
  icon: IconComponent;
}

export interface PageToolbarProps {
  /** Filtros disponíveis (pills à esquerda) */
  filters?: PageToolbarFilterOption[];
  /** Filtro ativo */
  activeFilter?: string;
  /** Callback quando um filtro é selecionado */
  onFilterChange?: (filterId: string) => void;
  /** Placeholder do campo de busca */
  searchPlaceholder?: string;
  /** Valor da busca */
  searchValue?: string;
  /** Callback quando a busca muda */
  onSearchChange?: (value: string) => void;
  /** Opções de visualização (ícones à direita da busca) */
  views?: PageToolbarViewOption[];
  /** Visualização ativa */
  activeView?: string;
  /** Callback quando a visualização muda */
  onViewChange?: (viewId: string) => void;
  /** Ícone do botão de ação principal */
  primaryActionIcon?: IconComponent;
  /** Label do botão de ação principal */
  primaryActionLabel?: string;
  /** Callback do botão de ação principal */
  onPrimaryAction?: () => void;
  /** Se o botão de ação principal deve ser exibido */
  showPrimaryAction?: boolean;
  /** Elementos customizados adicionais (renderizados entre busca e visualizações) */
  customActions?: React.ReactNode;
  /** Elementos customizados à direita (renderizados após o botão principal) */
  rightActions?: React.ReactNode;
  /** Conteúdo fixo à esquerda (ex.: abas de seção) — antes dos filtros, mesma altura de barra */
  leadingSlot?: React.ReactNode;
  /** Classes extras no wrapper da barra (ex.: espaçamento) */
  className?: string;
  /** Sobrescreve o fundo do campo de busca expandido (padrão: zinc-50) */
  searchExpandedClassName?: string;
}

export function PageToolbar({
  filters = [],
  activeFilter,
  onFilterChange,
  searchPlaceholder = 'Buscar...',
  searchValue = '',
  onSearchChange,
  views = [],
  activeView,
  onViewChange,
  primaryActionIcon: PrimaryActionIcon = Plus,
  primaryActionLabel,
  onPrimaryAction,
  showPrimaryAction = false,
  customActions,
  rightActions,
  leadingSlot,
  className,
  searchExpandedClassName,
}: PageToolbarProps) {
  const barClass = 'h-10 flex items-center';
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    if (isSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      setTimeout(() => searchInputRef.current?.focus(), 0);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isSearchOpen]);

  const showSearch = typeof onSearchChange === 'function';
  const hasLeading = leadingSlot != null;
  const hasMiddleLeft =
    filters.length > 0 ||
    customActions != null ||
    views.length > 0 ||
    (showPrimaryAction && Boolean(onPrimaryAction));
  const hasLeftCluster = hasLeading || hasMiddleLeft;
  const hasTrailCluster = Boolean(rightActions) || showSearch;

  return (
    <div className={clsx('flex w-full min-w-0 items-center gap-2 pb-1', className)}>
      <div
        className={clsx(
          'flex min-h-10 min-w-0 flex-1 flex-nowrap items-center overflow-x-auto',
          DesignTokens.spacing.gapSmall
        )}
        style={{ scrollbarWidth: 'thin' }}
      >
        {hasLeading && leadingSlot}
        {filters.length > 0 && (
          <>
            {filters.map((f, i) => {
              const FilterIcon = f.icon;
              const isActive = activeFilter === f.id;
              return (
                <button
                  key={`${f.id}-${i}`}
                  type="button"
                  onClick={() => onFilterChange?.(f.id)}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    isActive
                      ? DesignTokens.projectTab.pillActive
                      : DesignTokens.projectTab.pillInactive
                  )}
                >
                  {FilterIcon && (
                    <FilterIcon
                      className={clsx('w-4 h-4 flex-shrink-0', isActive ? 'text-white' : 'text-zinc-600')}
                    />
                  )}
                  <span className={clsx('truncate', isActive ? 'text-white' : 'text-zinc-900')}>{f.label}</span>
                </button>
              );
            })}
          </>
        )}

        {customActions}

        {views.length > 0 && (
          <div
            className={clsx(
              'flex-shrink-0',
              DesignTokens.projectTab.viewSegment
            )}
          >
            {views.map((v) => {
              const Icon = v.icon;
              const isActive = activeView === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onViewChange?.(v.id)}
                  className={clsx(
                    DesignTokens.projectTab.viewSegmentBtn,
                    'h-8 w-8',
                    isActive
                      ? DesignTokens.projectTab.viewSegmentBtnActive
                      : DesignTokens.projectTab.viewSegmentBtnIdle
                  )}
                  title={v.label}
                  aria-label={v.label}
                >
                  <Icon className={clsx('w-4 h-4 flex-shrink-0', isActive ? DesignTokens.text.white : DesignTokens.text.secondary)} />
                </button>
              );
            })}
          </div>
        )}

        {showPrimaryAction && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className={DesignTokens.projectTab.iconBtnPrimary}
            title={primaryActionLabel}
            aria-label={primaryActionLabel}
          >
            <PrimaryActionIcon className="w-5 h-5 flex-shrink-0" />
          </button>
        )}
      </div>

      {hasTrailCluster && (
        <div
          className={clsx(
            'flex shrink-0 items-center min-h-10',
            DesignTokens.spacing.gapSmall,
            hasLeftCluster && 'border-l border-zinc-200/90 pl-2 sm:pl-3'
          )}
        >
          {rightActions}
          {showSearch && (
            <div className="relative flex-shrink-0" ref={searchContainerRef}>
              {!isSearchOpen ? (
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(true)}
                  className={DesignTokens.projectTab.iconBtn}
                  title={searchPlaceholder}
                  aria-label={searchPlaceholder}
                >
                  <Search className="w-4 h-4 flex-shrink-0" />
                </button>
              ) : (
                <div
                  className={clsx(
                    'flex items-center',
                    DesignTokens.border.radiusSmall,
                    'border-0',
                    'pl-3 pr-2',
                    barClass,
                    'min-w-[200px]',
                    searchExpandedClassName ?? DesignTokens.bg.secondary
                  )}
                >
                  <Search className={clsx('w-4 h-4 flex-shrink-0 mr-2', DesignTokens.text.tertiary)} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={searchPlaceholder}
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onBlur={() => {
                      if (!searchValue) {
                        setIsSearchOpen(false);
                      }
                    }}
                    className={clsx(
                      'flex-1 min-w-0 w-full outline-none py-0 h-full min-h-0 bg-transparent',
                      DesignTokens.typography.bodySmall,
                      DesignTokens.text.primary,
                      'placeholder:text-zinc-400'
                    )}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
