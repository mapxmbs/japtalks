import React, { useState } from 'react';
import { ChevronDown, ChevronUp, AlertTriangle, ChevronRight } from 'lucide-react';
import { Badge } from '../ui/Badge';
import type { FuelAuditEntry } from '../../types/vehicle';

interface Props {
  entries: FuelAuditEntry[];
  loading: boolean;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  onSort: (field: string) => void;
}

const severityBorder: Record<string, string> = {
  high: 'border-l-red-500',
  medium: 'border-l-amber-400',
  low: 'border-l-blue-300',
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

function getMaxSeverity(anomalies: FuelAuditEntry['anomalies']): string {
  return anomalies.reduce<string>((max, a) => {
    const order: Record<string, number> = { high: 3, medium: 2, low: 1 };
    return (order[a.severity] ?? 0) > (order[max] ?? 0) ? a.severity : max;
  }, '');
}

function SortHeader({ label, field, sortBy, sortDir, onSort }: {
  label: string; field: string; sortBy: string; sortDir: string; onSort: (f: string) => void;
}) {
  const active = sortBy === field;
  return (
    <th
      className="px-2 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider cursor-pointer select-none hover:text-gray-700 whitespace-nowrap"
      onClick={() => onSort(field)}
    >
      <span className="inline-flex items-center gap-0.5">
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
        <table className="w-full text-[13px]">
          <thead className="bg-gray-50/80 border-b border-gray-200 sticky top-0 z-10">
            <tr>
              <th className="w-7 px-1" />
              <SortHeader label="Data" field="refuelDate" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <th className="px-2 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Veículo</th>
              <SortHeader label="Litros" field="liters" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <SortHeader label="Valor" field="amount" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <SortHeader label="R$/L" field="pricePerLiter" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <SortHeader label="Desvio" field="consumptionDeviation" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
              <th className="px-2 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Posto</th>
              <th className="px-2 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Anomalias</th>
              <th className="w-7" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {entries.map((e) => {
              const maxSev = getMaxSeverity(e.anomalies);
              const borderClass = maxSev ? severityBorder[maxSev] : 'border-l-transparent';
              const isExpanded = expandedId === e.id;

              return (
                <React.Fragment key={e.id}>
                  <tr
                    className={`border-l-[3px] ${borderClass} hover:bg-gray-50/60 cursor-pointer transition-colors ${isExpanded ? 'bg-gray-50/40' : ''}`}
                    onClick={() => setExpandedId(isExpanded ? null : e.id)}
                  >
                    <td className="px-1 py-1.5 text-center">
                      {e.anomalies.length > 0 && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 inline" />}
                    </td>
                    <td className="px-2 py-1.5 text-gray-600 whitespace-nowrap text-xs">{fmtDate(e.refuelDate)}</td>
                    <td className="px-2 py-1.5">
                      <span className="font-semibold text-gray-900 text-xs">{e.vehiclePlate}</span>
                      <span className="text-[11px] text-gray-400 ml-1.5">{e.vehicleModel}</span>
                    </td>
                    <td className="px-2 py-1.5 text-gray-700 whitespace-nowrap tabular-nums">{e.liters.toFixed(1)}</td>
                    <td className="px-2 py-1.5 text-gray-700 whitespace-nowrap tabular-nums">{fmtCurrency(e.amount)}</td>
                    <td className="px-2 py-1.5 text-gray-600 whitespace-nowrap tabular-nums">
                      {e.pricePerLiter != null ? e.pricePerLiter.toFixed(2) : '—'}
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap tabular-nums">
                      {e.consumptionDeviation != null ? (
                        <span className={`text-xs font-semibold ${e.consumptionDeviation >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                          {e.consumptionDeviation > 0 ? '+' : ''}{e.consumptionDeviation.toFixed(1)}%
                        </span>
                      ) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-2 py-1.5 text-gray-600 max-w-[130px] truncate text-xs">{e.stationName || '—'}</td>
                    <td className="px-2 py-1.5">
                      {e.anomalies.length > 0 ? (
                        <div className="flex flex-wrap gap-0.5">
                          {e.anomalies.slice(0, 2).map((a, i) => (
                            <Badge key={i} variant={severityBadge[a.severity]} size="sm" className="text-[10px] px-1.5 py-0">
                              {a.label}
                            </Badge>
                          ))}
                          {e.anomalies.length > 2 && (
                            <Badge variant="neutral" size="sm" className="text-[10px] px-1.5 py-0">
                              +{e.anomalies.length - 2}
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-1 py-1.5 text-center">
                      <ChevronRight className={`w-3.5 h-3.5 text-gray-300 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </td>
                  </tr>
                  {/* Expanded detail row */}
                  {isExpanded && (
                    <tr className="bg-gray-50/70 border-l-[3px] border-l-gray-200">
                      <td colSpan={10} className="px-4 py-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-2 text-xs">
                          <Detail label="Motorista" value={e.driverName} />
                          <Detail label="Fonte" value={e.source === 'veloe' ? `Veloe${e.veloeStatus === 'NEGADA' ? ' (Negada)' : ''}` : 'Manual'} />
                          <Detail label="Combustível" value={e.fuelType} />
                          <Detail label="Odômetro" value={e.odometerKm != null ? `${e.odometerKm.toLocaleString('pt-BR')} km` : null} />
                          <Detail label="Km rodados" value={e.kmTraveled != null ? `${e.kmTraveled.toLocaleString('pt-BR')} km` : null} />
                          <Detail label="Consumo real" value={e.effectiveAverage != null ? `${e.effectiveAverage.toFixed(2)} km/L` : null} />
                          <Detail label="Consumo padrão" value={e.standardAverage != null ? `${e.standardAverage.toFixed(2)} km/L` : null} />
                          <Detail label="Custo/km" value={e.costPerKm != null ? fmtCurrency(e.costPerKm) : null} />
                          <Detail label="Endereço" value={e.gasStationAddress} className="col-span-2" />
                          {e.createdByUser && <Detail label="Cadastrado por" value={e.createdByUser} />}
                        </div>
                        {e.anomalies.length > 0 && (
                          <div className="mt-3 pt-2 border-t border-gray-200 space-y-1">
                            <span className="text-[10px] font-semibold text-gray-500 uppercase">Detalhes das anomalias</span>
                            {e.anomalies.map((a, i) => (
                              <div key={i} className="flex items-start gap-2 text-xs">
                                <Badge variant={severityBadge[a.severity]} size="sm" className="text-[10px] px-1.5 py-0 shrink-0 mt-0.5">
                                  {a.severity === 'high' ? 'ALTO' : a.severity === 'medium' ? 'MÉDIO' : 'BAIXO'}
                                </Badge>
                                <span className="text-gray-600">{a.detail}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="lg:hidden divide-y divide-gray-100">
        {entries.map((e) => {
          const maxSev = getMaxSeverity(e.anomalies);
          const borderClass = maxSev ? severityBorder[maxSev] : 'border-l-transparent';
          const isExpanded = expandedId === e.id;

          return (
            <div
              key={e.id}
              className={`border-l-[3px] ${borderClass} p-3 cursor-pointer`}
              onClick={() => setExpandedId(isExpanded ? null : e.id)}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {e.anomalies.length > 0 && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                  <div className="min-w-0">
                    <span className="font-semibold text-gray-900 text-sm">{e.vehiclePlate}</span>
                    <span className="text-xs text-gray-400 ml-1">{fmtDate(e.refuelDate)}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-gray-900 text-sm">{fmtCurrency(e.amount)}</div>
                  <div className="text-[11px] text-gray-400">{e.liters.toFixed(1)} L · R$ {e.pricePerLiter?.toFixed(2) ?? '—'}/L</div>
                </div>
              </div>

              {e.anomalies.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {e.anomalies.map((a, i) => (
                    <Badge key={i} variant={severityBadge[a.severity]} size="sm" className="text-[10px]">
                      {a.label}
                    </Badge>
                  ))}
                </div>
              )}

              {isExpanded && (
                <div className="mt-2 pt-2 border-t border-gray-100 space-y-1 text-xs text-gray-600">
                  {e.driverName && <div><span className="font-medium text-gray-500">Motorista:</span> {e.driverName}</div>}
                  {e.stationName && <div><span className="font-medium text-gray-500">Posto:</span> {e.stationName}</div>}
                  {e.consumptionDeviation != null && (
                    <div>
                      <span className="font-medium text-gray-500">Desvio:</span>{' '}
                      <span className={e.consumptionDeviation >= 0 ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                        {e.consumptionDeviation > 0 ? '+' : ''}{e.consumptionDeviation.toFixed(1)}%
                      </span>
                    </div>
                  )}
                  {e.odometerKm != null && <div><span className="font-medium text-gray-500">Odômetro:</span> {e.odometerKm.toLocaleString('pt-BR')} km</div>}
                  {e.effectiveAverage != null && <div><span className="font-medium text-gray-500">Consumo:</span> {e.effectiveAverage.toFixed(2)} km/L</div>}
                  <div><span className="font-medium text-gray-500">Fonte:</span> {e.source === 'veloe' ? 'Veloe' : 'Manual'} {e.veloeStatus === 'NEGADA' ? '(Negada)' : ''}</div>
                  {e.anomalies.length > 0 && (
                    <div className="mt-1.5 space-y-0.5">
                      {e.anomalies.map((a, i) => (
                        <div key={i} className="text-[11px] text-gray-500 pl-2 border-l-2 border-gray-200">{a.detail}</div>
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

function Detail({ label, value, className }: { label: string; value: string | null | undefined; className?: string }) {
  if (!value) return null;
  return (
    <div className={className}>
      <span className="font-medium text-gray-400">{label}:</span>{' '}
      <span className="text-gray-700">{value}</span>
    </div>
  );
}
