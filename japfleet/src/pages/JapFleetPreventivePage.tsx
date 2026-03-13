import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import { CheckCircle, AlertTriangle, Search, Plus, Settings, Users } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { StatsCardSkeletonGrid, ListSkeleton } from '../components/ui/SkeletonLoader';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { StatsCard } from '../components/ui/StatsCard';
import { PreventivePlanForm } from '../components/preventive/PreventivePlanForm';
import { AlertRulesTable } from '../components/preventive/AlertRulesTable';
import { ProjectedAlertsPanel } from '../components/preventive/ProjectedAlertsPanel';
import { GeneralRuleForm } from '../components/preventive/GeneralRuleForm';
import { ManageServicesModal } from '../components/preventive/ManageServicesModal';
import { vehicleApi } from '../services/vehicleApi';
import { PreventivePlan, PreventivePlanFormData, PreventiveRule } from '../types/vehicle';
import type { Alert } from '../types/vehicle';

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

export const JapFleetPreventivePage: React.FC = () => {
  const [plans, setPlans] = useState<PreventivePlan[]>([]);
  const [generalRules, setGeneralRules] = useState<PreventiveRule[]>([]);
  const [nextDue, setNextDue] = useState<NextDueItem[]>([]);
  const [nextDueError, setNextDueError] = useState(false);
  const [unresolvedAlerts, setUnresolvedAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PreventivePlan | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isGeneralRuleFormOpen, setIsGeneralRuleFormOpen] = useState(false);
  const [editingGeneralRule, setEditingGeneralRule] = useState<PreventiveRule | null>(null);
  const [isManageServicesOpen, setIsManageServicesOpen] = useState(false);
  const [resolvingIds, setResolvingIds] = useState<Set<string>>(new Set());

  // Debounce: 400ms
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchTerm]);

  const fetchPlans = useCallback(async () => {
    try {
      const plansData = await vehicleApi.listPreventivePlans(undefined, debouncedSearch || undefined);
      setPlans(plansData);
    } catch {
      // ignore
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      const [plansData, rulesData, nextDueRes, alertsData] = await Promise.all([
        vehicleApi.listPreventivePlans(undefined, debouncedSearch || undefined),
        vehicleApi.listPreventiveRules(),
        fetch(apiUrl.preventivePlans.nextDue(), { headers: { Authorization: `Bearer ${token}` } }),
        vehicleApi.getAlerts(),
      ]);
      setPlans(plansData);
      setGeneralRules(rulesData);
      setUnresolvedAlerts(Array.isArray(alertsData) ? alertsData : []);
      setNextDueError(false);
      if (nextDueRes.ok) {
        try {
          const json = await nextDueRes.json();
          setNextDue(json.data ?? []);
        } catch {
          toast.error('Não foi possível carregar os próximos vencimentos.');
          setNextDue([]);
          setNextDueError(true);
        }
      } else {
        toast.error('Não foi possível carregar os próximos vencimentos.');
        setNextDue([]);
        setNextDueError(true);
      }
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    fetchAll();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPlans = plans;

  const activeCount = plans.filter((p) => p.isActive).length;
  // Mesma fonte do resumo geral: alertas não resolvidos (VehicleAlert)
  const pendingCount = unresolvedAlerts.length;

  const handleCreate = async (data: PreventivePlanFormData) => {
    try {
      await vehicleApi.createPreventivePlan(data);
      toast.success('Plano preventivo criado!');
      fetchAll();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao criar plano');
    }
  };

  const handleUpdate = async (data: PreventivePlanFormData) => {
    if (!editingPlan) return;
    try {
      await vehicleApi.updatePreventivePlan(editingPlan.id, data);
      toast.success('Plano atualizado!');
      setEditingPlan(null);
      fetchAll();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao atualizar plano');
    }
  };

  const handleToggle = async (plan: PreventivePlan) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === plan.id ? { ...p, isActive: !p.isActive } : p))
    );
    try {
      await vehicleApi.updatePreventivePlan(plan.id, { isActive: !plan.isActive } as any);
    } catch (e: any) {
      setPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? { ...p, isActive: plan.isActive } : p))
      );
      toast.error(e?.message || 'Erro ao atualizar plano');
    }
  };

  const handleEdit = (plan: PreventivePlan) => {
    setEditingPlan(plan);
    setIsFormOpen(true);
  };

  const handleDelete = async (plan: PreventivePlan) => {
    if (!window.confirm(`Excluir regra "${plan.description}"?`)) return;
    try {
      await vehicleApi.deletePreventivePlan(plan.id);
      toast.success('Regra excluída');
      fetchAll();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao excluir plano');
    }
  };

  const handleFormSubmit = (data: PreventivePlanFormData) => {
    if (editingPlan) {
      handleUpdate(data);
    } else {
      handleCreate(data);
    }
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingPlan(null);
  };

  const fetchRules = useCallback(() => {
    vehicleApi.listPreventiveRules().then(setGeneralRules).catch(() => {});
  }, []);

  const handleResolveAlert = async (alertId: string) => {
    if (resolvingIds.has(alertId)) return;
    setResolvingIds((prev) => new Set(prev).add(alertId));
    try {
      await vehicleApi.resolveAlert(alertId);
      toast.success('Alerta marcado como resolvido');
      setUnresolvedAlerts((prev) => prev.filter((a) => a.id !== alertId));
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao resolver alerta');
    } finally {
      setResolvingIds((prev) => {
        const next = new Set(prev);
        next.delete(alertId);
        return next;
      });
    }
  };

  const handleResolveAllAlerts = async () => {
    if (unresolvedAlerts.length === 0) return;
    try {
      await vehicleApi.resolveAllAlerts();
      toast.success('Todos os alertas foram marcados como resolvidos');
      setUnresolvedAlerts([]);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao resolver alertas');
    }
  };

  const handleEditGeneralRule = (rule: PreventiveRule) => {
    setEditingGeneralRule(rule);
    setIsGeneralRuleFormOpen(true);
  };

  const handleDeleteGeneralRule = async (rule: PreventiveRule) => {
    if (!window.confirm(`Excluir a regra "${rule.service?.name ?? 'Serviço'}"? Os planos gerados por ela em todos os veículos serão removidos.`)) return;
    try {
      await vehicleApi.deletePreventiveRule(rule.id);
      toast.success('Regra excluída');
      fetchAll();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao excluir regra');
    }
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="space-y-6">
          <div className="h-8 w-48 bg-gray-200 rounded-lg animate-pulse" />
          <StatsCardSkeletonGrid count={2} />
          <ListSkeleton items={4} />
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-japhub-black">Alertas</h1>
          <p className="text-japhub-gray-medium mt-1 text-sm">
            Gerencie alertas pendentes e configure regras de manutenção preventiva
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar regra..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none w-48"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            icon={Settings}
            onClick={() => setIsManageServicesOpen(true)}
          >
            Gerenciar serviços
          </Button>
          <Button
            variant="success"
            icon={Plus}
            onClick={() => {
              setEditingPlan(null);
              setIsFormOpen(true);
            }}
          >
            Adicionar Nova Regra
          </Button>
        </div>
      </div>

      {/* Content: main + aside */}
      <div className="flex gap-6 items-start">
        {/* Main */}
        <div className="flex-1 space-y-4 min-w-0">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4">
            <StatsCard
              label="Regras Ativas"
              value={String(activeCount)}
              icon={CheckCircle}
              variant="success"
              index={0}
            />
            <StatsCard
              label="Alertas Pendentes"
              value={String(pendingCount)}
              icon={AlertTriangle}
              variant="warning"
              index={1}
            />
          </div>

          {/* General rules: única que vale para todos; ao excluir, os planos gerados por ela são removidos */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">Regra geral</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Users}
                onClick={() => {
                  setEditingGeneralRule(null);
                  setIsGeneralRuleFormOpen(true);
                }}
              >
                Nova regra geral
              </Button>
            </div>
            <div className="p-4">
              {generalRules.length === 0 ? (
                <p className="text-sm text-gray-500">Nenhuma regra geral. Crie uma: ela vale para todos os veículos. Ao excluir, os planos gerados por ela são removidos.</p>
              ) : (
                <ul className="space-y-2">
                  {generalRules.map((rule) => (
                    <li
                      key={rule.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-gray-50 last:border-0"
                    >
                      <div className="text-sm">
                        <span className="font-medium text-gray-900">{rule.service?.name ?? 'Serviço'}</span>
                        <span className="text-gray-500 ml-2">
                          {rule.intervalKm != null && `${Number(rule.intervalKm).toLocaleString('pt-BR')} km`}
                          {rule.intervalKm != null && rule.intervalMonths != null && ' / '}
                          {rule.intervalMonths != null && `${rule.intervalMonths} meses`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditGeneralRule(rule)}
                        >
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteGeneralRule(rule)}
                          className="text-red-600 hover:bg-red-50"
                        >
                          Excluir
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Rules Table */}
          <AlertRulesTable
            plans={filteredPlans}
            onToggle={handleToggle}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </div>

        {/* Right panel */}
        <div className="w-72 flex-shrink-0">
          <ProjectedAlertsPanel
            nextDue={nextDue}
            error={nextDueError}
            alerts={unresolvedAlerts}
            resolvingIds={resolvingIds}
            onResolveAlert={handleResolveAlert}
            onResolveAll={handleResolveAllAlerts}
          />
        </div>
      </div>

      {/* Form Modal */}
      <PreventivePlanForm
        isOpen={isFormOpen}
        onClose={handleFormClose}
        onSubmit={handleFormSubmit}
        initialData={editingPlan ?? undefined}
        generalRules={generalRules}
      />

      <GeneralRuleForm
        isOpen={isGeneralRuleFormOpen}
        onClose={() => {
          setIsGeneralRuleFormOpen(false);
          setEditingGeneralRule(null);
        }}
        onSubmit={() => { fetchRules(); fetchAll(); }}
        editingRule={editingGeneralRule}
      />

      <ManageServicesModal
        isOpen={isManageServicesOpen}
        onClose={() => setIsManageServicesOpen(false)}
        onDeleted={fetchRules}
      />
    </div>
    </PageTransition>
  );
};
