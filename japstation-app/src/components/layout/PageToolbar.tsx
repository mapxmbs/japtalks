import React, { useState, useRef, useEffect } from 'react';
import { Search, Plus, type LucideIcon } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';

export interface FilterOption {
  id: string;
  label: string;
  icon?: LucideIcon;
  badge?: number;
}

export interface ViewOption {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface PageToolbarProps {
  /** Filtros disponíveis (pills à esquerda) */
  filters?: FilterOption[];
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
  views?: ViewOption[];
  /** Visualização ativa */
  activeView?: string;
  /** Callback quando a visualização muda */
  onViewChange?: (viewId: string) => void;
  /** Ícone do botão de ação principal */
  primaryActionIcon?: LucideIcon;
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
}: PageToolbarProps) {
  const barClass = 'h-10 flex items-center';
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Fechar busca ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    if (isSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Focar no input quando abrir
      setTimeout(() => searchInputRef.current?.focus(), 0);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isSearchOpen]);

  /** Só exibe busca quando há handler — evita ícone órfão e duplicado com o header global */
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
    <div className="flex w-full min-w-0 items-center gap-2 pb-1">
      {/* Área rolável: filtros, tabs, views — não empurra avatares/busca para fora da tela */}
      <div
        className={clsx(
          'flex min-h-10 min-w-0 flex-1 flex-nowrap items-center overflow-x-auto overflow-y-hidden',
          DesignTokens.spacing.gapSmall
        )}
        style={{ scrollbarWidth: 'thin' }}
      >
        {hasLeading && <div className="flex flex-shrink-0 items-center">{leadingSlot}</div>}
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
                    'flex-shrink-0 h-10 inline-flex items-center', DesignTokens.spacing.gapSmall, 'px-3', DesignTokens.border.radiusSmall,
                    'text-sm font-medium',
                    DesignTokens.animation.transition,
                    isActive
                      ? clsx(DesignTokens.bg.dark, DesignTokens.text.white, 'shadow-md')
                      : clsx(DesignTokens.bg.secondary, 'border-0', DesignTokens.text.primary, 'shadow-sm hover:bg-zinc-200/70')
                  )}
                >
                  {FilterIcon && (
                    <FilterIcon className={clsx('w-4 h-4 flex-shrink-0', isActive ? DesignTokens.text.white : DesignTokens.text.secondary)} />
                  )}
                  <span className="truncate">{f.label}</span>
                  {f.badge !== undefined && f.badge > 0 && (
                    <span className={clsx(
                      'min-w-[18px] h-4 px-1 rounded-full flex items-center justify-center',
                      DesignTokens.typography.bodySmall,
                      'font-semibold',
                      isActive ? clsx('bg-white/20', DesignTokens.text.white) : clsx(DesignTokens.bg.tertiary, DesignTokens.text.primary)
                    )}>
                      {f.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </>
        )}

        {customActions}

        {views.length > 0 && (
          <div
            className={clsx(
              'flex-shrink-0 flex items-center',
              DesignTokens.border.radiusSmall,
              DesignTokens.bg.secondary,
              'border-0',
              'shadow-sm',
              'px-1',
              barClass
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
                    'inline-flex items-center justify-center h-8 w-8',
                    DesignTokens.border.radiusSmall,
                    DesignTokens.animation.transition,
                    isActive
                      ? clsx(DesignTokens.bg.dark, DesignTokens.text.white)
                      : clsx(DesignTokens.text.secondary, 'hover:bg-zinc-50')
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
            className={clsx(
              'flex-shrink-0 h-10 w-10 flex items-center justify-center',
              DesignTokens.border.radiusSmall,
              DesignTokens.bg.dark,
              DesignTokens.text.white,
              'shadow-sm hover:shadow-md',
              DesignTokens.animation.transition,
              barClass
            )}
            title={primaryActionLabel}
            aria-label={primaryActionLabel}
          >
            <PrimaryActionIcon className="w-5 h-5 flex-shrink-0" />
          </button>
        )}
      </div>

      {/* Fixo à direita: time, ações do projeto, busca (quando configurada) — sem sobreposição com as tabs */}
      {hasTrailCluster && (
        <div
          className={clsx(
            'flex shrink-0 items-center',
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
                  className={clsx(
                    'flex-shrink-0 h-10 w-10 flex items-center justify-center',
                    DesignTokens.border.radiusSmall,
                    DesignTokens.bg.secondary,
                    'border-0',
                    'shadow-sm hover:shadow-md',
                    DesignTokens.text.secondary,
                    'hover:bg-zinc-200/70',
                    DesignTokens.animation.transition
                  )}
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
                    DesignTokens.bg.secondary,
                    'border-0',
                    'shadow-sm',
                    'pl-3 pr-2',
                    barClass,
                    'min-w-[200px]'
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
