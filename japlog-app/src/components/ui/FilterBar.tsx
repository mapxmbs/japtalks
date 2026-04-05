import React, { useState, useEffect, useRef } from 'react';
import { SlidersHorizontal, X, ChevronDown, ChevronUp } from 'lucide-react';

type PeriodPreset = '7d' | '30d' | 'month' | '3m' | 'custom';

function getPresetDates(preset: PeriodPreset): { from: string; to: string } {
  const today = new Date();
  const toDate = today.toISOString().slice(0, 10);
  if (preset === '7d') {
    const d = new Date(today);
    d.setDate(d.getDate() - 6);
    return { from: d.toISOString().slice(0, 10), to: toDate };
  }
  if (preset === '30d') {
    const d = new Date(today);
    d.setDate(d.getDate() - 29);
    return { from: d.toISOString().slice(0, 10), to: toDate };
  }
  if (preset === 'month') {
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { from: firstDay.toISOString().slice(0, 10), to: lastDay.toISOString().slice(0, 10) };
  }
  if (preset === '3m') {
    const d = new Date(today);
    d.setMonth(d.getMonth() - 3);
    return { from: d.toISOString().slice(0, 10), to: toDate };
  }
  return { from: '', to: '' };
}

export interface FilterBarProps {
  period: { from: string; to: string };
  onPeriodChange: (from: string, to: string) => void;
  defaultPreset?: PeriodPreset;
  extraFilters?: React.ReactNode;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  /** Optional count of active extra filters to display on the Filtros button */
  activeExtraCount?: number;
}

const PRESETS: Array<{ key: PeriodPreset; label: string }> = [
  { key: '7d', label: '7 dias' },
  { key: '30d', label: '30 dias' },
  { key: 'month', label: 'Este mês' },
  { key: '3m', label: '3 meses' },
];

const today = new Date().toISOString().slice(0, 10);

function fmtDate(d: string) {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

export function FilterBar({
  period,
  onPeriodChange,
  defaultPreset = '30d',
  extraFilters,
  hasActiveFilters,
  onClearFilters,
  activeExtraCount,
}: FilterBarProps) {
  const [activePreset, setActivePreset] = useState<PeriodPreset>(defaultPreset);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (defaultPreset !== 'custom') {
      const dates = getPresetDates(defaultPreset);
      onPeriodChange(dates.from, dates.to);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const periodEmpty = !period.from && !period.to;
    if (periodEmpty) {
      // Pai limpou os filtros → voltar ao preset padrão e reaplicar datas
      setActivePreset(defaultPreset);
      if (defaultPreset !== 'custom') {
        const dates = getPresetDates(defaultPreset);
        onPeriodChange(dates.from, dates.to);
      }
      return;
    }
    // Verificar se o período atual corresponde a um preset conhecido
    for (const { key } of PRESETS) {
      const d = getPresetDates(key);
      if (d.from === period.from && d.to === period.to) {
        setActivePreset(key);
        return;
      }
    }
    setActivePreset('custom');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period.from, period.to]);

  function handlePresetClick(key: PeriodPreset) {
    setActivePreset(key);
    if (key !== 'custom') {
      const dates = getPresetDates(key);
      onPeriodChange(dates.from, dates.to);
    }
  }

  function handleFromChange(val: string) {
    setActivePreset('custom');
    onPeriodChange(val, period.to);
  }

  function handleToChange(val: string) {
    setActivePreset('custom');
    onPeriodChange(period.from, val);
  }

  const hasCustomPeriod = activePreset === 'custom' && (period.from || period.to);
  const periodChip =
    hasCustomPeriod
      ? `${fmtDate(period.from) || '?'} – ${fmtDate(period.to) || '?'}`
      : null;

  return (
    <div className="bg-white rounded-xl border border-neutral-200 shadow-sm w-full overflow-hidden">
      {/* ── Main row ── */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        {/* Period presets */}
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => handlePresetClick(key)}
              className={
                activePreset === key
                  ? 'px-3 py-1 rounded-full text-xs font-semibold bg-gray-900 text-white transition-colors'
                  : 'px-3 py-1 rounded-full text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors'
              }
            >
              {label}
            </button>
          ))}
          {/* Custom period button */}
          <button
            type="button"
            onClick={() => {
              handlePresetClick('custom');
              setShowAdvanced(true);
            }}
            className={
              activePreset === 'custom'
                ? 'px-3 py-1 rounded-full text-xs font-semibold bg-gray-900 text-white transition-colors'
                : 'px-3 py-1 rounded-full text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors'
            }
          >
            Personalizado
          </button>
        </div>

        {/* Separator */}
        {extraFilters && <div className="h-4 w-px bg-neutral-200 mx-0.5 hidden sm:block" />}

        {/* Advanced filters toggle */}
        {extraFilters && (
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              showAdvanced
                ? 'bg-neutral-800 text-white'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            Filtros
            {activeExtraCount != null && activeExtraCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-[10px] font-bold text-white">
                {activeExtraCount}
              </span>
            )}
            {showAdvanced ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        )}

        {/* Active chips */}
        {periodChip && (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-blue-50 text-blue-700 border border-blue-100 font-medium">
            {periodChip}
            <button
              type="button"
              onClick={() => {
                setActivePreset(defaultPreset);
                if (defaultPreset !== 'custom') {
                  const dates = getPresetDates(defaultPreset);
                  onPeriodChange(dates.from, dates.to);
                }
              }}
              className="ml-0.5 hover:text-blue-900"
              aria-label="Remover filtro de período"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}

        {/* Clear all */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="ml-auto flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-600 transition-colors"
          >
            <X className="h-3 w-3" />
            Limpar
          </button>
        )}
      </div>

      {/* ── Expanded section: custom dates + extra filters ── */}
      {showAdvanced && (
        <div className="border-t border-neutral-100 px-4 py-3 flex flex-wrap items-end gap-3 bg-neutral-50">
          {/* Custom date range */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500 font-medium whitespace-nowrap">De</span>
            <input
              type="date"
              value={period.from}
              max={period.to || today}
              onChange={(e) => handleFromChange(e.target.value)}
              className="border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-900 bg-white focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark outline-none"
            />
            <span className="text-xs text-neutral-500 font-medium">até</span>
            <input
              type="date"
              value={period.to}
              min={period.from || undefined}
              max={today}
              onChange={(e) => handleToChange(e.target.value)}
              className="border border-neutral-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-900 bg-white focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark outline-none"
            />
          </div>

          {/* Extra filters slot */}
          {extraFilters && (
            <>
              <div className="h-6 w-px bg-neutral-200 hidden sm:block" />
              <div className="flex flex-wrap gap-2">{extraFilters}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
