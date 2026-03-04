import React, { useState, useEffect, useRef } from 'react';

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
    const d = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: d.toISOString().slice(0, 10), to: toDate };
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
}

const presets: Array<{ key: PeriodPreset; label: string }> = [
  { key: '7d', label: '7 dias' },
  { key: '30d', label: '30 dias' },
  { key: 'month', label: 'Este mês' },
  { key: '3m', label: '3 meses' },
  { key: 'custom', label: 'Personalizado' },
];

const today = new Date().toISOString().slice(0, 10);

export function FilterBar({
  period,
  onPeriodChange,
  defaultPreset = '30d',
  extraFilters,
  hasActiveFilters,
  onClearFilters,
}: FilterBarProps) {
  const [activePreset, setActivePreset] = useState<PeriodPreset>(defaultPreset);
  const isInitialMount = useRef(true);

  // Inicializa com o preset padrão na montagem
  useEffect(() => {
    if (defaultPreset !== 'custom') {
      const dates = getPresetDates(defaultPreset);
      onPeriodChange(dates.from, dates.to);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Quando o pai limpa o período (ex.: "Limpar filtros"), refletir no preset ativo.
  // No primeiro render, não forçar "Personalizado" se defaultPreset é "Este mês" e o período ainda está vazio (evita flash).
  useEffect(() => {
    const periodEmpty = !period.from && !period.to;
    if (periodEmpty && (defaultPreset === 'custom' || !isInitialMount.current)) {
      setActivePreset('custom');
    }
    isInitialMount.current = false;
  }, [period.from, period.to, defaultPreset]);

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

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm px-3 py-3 sm:px-6 sm:py-5 flex flex-col gap-3 sm:gap-5 min-w-0 w-full max-w-full overflow-hidden">
      {/* Período */}
      <div className="flex flex-col gap-2 sm:gap-3 min-w-0">
        <span className="text-xs sm:text-sm font-medium text-gray-700">Período</span>
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {presets.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => handlePresetClick(key)}
              className={
                activePreset === key
                  ? 'px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium bg-gray-900 text-white shadow-sm transition-colors'
                  : 'px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 hover:bg-gray-100 hover:border-gray-300 transition-colors'
              }
            >
              {label}
            </button>
          ))}
        </div>
        {activePreset === 'custom' && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mt-0.5 pt-0.5 sm:pt-1">
            <span className="text-xs sm:text-sm text-gray-500">De</span>
            <input
              type="date"
              value={period.from}
              max={period.to || today}
              onChange={(e) => handleFromChange(e.target.value)}
              className="border border-gray-200 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm text-gray-900 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none min-w-0"
            />
            <span className="text-xs sm:text-sm text-gray-500">até</span>
            <input
              type="date"
              value={period.to}
              min={period.from || undefined}
              max={today}
              onChange={(e) => handleToChange(e.target.value)}
              className="border border-gray-200 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm text-gray-900 bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none min-w-0"
            />
          </div>
        )}
      </div>

      {/* Filtros adicionais */}
      {extraFilters && (
        <div className="flex flex-col gap-1.5 sm:gap-3 min-w-0 pt-2.5 sm:pt-4 border-t border-gray-100">
          <span className="text-xs sm:text-sm font-medium text-gray-700">Filtros</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-3 w-full min-w-0">
            {extraFilters}
          </div>
        </div>
      )}

      {hasActiveFilters && (
        <div className="flex justify-end pt-1.5 sm:pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={onClearFilters}
            className="text-xs text-gray-500 hover:text-gray-700 transition-colors py-0.5"
          >
            Limpar filtros
          </button>
        </div>
      )}
    </div>
  );
}
