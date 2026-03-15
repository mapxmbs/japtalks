import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Plus, FileDown, ChevronDown, FileSpreadsheet } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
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
// Dynamic import — jspdf carrega só ao exportar PDF
const loadExportFuelPdf = () => import('../utils/exportFuelReportPdf');
import { exportFuelReportCsv } from '../utils/exportFuelReportCsv';

import type { FuelEntryFormData, FuelEntry, FuelStats, Vehicle } from '../types/vehicle';

type FuelEntryRow = FuelEntry;
type SourceFilter = 'all' | 'manual' | 'veloe';

const BRAZILIAN_UFS = new Set(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO']);
function extractUF(address: string | null | undefined): string | null {
  if (!address) return null;
  const m = address.match(/-\s*([A-Z]{2})\s*-/);
  if (m && BRAZILIAN_UFS.has(m[1]!)) return m[1]!;
  return null;
}

function getDefault30d() {
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 29);
  return { from: from.toISOString().slice(0, 10), to: today.toISOString().slice(0, 10) };
}

export const JapFleetFuelPage: React.FC = () => {
  const defaults = getDefault30d();
  const [entries, setEntries] = useState<FuelEntryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FuelEntry | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterFrom, setFilterFrom] = useState(defaults.from);
  const [filterTo, setFilterTo] = useState(defaults.to);
  const [filterSource, setFilterSource] = useState<SourceFilter>('all');
  const [groupId, setGroupId] = useState('');
  const [groupVehicleIds, setGroupVehicleIds] = useState<Set<string> | null>(null);
  const [tableSearchTerm, setTableSearchTerm] = useState('');
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);
  const [filterState, setFilterState] = useState('');

  const [fuelStats, setFuelStats] = useState<FuelStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    vehicleApi.listVehicles({ limit: 500 }).then(setAllVehicles).catch(() => undefined);
  }, []);

  const fetchAll = useCallback(async () => {
    const from = filterFrom || undefined;
    const to = filterTo || undefined;
    const vid = filterVehicleId || undefined;
    const src = filterSource !== 'all' ? filterSource : undefined;

    setLoading(true);
    setStatsLoading(true);
    try {
      const [list, stats] = await Promise.all([
        vehicleApi.listFuelEntries({ limit: 200, vehicleId: vid, from, to, source: src }),
        vehicleApi.getFuelStats(vid, from, to),
      ]);
      setEntries(list);
      setFuelStats(stats);
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao carregar abastecimentos');
      setEntries([]);
      setFuelStats(null);
    } finally {
      setLoading(false);
      setStatsLoading(false);
    }
  }, [filterVehicleId, filterFrom, filterTo, filterSource]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll, refreshKey]);

  useEffect(() => {
    if (!groupId) { setGroupVehicleIds(null); return; }
    vehicleApi.listVehicles({ groupId, limit: 500 }).then(vs => {
      setGroupVehicleIds(new Set(vs.map(v => v.id)));
    }).catch(() => setGroupVehicleIds(null));
  }, [groupId]);

  const availableStates = useMemo(() => {
    const ufs = new Set<string>();
    for (const e of entries) {
      const uf = extractUF(e.gasStationAddress);
      if (uf) ufs.add(uf);
    }
    return Array.from(ufs).sort();
  }, [entries]);

  const displayEntries = useMemo(() => {
    let result = entries;
    if (groupVehicleIds) result = result.filter(e => groupVehicleIds.has(e.vehicleId));
    if (filterState) result = result.filter(e => extractUF(e.gasStationAddress) === filterState);
    return result;
  }, [entries, groupVehicleIds, filterState]);

  const exportEntries = useMemo(() => {
    if (!tableSearchTerm.trim()) return displayEntries;
    const term = tableSearchTerm.toLowerCase();
    return displayEntries.filter(
      (e) =>
        (e.vehicle?.plate ?? '').toLowerCase().includes(term) ||
        (e.vehicle?.model ?? '').toLowerCase().includes(term) ||
        (e.stationName ?? '').toLowerCase().includes(term) ||
        (e.gasStationName ?? '').toLowerCase().includes(term)
    );
  }, [displayEntries, tableSearchTerm]);

  const hasActiveFilters =
    filterVehicleId !== '' || filterFrom !== defaults.from || filterTo !== defaults.to || filterSource !== 'all' || groupId !== '' || filterState !== '';

  const handleClearFilters = () => {
    setFilterVehicleId('');
    setFilterSource('all');
    setGroupId('');
    setFilterState('');
    setFilterFrom('');
    setFilterTo('');
  };

  const handleExportPdf = async () => {
    setExportMenuOpen(false);
    setExportLoading(true);
    try {
      const stats = fuelStats ?? await vehicleApi.getFuelStats();
      const { exportFuelReportPdf } = await loadExportFuelPdf();
      await exportFuelReportPdf(stats, exportEntries);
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
      const stats = fuelStats ?? await vehicleApi.getFuelStats();
      exportFuelReportCsv(stats, exportEntries);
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
    'border border-gray-300 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/30 cursor-pointer';

  const hasDateFilter = !!(filterFrom || filterTo);

  return (
    <PageTransition>
    <div className="space-y-8">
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
          <Button variant="primary" icon={Plus} onClick={() => { setEditingEntry(null); setIsFormOpen(true); }}>
            Novo Abastecimento
          </Button>
        </div>
      </div>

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
              value={filterState}
              onChange={(e) => setFilterState(e.target.value)}
              className={selectClass}
            >
              <option value="">Todos os estados</option>
              {availableStates.map(st => (
                <option key={st} value={st}>{st}</option>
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

      <FuelKpiCards
        stats={fuelStats}
        loading={statsLoading}
        hasDateFilter={hasDateFilter}
        onSynced={() => setRefreshKey((k) => k + 1)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:items-stretch">
        <div className="lg:col-span-2 lg:h-[26rem]">
          <FuelExpenseChart
            chartData={fuelStats?.monthlyChart ?? []}
            loading={statsLoading}
          />
        </div>
        <div className="lg:col-span-1 lg:min-h-0">
          <FuelVehicleConsumption
            ranking={fuelStats?.vehicleRanking ?? []}
            loading={statsLoading}
          />
        </div>
      </div>

      <FuelHistoryTable
        entries={displayEntries}
        loading={loading}
        onEntryDeleted={fetchAll}
        onEditEntry={(entry) => { setEditingEntry(entry); setIsFormOpen(true); }}
        onSearchChange={setTableSearchTerm}
      />

      <ImportWizard
        type="fuel"
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />

      <FuelEntryForm
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setEditingEntry(null); }}
        onSubmit={handleFuelEntrySubmit}
        initialEntry={editingEntry}
      />
    </div>
    </PageTransition>
  );
};
