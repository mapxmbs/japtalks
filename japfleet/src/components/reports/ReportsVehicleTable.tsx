import React, { useState } from 'react';
import { ArrowUpDown, ChevronUp, ChevronDown, Eye, Truck } from 'lucide-react';
import { Card } from '../ui/Card';
import type { ReportsVehicleRow } from '../../types/vehicle';

interface Props {
  rows: ReportsVehicleRow[];
  loading: boolean;
  onViewVehicle?: (vehicleId: string) => void;
}

type SortKey = 'totalCost' | 'fuelCost' | 'maintenanceCost' | 'finesCost' | 'avgCostPerKm';
type SortDir = 'asc' | 'desc';

const fmtBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const MAIN_PROBLEM_COLORS: Record<string, string> = {
  Corretiva: 'bg-red-50 text-red-700 border border-red-100',
  Preventiva: 'bg-amber-50 text-amber-700 border border-amber-100',
  Inspeção: 'bg-blue-50 text-blue-700 border border-blue-100',
};

function badgeClass(mainProblem: string): string {
  for (const [key, cls] of Object.entries(MAIN_PROBLEM_COLORS)) {
    if (mainProblem.includes(key)) return cls;
  }
  return 'bg-zinc-100 text-zinc-700 border border-zinc-200';
}

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
  return sortDir === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />;
}

export const ReportsVehicleTable: React.FC<Props> = ({ rows, loading, onViewVehicle }) => {
  const [sortKey, setSortKey] = useState<SortKey>('totalCost');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(d => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const sorted = [...rows].sort((a, b) => {
    const aVal = a[sortKey] ?? -1;
    const bVal = b[sortKey] ?? -1;
    return sortDir === 'desc' ? bVal - aVal : aVal - bVal;
  });

  const SortableHeader = ({
    col,
    label,
    align = 'right',
  }: {
    col: SortKey;
    label: string;
    align?: 'left' | 'right';
  }) => (
    <th
      className={`px-4 py-3 cursor-pointer select-none hover:bg-zinc-100 transition-colors ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
      onClick={() => handleSort(col)}
    >
      <div
        className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : 'justify-start'}`}
      >
        <span>{label}</span>
        <SortIcon col={col} sortKey={sortKey} sortDir={sortDir} />
      </div>
    </th>
  );

  if (loading) {
    return (
      <Card title="Veículos Mais Caros (Período)">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 font-semibold border-b border-zinc-100">
              <tr>
                <th className="px-4 py-3 text-left">Veículo</th>
                <th className="px-4 py-3 text-right">Custo Total</th>
                <th className="px-4 py-3 text-right">Combustível</th>
                <th className="px-4 py-3 text-right">Manutenção</th>
                <th className="px-4 py-3 text-right">Multas</th>
                <th className="px-4 py-3 text-right">Custo/km</th>
                <th className="px-4 py-3 text-left">Problema Principal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j} className="px-4 py-4">
                      <div className="h-4 bg-zinc-100 animate-pulse rounded" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  }

  return (
    <Card title="Veículos Mais Caros (Período)">
      {sorted.length === 0 ? (
        <div className="py-12 text-center text-sm text-zinc-400">
          Nenhum dado de custo disponível para o período selecionado.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 font-semibold border-b border-zinc-100">
              <tr>
                <th className="px-4 py-3 text-left">Veículo</th>
                <th className="px-4 py-3 text-center">Manutenções</th>
                <SortableHeader col="totalCost" label="Custo Total" />
                <SortableHeader col="fuelCost" label="Combustível" />
                <SortableHeader col="maintenanceCost" label="Manutenção" />
                <SortableHeader col="finesCost" label="Multas" />
                <SortableHeader col="avgCostPerKm" label="R$/km" />
                <th className="px-4 py-3 text-left">Problema Principal</th>
                {onViewVehicle && <th className="px-4 py-3 text-right">Ação</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {sorted.map((row, idx) => (
                <tr key={row.vehicleId} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <Truck className="w-4 h-4 text-blue-500" />
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-900">{row.plate}</div>
                        <div className="text-xs text-zinc-500">
                          {row.brand} {row.model} · {row.year}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-zinc-600 tabular-nums">
                    {row.maintenanceCount}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-zinc-900 tabular-nums">
                    {fmtBRL(row.totalCost)}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-600 tabular-nums">
                    {fmtBRL(row.fuelCost)}
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-600 tabular-nums">
                    {fmtBRL(row.maintenanceCost)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className={row.finesCost > 0 ? 'text-orange-600 font-medium' : 'text-zinc-400'}>
                      {row.finesCost > 0 ? fmtBRL(row.finesCost) : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-600 tabular-nums">
                    {row.avgCostPerKm !== null
                      ? `R$ ${row.avgCostPerKm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${badgeClass(
                        row.mainProblem,
                      )}`}
                    >
                      {row.mainProblem}
                    </span>
                  </td>
                  {onViewVehicle && (
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onViewVehicle(row.vehicleId)}
                        className="text-zinc-400 hover:text-blue-600 transition-colors"
                        title="Ver detalhes"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};
