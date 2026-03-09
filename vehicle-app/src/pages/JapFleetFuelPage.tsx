import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Plus, FileDown, ChevronDown, FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { ImportWizard } from '../components/import/ImportWizard';
import { FilterBar } from '../components/ui/FilterBar';
import { FuelKpiCards } from '../components/fuel/FuelKpiCards';
import { FuelExpenseChart } from '../components/fuel/FuelExpenseChart';
import { FuelVehicleConsumption } from '../components/fuel/FuelVehicleConsumption';
import { FuelHistoryTable } from '../components/fuel/FuelHistoryTable';
import { FuelEntryForm } from '../components/fuel/FuelEntryForm';
import { vehicleApi } from '../services/vehicleApi';
import { GroupSelector } from '../components/ui/GroupSelector';
import { exportFuelReportPdf } from '../utils/exportFuelReportPdf';
import { exportFuelReportCsv } from '../utils/exportFuelReportCsv';

import type { FuelEntryFormData, FuelEntry, Vehicle } from '../types/vehicle';

type FuelEntryRow = FuelEntry;
type SourceFilter = 'all' | 'manual' | 'veloe';

export const JapFleetFuelPage: React.FC = () => {
  const [entries, setEntries] = useState<FuelEntryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FuelEntry | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Filter state
  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filterSource, setFilterSource] = useState<SourceFilter>('all');
  const [groupId, setGroupId] = useState('');
  const [groupVehicleIds, setGroupVehicleIds] = useState<Set<string> | null>(null);
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);

  // Load vehicle list once for the selector
  useEffect(() => {
    vehicleApi.listVehicles({ limit: 500 }).then(setAllVehicles).catch(() => undefined);
  }, []);

  const fetchEntries = useCallback(async () => {
    try {
      setLoading(true);
      const params: Parameters<typeof vehicleApi.listFuelEntries>[0] = { limit: 200 };
      if (filterVehicleId) params.vehicleId = filterVehicleId;
      if (filterFrom) params.from = filterFrom;
      if (filterTo) params.to = filterTo;
      if (filterSource !== 'all') params.source = filterSource;
      const list = await vehicleApi.listFuelEntries(params);
      setEntries(list);
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao carregar abastecimentos');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [filterVehicleId, filterFrom, filterTo, filterSource]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries, refreshKey]);

  useEffect(() => {
    if (!groupId) { setGroupVehicleIds(null); return; }
    vehicleApi.listVehicles({ groupId, limit: 500 }).then(vs => {
      setGroupVehicleIds(new Set(vs.map(v => v.id)));
    }).catch(() => setGroupVehicleIds(null));
  }, [groupId]);

  const displayEntries = groupVehicleIds
    ? entries.filter(e => groupVehicleIds.has(e.vehicleId))
    : entries;

  const hasActiveFilters =
    filterVehicleId !== '' || filterFrom !== '' || filterTo !== '' || filterSource !== 'all' || groupId !== '';

  const handleClearFilters = () => {
    setFilterVehicleId('');
    setFilterSource('all');
    setGroupId('');
    // Reset period to 30d — FilterBar handles the dates via its own preset reset
    setFilterFrom('');
    setFilterTo('');
    setRefreshKey((k) => k + 1);
  };

  const handleExportPdf = async () => {
    setExportMenuOpen(false);
    setExportLoading(true);
    try {
      const stats = await vehicleApi.getFuelStats();
      await exportFuelReportPdf(stats, displayEntries);
      toast.success('Relatório exportado em PDF.');
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao exportar relatório.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleExportCsv = async () => {
    setExportMenuOpen(false);
    setExportLoading(true);
    try {
      const stats = await vehicleApi.getFuelStats();
      exportFuelReportCsv(stats, displayEntries);
      toast.success('Relatório exportado em planilha.');
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao exportar relatório.');
    } finally {
      setExportLoading(false);
    }
  };

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [exportMenuOpen]);

  const handleFuelEntrySubmit = async (data: FuelEntryFormData, pendingFiles?: File[]) => {
    try {
      if (editingEntry) {
        await vehicleApi.updateFuelEntry(editingEntry.id, data);
        if (pendingFiles?.length) {
          for (const file of pendingFiles) {
            await vehicleApi.uploadFuelEntryFile(editingEntry.id, file);
          }
          toast.success('Abastecimento atualizado com anexos!');
        } else {
          toast.success('Abastecimento atualizado!');
        }
      } else {
        const entry = await vehicleApi.createFuelEntry(data);
        if (pendingFiles?.length) {
          for (const file of pendingFiles) {
            await vehicleApi.uploadFuelEntryFile(entry.id, file);
          }
          toast.success('Abastecimento registrado com anexos!');
        } else {
          toast.success('Abastecimento registrado!');
        }
      }
      setRefreshKey((k) => k + 1);
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao salvar abastecimento');
    }
  };

  const selectClass =
    'border border-gray-300 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-japhub-black">
            Visão Geral de Abastecimento
          </h1>
          <p className="text-japhub-gray-medium mt-1">
            Filtros aplicados ao histórico de abastecimentos
          </p>
        </div>
        <div className="flex gap-3 items-center">
          <div className="relative" ref={exportMenuRef}>
            <Button
              variant="outline"
              icon={FileDown}
              onClick={() => setExportMenuOpen((o) => !o)}
              disabled={exportLoading}
            >
              {exportLoading ? 'Exportando...' : (
                <>
                  Exportar Relatório
                  <ChevronDown className="w-4 h-4 ml-1 opacity-70" />
                </>
              )}
            </Button>
            {exportMenuOpen && (
              <div className="absolute left-0 top-full mt-1 min-w-[200px] py-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition"
                >
                  Exportar em PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition"
                >
                  Exportar em Planilha (CSV)
                </button>
              </div>
            )}
          </div>
          <Button variant="outline" icon={FileSpreadsheet} onClick={() => setIsImportOpen(true)}>
            Importar planilha
          </Button>
          <Button variant="success" icon={Plus} onClick={() => { setEditingEntry(null); setIsFormOpen(true); }}>
            Novo Abastecimento
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <FilterBar
        period={{ from: filterFrom, to: filterTo }}
        onPeriodChange={(from, to) => { setFilterFrom(from); setFilterTo(to); }}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
        extraFilters={
          <>
            <GroupSelector value={groupId} onChange={setGroupId} />
            <select
              value={filterVehicleId}
              onChange={(e) => setFilterVehicleId(e.target.value)}
              className={selectClass}
            >
              <option value="">Todos os veículos</option>
              {allVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plate} — {v.brand} {v.model}
                </option>
              ))}
            </select>
            <select
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value as SourceFilter)}
              className={selectClass}
            >
              <option value="all">Todas as fontes</option>
              <option value="manual">Manual</option>
              <option value="veloe">Veloe</option>
            </select>
          </>
        }
      />

      {/* KPI Cards */}
      <FuelKpiCards
        onSynced={() => setRefreshKey((k) => k + 1)}
        vehicleId={filterVehicleId || undefined}
        from={filterFrom || undefined}
        to={filterTo || undefined}
      />

      {/* Chart + Vehicle Consumption — altura definida pelo gráfico; consumo se adequa */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:items-stretch">
        <div className="lg:col-span-2 lg:h-[26rem]">
          <FuelExpenseChart
            vehicleId={filterVehicleId || undefined}
            from={filterFrom || undefined}
            to={filterTo || undefined}
          />
        </div>
        <div className="lg:col-span-1 lg:min-h-0">
          <FuelVehicleConsumption
            vehicleId={filterVehicleId || undefined}
            from={filterFrom || undefined}
            to={filterTo || undefined}
          />
        </div>
      </div>

      {/* History Table */}
      <FuelHistoryTable
        entries={displayEntries}
        loading={loading}
        onEntryDeleted={fetchEntries}
        onEditEntry={(entry) => { setEditingEntry(entry); setIsFormOpen(true); }}
      />

      <ImportWizard
        type="fuel"
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />

      {/* Form Modal */}
      <FuelEntryForm
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setEditingEntry(null); }}
        onSubmit={handleFuelEntrySubmit}
        initialEntry={editingEntry}
      />
    </div>
  );
};
