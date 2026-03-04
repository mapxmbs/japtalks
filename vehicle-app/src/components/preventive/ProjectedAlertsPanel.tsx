import React, { useState } from 'react';
import { differenceInDays } from 'date-fns';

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
      return { label: 'Em breve', bg: 'bg-yellow-100', text: 'text-yellow-700' };
    case 'scheduled':
      return { label: 'Agendado', bg: 'bg-green-100', text: 'text-green-700' };
  }
}

function barColor(pct: number): string {
  if (pct >= 85) return 'bg-red-500';
  if (pct >= 60) return 'bg-yellow-500';
  return 'bg-green-500';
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

const VISIBLE_DEFAULT = 5;

export const ProjectedAlertsPanel: React.FC<ProjectedAlertsPanelProps> = ({ nextDue, error }) => {
  const [showAll, setShowAll] = useState(false);
  const [dueByFilter, setDueByFilter] = useState<DueByFilter>('all');

  const filtered = dueByFilter === 'all' ? nextDue : nextDue.filter((i) => i.dueBy === dueByFilter);
  const visible = showAll ? filtered : filtered.slice(0, VISIBLE_DEFAULT);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100">
        <h2 className="font-semibold text-gray-900 text-sm">Alertas Projetados</h2>
        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">
          Próximas 30 dias
        </p>
        {/* Filter tabs */}
        <div className="flex gap-1 mt-3">
          {(['all', 'km', 'date'] as DueByFilter[]).map((key) => {
            const label = key === 'all' ? 'Todas' : key === 'km' ? 'Por KM' : 'Por tempo';
            return (
              <button
                key={key}
                type="button"
                onClick={() => { setDueByFilter(key); setShowAll(false); }}
                className={`text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                  dueByFilter === key
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Items */}
      {nextDue.length === 0 ? (
        <div className="p-6 text-center text-sm text-gray-400">
          {error ? 'Erro ao carregar.' : 'Nenhum alerta projetado.'}
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {visible.map((item) => {
            const status = getStatus(item);
            const pct = getProgress(item);
            const badge = statusBadge(status);
            const stText = statusText(item, status);
            return (
              <div key={item.plan.id} className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-gray-900 block truncate">
                      {item.plan.vehicle?.plate ?? '—'}
                    </span>
                    <span className="text-xs text-gray-500 truncate block">
                      {item.plan.description}
                    </span>
                  </div>
                  <span
                    className={`flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded font-semibold ${badge.bg} ${badge.text}`}
                  >
                    {badge.label}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden mb-1">
                  <div
                    className={`h-full rounded-full ${barColor(pct)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-400">{stText}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      {nextDue.length > VISIBLE_DEFAULT && (
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
          <button
            type="button"
            onClick={() => setShowAll((s) => !s)}
            className="text-xs text-green-600 hover:text-green-700 font-medium"
          >
            {showAll ? 'Ver menos' : `Ver todos os alertas (${nextDue.length}) →`}
          </button>
        </div>
      )}
    </div>
  );
};
