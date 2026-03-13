import React, { useState } from 'react';
import { ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { Badge } from '../ui/Badge';
import type { FuelAuditEntry } from '../../types/vehicle';

interface Props {
  entries: FuelAuditEntry[];
  loading: boolean;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  onSort: (field: string) => void;
}

const severityColor: Record<string, string> = {
  high: 'border-l-red-500',
  medium: 'border-l-yellow-400',
  low: 'border-l-blue-400',
};

const severityBadge: Record<string, 'error' | 'warning' | 'info'> = {
  high: 'error',
  medium: 'warning',
  low: 'info',
};

function fmtDate(d: string) {
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
      + ' ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return d;
  }
}

function fmtCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function SortHeader({ label, field, sortBy, sortDir, onSort }: {
  label: string; field: string; sortBy: string; sortDir: string; onSort: (f: string) => void;
}) {
  const active = sortBy === field;
  return (
    <th
      className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer select-none hover:text-gray-700 whitespace-nowrap"
      onClick={() => onSort(field)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active && (sortDir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
      </span>
    </th>
  );
}

export const FuelAuditTable: React.FC<Props> = ({ entries, loading, sortBy, sortDir, onSort }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 text-center">
        <div className="animate-pulse text-sm text-gray-400">Carregando dados de auditoria...</div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 text-center">
        <p className="text-sm text-gray-400">Nenhum abastecimento encontrado no período.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Desktop table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-8" />
              <SortHeader label="Data" field="refuelDate" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Veículo</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Motorista</th>
              <SortHeader label="Litros" field="liters" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <SortHeader label="Valor" field="amount" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <SortHeader label="Preço/L" field="pricePerLiter" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <SortHeader label="Desvio" field="consumptionDeviation" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Posto</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fonte</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Anomalias</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {entries.map((e) => {
              const maxSeverity = e.anomalies.reduce<string>((max, a) => {
                const order = { high: 3, medium: 2, low: 1 };
                return (order[a.severity as keyof typeof order] ?? 0) > (order[max as keyof typeof order] ?? 0) ? a.severity : max;
              }, '');
              const borderClass = maxSeverity ? severityColor[maxSeverity] : 'border-l-transparent';

              return (
                <tr
                  key={e.id}
                  className={`border-l-4 ${borderClass} hover:bg-gray-50 cursor-pointer transition-colors`}
                  onClick={() => setExpandedId(expandedId === e.id ? null : e.id)}
                >
                  <td className="px-3 py-2.5 text-center">
                    {e.anomalies.length > 0 && (
                      <AlertTriangle className="w-4 h-4 text-amber-500 inline" />
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{fmtDate(e.refuelDate)}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-gray-900">{e.vehiclePlate}</div>
                    <div className="text-xs text-gray-400">{e.vehicleModel}</div>
                  </td>
                  <td className="px-3 py-2.5 text-gray-700 max-w-[140px] truncate">{e.driverName || '—'}</td>
                  <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{e.liters.toFixed(1)} L</td>
                  <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">{fmtCurrency(e.amount)}</td>
                  <td className="px-3 py-2.5 text-gray-700 whitespace-nowrap">
                    {e.pricePerLiter != null ? `R$ ${e.pricePerLiter.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {e.consumptionDeviation != null ? (
                      <span className={e.consumptionDeviation >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                        {e.consumptionDeviation > 0 ? '+' : ''}{e.consumptionDeviation.toFixed(1)}%
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-gray-700 max-w-[160px] truncate">{e.stationName || '—'}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant={e.source === 'veloe' ? 'info' : 'neutral'}>
                      {e.source === 'veloe' ? 'Veloe' : 'Manual'}
                    </Badge>
                    {e.veloeStatus === 'NEGADA' && (
                      <Badge variant="error" className="ml-1">Negada</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {e.anomalies.map((a, i) => (
                        <Badge key={i} variant={severityBadge[a.severity]} size="sm">
                          {a.label}
                        </Badge>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="lg:hidden divide-y divide-gray-100">
        {entries.map((e) => {
          const maxSeverity = e.anomalies.reduce<string>((max, a) => {
            const order = { high: 3, medium: 2, low: 1 };
            return (order[a.severity as keyof typeof order] ?? 0) > (order[max as keyof typeof order] ?? 0) ? a.severity : max;
          }, '');
          const borderClass = maxSeverity ? severityColor[maxSeverity] : 'border-l-transparent';
          const isExpanded = expandedId === e.id;

          return (
            <div
              key={e.id}
              className={`border-l-4 ${borderClass} p-4 cursor-pointer`}
              onClick={() => setExpandedId(isExpanded ? null : e.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium text-gray-900">{e.vehiclePlate} <span className="text-gray-400 text-xs">{e.vehicleModel}</span></div>
                  <div className="text-xs text-gray-500 mt-0.5">{fmtDate(e.refuelDate)}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-gray-900">{fmtCurrency(e.amount)}</div>
                  <div className="text-xs text-gray-400">{e.liters.toFixed(1)} L</div>
                </div>
              </div>

              {e.anomalies.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {e.anomalies.map((a, i) => (
                    <Badge key={i} variant={severityBadge[a.severity]} size="sm">
                      {a.label}
                    </Badge>
                  ))}
                </div>
              )}

              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5 text-xs text-gray-600">
                  {e.driverName && <div><span className="font-medium">Motorista:</span> {e.driverName}</div>}
                  {e.stationName && <div><span className="font-medium">Posto:</span> {e.stationName}</div>}
                  {e.pricePerLiter != null && <div><span className="font-medium">Preço/L:</span> R$ {e.pricePerLiter.toFixed(2)}</div>}
                  {e.consumptionDeviation != null && (
                    <div>
                      <span className="font-medium">Desvio:</span>{' '}
                      <span className={e.consumptionDeviation >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {e.consumptionDeviation > 0 ? '+' : ''}{e.consumptionDeviation.toFixed(1)}%
                      </span>
                    </div>
                  )}
                  {e.odometerKm != null && <div><span className="font-medium">Odômetro:</span> {e.odometerKm.toLocaleString('pt-BR')} km</div>}
                  {e.kmTraveled != null && <div><span className="font-medium">Km rodados:</span> {e.kmTraveled.toLocaleString('pt-BR')} km</div>}
                  {e.effectiveAverage != null && <div><span className="font-medium">Consumo:</span> {e.effectiveAverage.toFixed(2)} km/L</div>}
                  <div><span className="font-medium">Fonte:</span> {e.source === 'veloe' ? 'Veloe' : 'Manual'} {e.veloeStatus === 'NEGADA' ? '(Negada)' : ''}</div>
                  {e.anomalies.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {e.anomalies.map((a, i) => (
                        <div key={i} className="text-xs text-gray-500 pl-2 border-l-2 border-gray-200">{a.detail}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
