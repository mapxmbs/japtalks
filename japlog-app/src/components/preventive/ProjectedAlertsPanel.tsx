import React, { useState } from 'react';
import { differenceInDays } from 'date-fns';
import { AlertTriangle, Fuel, Info, Check } from 'lucide-react';
import type { Alert } from '@/types/vehicle';

interface NextDueItem {
  plan: {
    id: string;
    description: string;
    nextDueDate?: string;
    nextDueKm?: number;
    intervalKm?: number;
    intervalMonths?: number;
    vehicle?: { plate: string; brand: string; model: string; currentMileage?: number };
  };
  dueBy: 'date' | 'km';
  nextDueDate?: string;
  nextDueKm?: number;
  vehicleMileage?: number;
}

interface ProjectedAlertsPanelProps {
  nextDue: NextDueItem[];
  error?: boolean;
  alerts: Alert[];
  resolvingIds: Set<string>;
  onResolveAlert: (id: string) => void;
  onResolveAll: () => void;
}

type AlertStatus = 'overdue' | 'soon' | 'scheduled';

function getStatus(item: NextDueItem): AlertStatus {
  const today = new Date();
  if (item.dueBy === 'date' && item.nextDueDate) {
    const diff = differenceInDays(new Date(item.nextDueDate), today);
    if (diff < 0) return 'overdue';
    if (diff <= 30) return 'soon';
    return 'scheduled';
  }
  if (item.dueBy === 'km' && item.nextDueKm != null && item.vehicleMileage != null) {
    const rem = item.nextDueKm - item.vehicleMileage;
    if (rem <= 0) return 'overdue';
    if (rem <= 2000) return 'soon';
    return 'scheduled';
  }
  return 'scheduled';
}

function getProgress(item: NextDueItem): number {
  if (item.dueBy === 'date' && item.nextDueDate && item.plan.intervalMonths) {
    const total = item.plan.intervalMonths * 30;
    const remaining = differenceInDays(new Date(item.nextDueDate), new Date());
    const elapsed = total - remaining;
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  }
  if (item.dueBy === 'km' && item.nextDueKm != null && item.vehicleMileage != null && item.plan.intervalKm) {
    const remaining = item.nextDueKm - item.vehicleMileage;
    const elapsed = item.plan.intervalKm - remaining;
    return Math.min(100, Math.max(0, (elapsed / item.plan.intervalKm) * 100));
  }
  return 50;
}

function statusBadge(status: AlertStatus) {
  switch (status) {
    case 'overdue':
      return { label: 'Atrasado', bg: 'bg-red-100', text: 'text-red-700' };
    case 'soon':
      return { label: 'Em breve', bg: 'bg-amber-100', text: 'text-amber-700' };
    case 'scheduled':
      return { label: 'Agendado', bg: 'bg-emerald-100', text: 'text-emerald-700' };
  }
}

function barColor(pct: number): string {
  if (pct >= 85) return 'bg-red-500';
  if (pct >= 60) return 'bg-amber-500';
  return 'bg-emerald-500';
}

function statusText(item: NextDueItem, status: AlertStatus): string {
  const today = new Date();
  if (item.dueBy === 'date' && item.nextDueDate) {
    const diff = differenceInDays(new Date(item.nextDueDate), today);
    if (status === 'overdue') return `${Math.abs(diff)} dias em atraso`;
    if (status === 'soon') return `Vence em ${diff} dias`;
    return `Vence em ${diff} dias`;
  }
  if (item.dueBy === 'km' && item.nextDueKm != null && item.vehicleMileage != null) {
    const rem = item.nextDueKm - item.vehicleMileage;
    if (rem <= 0) return `${Math.abs(rem).toLocaleString('pt-BR')} km em atraso`;
    return `Em ${rem.toLocaleString('pt-BR')} km`;
  }
  return '—';
}

type DueByFilter = 'all' | 'km' | 'date';
type PanelTab = 'pending' | 'projected';

const VISIBLE_DEFAULT = 5;

const severityConfig: Record<string, { bg: string; text: string; icon: typeof AlertTriangle }> = {
  danger: { bg: 'bg-red-100', text: 'text-red-600', icon: AlertTriangle },
  warning: { bg: 'bg-amber-100', text: 'text-amber-600', icon: Fuel },
  info: { bg: 'bg-blue-100', text: 'text-blue-600', icon: Info },
};

export const ProjectedAlertsPanel: React.FC<ProjectedAlertsPanelProps> = ({
  nextDue,
  error,
  alerts,
  resolvingIds,
  onResolveAlert,
  onResolveAll,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [dueByFilter, setDueByFilter] = useState<DueByFilter>('all');
  const [activeTab, setActiveTab] = useState<PanelTab>('pending');
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [expandedAlertId, setExpandedAlertId] = useState<string | null>(null);

  const filtered = dueByFilter === 'all' ? nextDue : nextDue.filter((i) => i.dueBy === dueByFilter);
  const visible = showAll ? filtered : filtered.slice(0, VISIBLE_DEFAULT);
  const visibleAlerts = showAllAlerts ? alerts : alerts.slice(0, VISIBLE_DEFAULT);

  return (
    <div className="bg-white rounded-xl border-0 shadow-card overflow-hidden">
      {/* Tab header */}
      <div className="flex border-b border-zinc-200">
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`flex-1 px-3 py-3 text-xs font-semibold text-center transition-colors relative ${
            activeTab === 'pending'
              ? 'text-zinc-900'
              : 'text-zinc-400 hover:text-zinc-600'
          }`}
        >
          Pendentes
          {alerts.length > 0 && (
            <span className="ml-1 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-100 text-red-700">
              {alerts.length}
            </span>
          )}
          {activeTab === 'pending' && (
            <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-zinc-900 rounded-full" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('projected')}
          className={`flex-1 px-3 py-3 text-xs font-semibold text-center transition-colors relative ${
            activeTab === 'projected'
              ? 'text-zinc-900'
              : 'text-zinc-400 hover:text-zinc-600'
          }`}
        >
          Projetados
          {activeTab === 'projected' && (
            <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-zinc-900 rounded-full" />
          )}
        </button>
      </div>

      {activeTab === 'pending' ? (
        <>
          {/* Resolve all */}
          {alerts.length > 0 && (
            <div className="px-4 py-2 border-b border-zinc-100 flex justify-end">
              <button
                onClick={onResolveAll}
                className="text-[11px] text-emerald-600 hover:text-emerald-700 font-medium transition"
              >
                Resolver todos
              </button>
            </div>
          )}

          {/* Pending alerts list */}
          {alerts.length === 0 ? (
            <div className="p-6 text-center text-sm text-zinc-400">
              Nenhum alerta pendente.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 max-h-[60vh] overflow-y-auto">
              {visibleAlerts.map((alert) => {
                const config = severityConfig[alert.type] ?? severityConfig['warning']!;
                const Icon = config.icon;
                const isResolving = resolvingIds.has(alert.id);
                const isExpanded = expandedAlertId === alert.id;
                return (
                  <div key={alert.id} className="group">
                    <div
                      className="px-4 py-3 flex items-start gap-3 hover:bg-zinc-50 transition cursor-pointer"
                      onClick={() => setExpandedAlertId(isExpanded ? null : alert.id)}
                    >
                      <div
                        className={`w-7 h-7 rounded-full ${config.bg} ${config.text} flex items-center justify-center shrink-0 mt-0.5`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-zinc-900 leading-tight">{alert.title}</p>
                        {!isExpanded && (
                          <p className="text-[11px] text-zinc-500 leading-tight mt-0.5 line-clamp-2">{alert.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] text-zinc-400 whitespace-nowrap">
                          {new Date(alert.time).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); onResolveAlert(alert.id); }}
                          disabled={isResolving}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-emerald-50 text-emerald-600 hover:text-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Marcar como resolvido"
                        >
                          {isResolving ? (
                            <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="px-4 pb-3 ml-10 space-y-1.5">
                        <p className="text-[11px] text-zinc-600 leading-relaxed">{alert.description}</p>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-zinc-400">
                          <span>
                            Criado em {new Date(alert.time).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                          </span>
                          {alert.alertType && (
                            <span className="px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 font-medium">
                              {{
                                fuel_consumption_deviation: 'Desvio de consumo',
                                fuel_transaction_denied: 'Abastecimento negado',
                                preventive_overdue: 'Revisão atrasada',
                                maintenance_overdue: 'Manutenção atrasada',
                                warranty_expiring: 'Garantia expirando',
                              }[alert.alertType] ?? alert.alertType.replace(/_/g, ' ')}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Show more/less */}
          {alerts.length > VISIBLE_DEFAULT && (
            <div className="px-4 py-2.5 border-t border-zinc-100 bg-zinc-50">
              <button
                type="button"
                onClick={() => setShowAllAlerts((s) => !s)}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
              >
                {showAllAlerts ? 'Ver menos' : `Ver todos (${alerts.length}) →`}
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Projected alerts sub-header */}
          <div className="px-4 py-3 border-b border-zinc-100">
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
              Próximas 30 dias
            </p>
            <div className="flex gap-1 mt-2">
              {(['all', 'km', 'date'] as DueByFilter[]).map((key) => {
                const label = key === 'all' ? 'Todas' : key === 'km' ? 'Por KM' : 'Por tempo';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => { setDueByFilter(key); setShowAll(false); }}
                    className={`text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                      dueByFilter === key
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Projected items */}
          {nextDue.length === 0 ? (
            <div className="p-6 text-center text-sm text-zinc-400">
              {error ? 'Erro ao carregar.' : 'Nenhum alerta projetado.'}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {visible.map((item) => {
                const status = getStatus(item);
                const pct = getProgress(item);
                const badge = statusBadge(status);
                const stText = statusText(item, status);
                return (
                  <div key={item.plan.id} className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <span className="font-bold text-xs text-zinc-900 block truncate">
                          {item.plan.vehicle?.plate ?? '—'}
                        </span>
                        <span className="text-xs text-zinc-500 truncate block">
                          {item.plan.description}
                        </span>
                      </div>
                      <span
                        className={`flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden mb-1">
                      <div
                        className={`h-full rounded-full ${barColor(pct)}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-zinc-400">{stText}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer */}
          {nextDue.length > VISIBLE_DEFAULT && (
            <div className="px-5 py-3 border-t border-zinc-100 bg-zinc-50">
              <button
                type="button"
                onClick={() => setShowAll((s) => !s)}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
              >
                {showAll ? 'Ver menos' : `Ver todos os alertas (${nextDue.length}) →`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
