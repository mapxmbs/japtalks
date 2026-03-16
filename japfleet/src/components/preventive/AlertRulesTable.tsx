import React, { useState } from 'react';
import { PreventivePlan } from '@/types/vehicle';
import { Pencil, Trash2, Wrench } from 'lucide-react';
import { differenceInDays } from 'date-fns';

type RuleTypeFilter = 'all' | 'km' | 'time' | 'both';

interface AlertRulesTableProps {
  plans: PreventivePlan[];
  onToggle: (plan: PreventivePlan) => void;
  onEdit: (plan: PreventivePlan) => void;
  onDelete: (plan: PreventivePlan) => void;
}

function calcProgress(plan: PreventivePlan): number {
  if (plan.intervalKm && plan.lastKm != null && plan.vehicle?.currentMileage != null) {
    const elapsed = plan.vehicle.currentMileage - plan.lastKm;
    return Math.min(100, Math.max(0, (elapsed / plan.intervalKm) * 100));
  }
  if (plan.intervalMonths && plan.lastDate) {
    const elapsed = differenceInDays(new Date(), new Date(plan.lastDate));
    const total = plan.intervalMonths * 30;
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  }
  if (plan.nextDueKm != null && plan.vehicle?.currentMileage != null && plan.intervalKm) {
    const remaining = plan.nextDueKm - plan.vehicle.currentMileage;
    const elapsed = plan.intervalKm - remaining;
    return Math.min(100, Math.max(0, (elapsed / plan.intervalKm) * 100));
  }
  if (plan.nextDueDate && plan.intervalMonths) {
    const remaining = differenceInDays(new Date(plan.nextDueDate), new Date());
    const total = plan.intervalMonths * 30;
    const elapsed = total - remaining;
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  }
  return 0;
}

function progressColor(pct: number): string {
  if (pct >= 85) return 'bg-red-500';
  if (pct >= 60) return 'bg-yellow-500';
  return 'bg-green-500';
}

function limitLabel(plan: PreventivePlan): string {
  if (plan.intervalKm && plan.vehicle?.currentMileage != null && plan.nextDueKm != null) {
    const rem = plan.nextDueKm - plan.vehicle.currentMileage;
    if (rem <= 0) return 'Vencido por km';
    return `Notificar em ${rem.toLocaleString('pt-BR')} km`;
  }
  if (plan.intervalMonths && plan.nextDueDate) {
    const rem = differenceInDays(new Date(plan.nextDueDate), new Date());
    if (rem < 0) return `Vencido há ${Math.abs(rem)} dias`;
    return `Vence em ${rem} dias`;
  }
  if (plan.intervalKm) return `A cada ${plan.intervalKm.toLocaleString('pt-BR')} km`;
  if (plan.intervalMonths) return `A cada ${plan.intervalMonths} meses`;
  return '—';
}

function intervalLabel(plan: PreventivePlan): string {
  const parts: string[] = [];
  if (plan.intervalKm) parts.push(`${plan.intervalKm.toLocaleString('pt-BR')} km`);
  if (plan.intervalMonths) parts.push(`${plan.intervalMonths} meses`);
  return parts.length > 0 ? parts.join(' / ') : '—';
}

function typeLabel(plan: PreventivePlan): string {
  if (plan.intervalKm && plan.intervalMonths) return 'Km e Tempo';
  if (plan.intervalKm) return 'Por km';
  if (plan.intervalMonths) return 'Por tempo';
  return 'Manual';
}

export const AlertRulesTable: React.FC<AlertRulesTableProps> = ({
  plans,
  onToggle,
  onEdit,
  onDelete,
}) => {
  const [typeFilter, setTypeFilter] = useState<RuleTypeFilter>('all');

  if (plans.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
        <Wrench className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500 font-medium">Nenhuma regra cadastrada</p>
        <p className="text-sm text-gray-400 mt-1">
          Clique em "Adicionar Nova Regra" para configurar intervalos de manutenção.
        </p>
      </div>
    );
  }

  const filteredPlans =
    typeFilter === 'all'
      ? plans
      : typeFilter === 'km'
        ? plans.filter((p) => p.intervalKm != null && p.intervalMonths == null)
        : typeFilter === 'time'
          ? plans.filter((p) => p.intervalMonths != null && p.intervalKm == null)
          : plans.filter((p) => p.intervalKm != null && p.intervalMonths != null);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-700">Regras de Manutenção</h2>
        <div className="flex gap-1">
          {(['all', 'km', 'time', 'both'] as RuleTypeFilter[]).map((key) => {
            const label =
              key === 'all' ? 'Todas' :
              key === 'km' ? 'Por KM' :
              key === 'time' ? 'Por tempo' : 'KM e Tempo';
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`text-[11px] font-medium px-2 py-1 rounded transition-colors ${
                  typeFilter === key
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
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs text-gray-500 uppercase tracking-wider">
              <th className="px-5 py-3 font-medium w-12" />
              <th className="px-5 py-3 font-medium">Nome da Regra</th>
              <th className="px-5 py-3 font-medium">Tipo e Algo</th>
              <th className="px-5 py-3 font-medium">Limite de Notificação</th>
              <th className="px-5 py-3 font-medium w-20" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredPlans.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-gray-400">
                  Nenhuma regra encontrada para este filtro.
                </td>
              </tr>
            )}
            {filteredPlans.map((plan) => {
              const pct = calcProgress(plan);
              const barColor = progressColor(pct);
              return (
                <tr
                  key={plan.id}
                  className={`hover:bg-gray-50 transition-colors ${!plan.isActive ? 'opacity-50' : ''}`}
                >
                  {/* Toggle */}
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onToggle(plan)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${
                        plan.isActive ? 'bg-green-500' : 'bg-gray-300'
                      }`}
                      aria-label={plan.isActive ? 'Desativar' : 'Ativar'}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          plan.isActive ? 'translate-x-4' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </td>

                  {/* Nome da Regra */}
                  <td className="px-5 py-4">
                    <p className="font-semibold text-sm text-gray-900">
                      {plan.service?.name ?? plan.description}
                    </p>
                    {plan.vehicle && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {plan.vehicle.plate} · {plan.vehicle.brand} {plan.vehicle.model}
                        {plan.vehicle.currentMileage != null &&
                          ` · ${plan.vehicle.currentMileage.toLocaleString('pt-BR')} km`}
                      </p>
                    )}
                  </td>

                  {/* Tipo e Algo */}
                  <td className="px-5 py-4">
                    <span className="inline-block text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded mb-1">
                      {typeLabel(plan)}
                    </span>
                    <p className="text-xs text-gray-500">{intervalLabel(plan)}</p>
                  </td>

                  {/* Limite de Notificação */}
                  <td className="px-5 py-4 min-w-[180px]">
                    <p className="text-xs text-gray-500 mb-1.5">{limitLabel(plan)}</p>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>

                  {/* Ações */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(plan)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        aria-label="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(plan)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        aria-label="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
