import React, { useState, useEffect, useCallback } from 'react';
import { Plus, ClipboardList, Settings, ClipboardCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ChecklistHistoryTable } from '../components/checklist/ChecklistHistoryTable';
import { ChecklistWizard } from '../components/checklist/ChecklistWizard';
import { ChecklistConfig } from '../components/checklist/ChecklistConfig';
import { ChecklistAssignmentPanel } from '../components/checklist/ChecklistAssignmentPanel';
import { vehicleApi } from '../services/vehicleApi';
import type { ChecklistSection, ChecklistTemplate, ChecklistExecution, Vehicle, ReviewStatus } from '../types/vehicle';

export const JapFleetChecklistPage: React.FC = () => {
  const [tab, setTab] = useState<'historico' | 'designacoes' | 'configuracoes'>('historico');
  const [filterReviewStatus, setFilterReviewStatus] = useState<ReviewStatus | ''>('');
  const [wizardSections, setWizardSections] = useState<ChecklistSection[]>([]);
  const [executions, setExecutions] = useState<ChecklistExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<ChecklistTemplate | null>(null);
  const [wizardVehicle, setWizardVehicle] = useState<Vehicle | null>(null);
  const [lastExecution, setLastExecution] = useState<ChecklistExecution | null>(null);
  const [confirming, setConfirming] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const execs = await vehicleApi.listChecklistExecutions({ limit: 50 });
      setExecutions(execs);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStartInspection = async () => {
    try {
      const [vList, tList] = await Promise.all([
        vehicleApi.listVehicles({ limit: 500 }),
        vehicleApi.listChecklistTemplates(true),
      ]);
      setVehicles(vList);
      setTemplates(tList.filter((t) => t.isActive));
      setSelectedVehicle(null);
      setSelectedTemplate(null);
      setIsVehicleModalOpen(true);
    } catch {
      toast.error('Erro ao carregar veículos ou templates');
    }
  };

  const handleVehicleConfirm = async () => {
    if (!selectedVehicle || !selectedTemplate) return;
    setConfirming(true);
    try {
      const sectionsData = await vehicleApi.listChecklistTemplateSections(selectedTemplate.id);
      if (!sectionsData?.length) {
        toast.error('Este template não possui seções. Escolha outro ou configure o template.');
        return;
      }
      setWizardSections(sectionsData);
      try {
        const recentExecs = await vehicleApi.listChecklistExecutions({
          vehicleId: selectedVehicle.id,
          limit: 1,
        });
        setLastExecution(recentExecs[0] ?? null);
      } catch {
        setLastExecution(null);
      }
      setWizardVehicle(selectedVehicle);
      setIsVehicleModalOpen(false);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao carregar template');
    } finally {
      setConfirming(false);
    }
  };

  const handleWizardComplete = () => {
    setWizardVehicle(null);
    setWizardSections([]);
    fetchData();
  };

  const filteredExecutions =
    filterReviewStatus === ''
      ? executions
      : executions.filter((e) => e.reviewStatus === filterReviewStatus);

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-japhub-black">Checklist de Inspeção</h1>
            <p className="text-japhub-gray-medium mt-1 text-sm">
              Realize e acompanhe inspeções dos veículos da frota
            </p>
          </div>
          <Button variant="success" icon={Plus} onClick={handleStartInspection}>
            Iniciar nova inspeção
          </Button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              type="button"
              onClick={() => setTab('historico')}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === 'historico'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Histórico
            </button>
            <button
              type="button"
              onClick={() => setTab('designacoes')}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === 'designacoes'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              Designações
            </button>
            <button
              type="button"
              onClick={() => setTab('configuracoes')}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                tab === 'configuracoes'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Settings className="w-4 h-4" />
              Configurações
            </button>
          </div>
        </div>

        {/* Tab content */}
        {tab === 'historico' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <label htmlFor="filter-review" className="text-sm text-neutral-600">Status da revisão:</label>
              <select
                id="filter-review"
                value={filterReviewStatus}
                onChange={(e) => setFilterReviewStatus((e.target.value || '') as ReviewStatus | '')}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-sm"
              >
                <option value="">Todos</option>
                <option value="PENDING_REVIEW">Pendente revisão</option>
                <option value="APPROVED">Aprovado</option>
                <option value="REJECTED">Reprovado</option>
              </select>
            </div>
            <ChecklistHistoryTable executions={filteredExecutions} loading={loading} />
          </div>
        )}
        {tab === 'designacoes' && <ChecklistAssignmentPanel />}
        {tab === 'configuracoes' && <ChecklistConfig />}
      </div>

      {/* Vehicle + template picker modal */}
      <Modal
        isOpen={isVehicleModalOpen}
        onClose={() => setIsVehicleModalOpen(false)}
        title="Iniciar inspeção"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Template de checklist</p>
            {templates.length === 0 ? (
              <p className="text-sm text-gray-400 py-2">Nenhum template ativo. Crie um em Configurações → Templates.</p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTemplate(t)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedTemplate?.id === t.id
                        ? 'bg-gray-900 text-white'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-800'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Veículo</p>
            <div className="max-h-48 overflow-y-auto space-y-1">
              {vehicles.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">Nenhum veículo encontrado.</p>
              ) : (
                vehicles.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVehicle(v)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      selectedVehicle?.id === v.id
                        ? 'bg-gray-900 text-white'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-800'
                    }`}
                  >
                    <span className="font-semibold">{v.plate}</span>
                    <span className="ml-2 opacity-70">
                      {v.brand} {v.model}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsVehicleModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="success"
              onClick={handleVehicleConfirm}
              disabled={!selectedVehicle || !selectedTemplate || confirming}
            >
              Iniciar inspeção
            </Button>
          </div>
        </div>
      </Modal>

      {/* Wizard fullscreen overlay */}
      {wizardVehicle && wizardSections.length > 0 && (
        <ChecklistWizard
          vehicle={wizardVehicle}
          sections={wizardSections}
          lastExecution={lastExecution}
          onClose={() => setWizardVehicle(null)}
          onComplete={handleWizardComplete}
        />
      )}
    </>
  );
};
