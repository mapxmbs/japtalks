import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import { CheckCircle, AlertTriangle, Search, Plus, Settings, Users } from 'lucide-react';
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

function isPendingAlert(item: NextDueItem): boolean {
  if (item.dueBy === 'date' && item.nextDueDate) {
    return differenceInDays(new Date(item.nextDueDate), new Date()) <= 30;
  }
  if (item.dueBy === 'km' && item.nextDueKm != null && item.vehicleMileage != null) {
    return (item.nextDueKm - item.vehicleMileage) <= 2000;
  }
  return false;
}

export const JapFleetPreventivePage: React.FC = () => {
  const [plans, setPlans] = useState<PreventivePlan[]>([]);
  const [generalRules, setGeneralRules] = useState<PreventiveRule[]>([]);
  const [nextDue, setNextDue] = useState<NextDueItem[]>([]);
  const [nextDueError, setNextDueError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PreventivePlan | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isGeneralRuleFormOpen, setIsGeneralRuleFormOpen] = useState(false);
  const [editingGeneralRule, setEditingGeneralRule] = useState<PreventiveRule | null>(null);
  const [isManageServicesOpen, setIsManageServicesOpen] = useState(false);
  const [applyingRuleId, setApplyingRuleId] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      const [plansData, rulesData, nextDueRes] = await Promise.all([
        vehicleApi.listPreventivePlans(),
        vehicleApi.listPreventiveRules(),
        fetch(apiUrl.preventivePlans.nextDue(), { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setPlans(plansData);
      setGeneralRules(rulesData);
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
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filteredPlans = useMemo(() => {
    if (!searchTerm) return plans;
    const s = searchTerm.toLowerCase();
    return plans.filter(
      (p) =>
        (p.service?.name ?? p.description).toLowerCase().includes(s) ||
        p.description.toLowerCase().includes(s) ||
        (p.vehicle?.plate.toLowerCase().includes(s) ?? false) ||
        (p.vehicle?.brand.toLowerCase().includes(s) ?? false) ||
        (p.vehicle?.model.toLowerCase().includes(s) ?? false)
    );
  }, [plans, searchTerm]);

  const activeCount = plans.filter((p) => p.isActive).length;
  const pendingCount = nextDue.filter(isPendingAlert).length;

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

  const handleApplyRule = async (ruleId: string) => {
    setApplyingRuleId(ruleId);
    try {
      const result = await vehicleApi.applyPreventiveRule(ruleId);
      if (result.created > 0) {
        toast.success(`Regra aplicada a ${result.created} veículo(s)`);
      } else if (result.message) {
        toast.success(result.message);
      } else {
        toast.success('Nenhum plano criado.');
      }
      fetchAll();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao aplicar regra');
    } finally {
      setApplyingRuleId(null);
    }
  };

  const handleEditGeneralRule = (rule: PreventiveRule) => {
    setEditingGeneralRule(rule);
    setIsGeneralRuleFormOpen(true);
  };

  const handleDeleteGeneralRule = async (rule: PreventiveRule) => {
    if (!window.confirm(`Excluir a regra "${rule.service?.name ?? 'Serviço'}"?`)) return;
    try {
      await vehicleApi.deletePreventiveRule(rule.id);
      toast.success('Regra excluída');
      fetchRules();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao excluir regra');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-japhub-gray-dark mx-auto" />
          <p className="mt-4 text-japhub-gray-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-japhub-black">Próximas Revisões</h1>
          <p className="text-japhub-gray-medium mt-1 text-sm">
            Configure intervalos de manutenção e limites de notificação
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
            />
            <StatsCard
              label="Alertas Pendentes"
              value={String(pendingCount)}
              icon={AlertTriangle}
              variant="warning"
            />
          </div>

          {/* General rules */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-700">Regras gerais</h2>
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
                <p className="text-sm text-gray-500">Nenhuma regra geral. Crie uma para aplicar o mesmo intervalo a vários veículos.</p>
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
                          onClick={() => handleApplyRule(rule.id)}
                          disabled={applyingRuleId === rule.id}
                        >
                          {applyingRuleId === rule.id ? 'Aplicando...' : 'Aplicar a todos'}
                        </Button>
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
          <ProjectedAlertsPanel nextDue={nextDue} error={nextDueError} />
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
        onSubmit={fetchRules}
        editingRule={editingGeneralRule}
      />

      <ManageServicesModal
        isOpen={isManageServicesOpen}
        onClose={() => setIsManageServicesOpen(false)}
        onDeleted={fetchRules}
      />
    </div>
  );
};
