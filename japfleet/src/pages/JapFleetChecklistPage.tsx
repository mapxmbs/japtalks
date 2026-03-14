import React, { useState, useEffect, useCallback } from 'react';
import { Plus, ClipboardList, Settings, BarChart2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { FilterBar } from '../components/ui/FilterBar';
import { ChecklistHistoryTable } from '../components/checklist/ChecklistHistoryTable';
import { ChecklistAnalyticsTab } from '../components/checklist/ChecklistAnalyticsTab';
import { ChecklistWizard } from '../components/checklist/ChecklistWizard';
import { ChecklistConfig } from '../components/checklist/ChecklistConfig';
import { vehicleApi } from '../services/vehicleApi';
import { useCan } from '../context/PermissionContext';
import type { ChecklistSection, ChecklistTemplate, ChecklistExecution, Vehicle, Driver, ReviewStatus } from '../types/vehicle';

export const JapFleetChecklistPage: React.FC = () => {
  const { can: canPerform } = useCan('vehicle.checklist.perform');
  const { can: canViewHistory } = useCan('vehicle.checklist.view_history');
  const { can: canViewAll } = useCan('vehicle.checklist.view_all');
  const { can: canManage } = useCan('vehicle.checklist.create');
  const canSeeHistory = canViewHistory || canViewAll;
  const [tab, setTab] = useState<'historico' | 'analises' | 'configuracoes'>(canSeeHistory ? 'historico' : 'historico');
  const [filterReviewStatus, setFilterReviewStatus] = useState<ReviewStatus | ''>('');
  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterTemplateId, setFilterTemplateId] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [wizardSections, setWizardSections] = useState<ChecklistSection[]>([]);
  const [executions, setExecutions] = useState<ChecklistExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
  const [allTemplates, setAllTemplates] = useState<ChecklistTemplate[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<ChecklistTemplate | null>(null);
  const [modalDrivers, setModalDrivers] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedDriver, setSelectedDriver] = useState<{ id: string; name: string } | null>(null);
  const [wizardVehicle, setWizardVehicle] = useState<Vehicle | null>(null);
  const [wizardDriverId, setWizardDriverId] = useState<string | undefined>(undefined);
  const [lastExecution, setLastExecution] = useState<ChecklistExecution | null>(null);
  const [confirming, setConfirming] = useState(false);

  // Carregar veículos e templates para os filtros
  useEffect(() => {
    Promise.all([
      vehicleApi.listVehicles({ limit: 500 }),
      vehicleApi.listChecklistTemplates(false),
    ]).then(([vList, tList]) => {
      setVehicles(vList);
      setAllTemplates(tList);
    }).catch(() => undefined);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const execs = await vehicleApi.listChecklistExecutions({
        limit: 100,
        vehicleId: filterVehicleId || undefined,
        templateId: filterTemplateId || undefined,
        reviewStatus: filterReviewStatus || undefined,
        from: filterFrom || undefined,
        to: filterTo || undefined,
      });
      setExecutions(execs);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filterVehicleId, filterTemplateId, filterReviewStatus, filterFrom, filterTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStartInspection = async () => {
    try {
      const [resources, tList] = await Promise.all([
        vehicleApi.getChecklistMyResources(),
        vehicleApi.listChecklistTemplates(true),
      ]);
      setVehicles(resources.vehicles as Vehicle[]);
      setModalDrivers(resources.drivers);
      setTemplates(tList.filter((t) => t.isActive));
      setSelectedVehicle(null);
      setSelectedTemplate(null);
      setSelectedDriver(null);
      setIsVehicleModalOpen(true);
    } catch {
      toast.error('Erro ao carregar veículos ou checklists');
    }
  };

  const handleVehicleConfirm = async () => {
    if (!selectedVehicle || !selectedTemplate || !selectedDriver) return;
    setConfirming(true);
    try {
      const sectionsData = await vehicleApi.listChecklistTemplateSections(selectedTemplate.id);
      if (!sectionsData?.length) {
        toast.error('Este checklist não possui seções. Escolha outro ou configure o checklist.');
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
      setWizardDriverId(selectedDriver?.id);
      setIsVehicleModalOpen(false);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao carregar checklist');
    } finally {
      setConfirming(false);
    }
  };

  const handleWizardComplete = () => {
    setWizardVehicle(null);
    setWizardSections([]);
    fetchData();
  };

  const filteredExecutions = executions;

  const activeExtraCount = [filterVehicleId, filterTemplateId, filterReviewStatus].filter(Boolean).length;

  const handleClearFilters = () => {
    setFilterVehicleId('');
    setFilterTemplateId('');
    setFilterReviewStatus('');
    setFilterFrom('');
    setFilterTo('');
  };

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
          {canPerform && (
            <Button variant="success" icon={Plus} onClick={handleStartInspection}>
              Iniciar nova inspeção
            </Button>
          )}
        </div>

        {/* Tabs — só mostra se tem pelo menos uma tab além do botão de realizar */}
        {(canSeeHistory || canViewAll || canManage) && (
        <div className="border-b border-gray-200">
          <div className="flex">
            {canSeeHistory && (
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
            )}
            {canViewAll && (
              <button
                type="button"
                onClick={() => setTab('analises')}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                  tab === 'analises'
                    ? 'border-gray-900 text-gray-900'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <BarChart2 className="w-4 h-4" />
                Análises
              </button>
            )}
            {canManage && (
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
            )}
          </div>
        </div>
        )}

        {/* Tab content */}
        {tab === 'historico' && canSeeHistory && (
          <div className="space-y-4">
            <FilterBar
              period={{ from: filterFrom, to: filterTo }}
              onPeriodChange={(from, to) => { setFilterFrom(from); setFilterTo(to); }}
              defaultPreset="month"
              hasActiveFilters={activeExtraCount > 0 || filterFrom !== '' || filterTo !== ''}
              onClearFilters={handleClearFilters}
              activeExtraCount={activeExtraCount}
              extraFilters={
                <>
                  <select
                    value={filterVehicleId}
                    onChange={(e) => setFilterVehicleId(e.target.value)}
                    className="border border-gray-300 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
                  >
                    <option value="">Todos os veículos</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>
                    ))}
                  </select>
                  <select
                    value={filterTemplateId}
                    onChange={(e) => setFilterTemplateId(e.target.value)}
                    className="border border-gray-300 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
                  >
                    <option value="">Todos os checklists</option>
                    {allTemplates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                  <select
                    value={filterReviewStatus}
                    onChange={(e) => setFilterReviewStatus((e.target.value || '') as ReviewStatus | '')}
                    className="border border-gray-300 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
                  >
                    <option value="">Todos os status</option>
                    <option value="PENDING_REVIEW">Pendente revisão</option>
                    <option value="APPROVED">Aprovado</option>
                    <option value="REJECTED">Reprovado</option>
                  </select>
                </>
              }
            />
            <ChecklistHistoryTable executions={filteredExecutions} loading={loading} />
          </div>
        )}
        {tab === 'analises' && canViewAll && <ChecklistAnalyticsTab vehicles={vehicles} />}
        {tab === 'configuracoes' && canManage && <ChecklistConfig />}
      </div>

      {/* Vehicle + checklist picker modal */}
      <Modal
        isOpen={isVehicleModalOpen}
        onClose={() => setIsVehicleModalOpen(false)}
        title="Iniciar inspeção"
        size="sm"
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Checklist</p>
            {templates.length === 0 ? (
              <p className="text-sm text-gray-400 py-2">Nenhum checklist disponível no momento. Solicite ao administrador.</p>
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
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Motorista</p>
            {modalDrivers.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">Nenhum motorista encontrado.</p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1">
                {modalDrivers.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDriver(d)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedDriver?.id === d.id
                        ? 'bg-gray-900 text-white'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-800'
                    }`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            )}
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
              disabled={!selectedVehicle || !selectedTemplate || !selectedDriver || confirming}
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
          driverId={wizardDriverId}
          sections={wizardSections}
          lastExecution={lastExecution}
          onClose={() => setWizardVehicle(null)}
          onComplete={handleWizardComplete}
        />
      )}
    </>
  );
};
