import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FileDown, ChevronDown, BarChart2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { FilterBar } from '../components/ui/FilterBar';
import { ReportsKpiCards } from '../components/reports/ReportsKpiCards';
import { ReportsCostTrendChart } from '../components/reports/ReportsCostTrendChart';
import { ReportsExpenseDonut } from '../components/reports/ReportsExpenseDonut';
import { ReportsFuelRanking } from '../components/reports/ReportsFuelRanking';
import { ReportsVehicleTable } from '../components/reports/ReportsVehicleTable';
import { ReportsProductivitySection } from '../components/reports/ReportsProductivitySection';
import { VehicleDetailModal } from '../components/fleet/VehicleDetailModal';
import { vehicleApi } from '../services/vehicleApi';
// Dynamic import — jspdf carrega só ao exportar PDF
const loadExportReportsPdf = () => import('../utils/exportReportsPdf');
import { exportReportsCsv } from '../utils/exportReportsCsv';
import type { ReportsSummary, FuelStats, Vehicle } from '../types/vehicle';

const EMPTY_SUMMARY: ReportsSummary = {
  period: { from: '', to: '' },
  totalCost: 0,
  totalCostChangePercent: null,
  avgCostPerKm: null,
  activeAlertsCount: 0,
  dangerAlertsCount: 0,
  maintenanceCount: 0,
  monthlyCosts: [],
  expenseDistribution: { fuel: 0, corrective: 0, preventive: 0, other: 0, fines: 0 },
  vehicleRanking: [],
  fleetAvailabilityPct: null,
  checklistCompletionPct: null,
  avgMaintenanceDowntimeDays: null,
  avgConsumptionDeviation: null,
  totalKmTraveled: 0,
  vehicleProductivity: [],
};

const EMPTY_FUEL_RANKING: FuelStats['vehicleRanking'] = [];

export const JapFleetReportsPage: React.FC = () => {
  // Lazy initializer: calculado na montagem do componente, sempre com a data atual
  const [filterFrom, setFilterFrom] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [filterTo, setFilterTo] = useState(() => new Date().toISOString().slice(0, 10));

  const [summary, setSummary] = useState<ReportsSummary>(EMPTY_SUMMARY);
  const [fuelRanking, setFuelRanking] = useState<FuelStats['vehicleRanking']>(EMPTY_FUEL_RANKING);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Vehicle detail modal state
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryData, fuelStats] = await Promise.all([
        vehicleApi.getReportsSummary(filterFrom || undefined, filterTo || undefined),
        vehicleApi.getFuelStats(undefined, filterFrom || undefined, filterTo || undefined),
      ]);
      setSummary(summaryData);
      setFuelRanking(fuelStats.vehicleRanking ?? []);
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao carregar relatório');
    } finally {
      setLoading(false);
    }
  }, [filterFrom, filterTo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Close export menu on outside click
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

  const handleExportPdf = async () => {
    setExportMenuOpen(false);
    setExportLoading(true);
    try {
      const { exportReportsPdf } = await loadExportReportsPdf();
      await exportReportsPdf(summary, fuelRanking);
      toast.success('Relatório exportado em PDF.');
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao exportar relatório.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleExportCsv = () => {
    setExportMenuOpen(false);
    try {
      exportReportsCsv(summary, fuelRanking);
      toast.success('Relatório exportado em planilha.');
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao exportar relatório.');
    }
  };

  const handleViewVehicle = async (vehicleId: string) => {
    try {
      const vehicle = await vehicleApi.getVehicle(vehicleId);
      setSelectedVehicle(vehicle);
      setVehicleModalOpen(true);
    } catch {
      toast.error('Erro ao carregar detalhes do veículo.');
    }
  };

  const handleClearFilters = () => {
    setFilterFrom('');
    setFilterTo('');
  };

  const hasActiveFilters = filterFrom !== '' || filterTo !== '';

  return (
    <div className="space-y-8">
      {/* ─── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
            <BarChart2 className="w-5 h-5 text-blue-600" strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-japhub-black">Relatórios Financeiros</h1>
            <p className="text-japhub-gray-medium mt-0.5 text-sm">
              Custos consolidados · combustível · manutenção · alertas
            </p>
          </div>
        </div>

        {/* Export dropdown */}
        <div className="relative" ref={exportMenuRef}>
          <Button
            variant="outline"
            icon={FileDown}
            onClick={() => setExportMenuOpen((o) => !o)}
            disabled={exportLoading || loading}
          >
            {exportLoading ? (
              'Exportando...'
            ) : (
              <>
                Exportar Relatório
                <ChevronDown className="w-4 h-4 ml-1 opacity-70" />
              </>
            )}
          </Button>
          {exportMenuOpen && (
            <div className="absolute right-0 top-full mt-1 min-w-[200px] py-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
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
      </div>

      {/* ─── FilterBar ───────────────────────────────────────────────────────── */}
      <FilterBar
        period={{ from: filterFrom, to: filterTo }}
        onPeriodChange={(from, to) => {
          setFilterFrom(from);
          setFilterTo(to);
        }}
        defaultPreset="month"
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
      />

      {/* ─── KPI cards ───────────────────────────────────────────────────────── */}
      <ReportsKpiCards summary={summary} loading={loading} />

      {/* ─── Charts row: trend (2/3) + donut (1/3) ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ReportsCostTrendChart data={summary.monthlyCosts} loading={loading} />
        </div>
        <div className="lg:col-span-1">
          <ReportsExpenseDonut distribution={summary.expenseDistribution} loading={loading} />
        </div>
      </div>

      {/* ─── Fuel consumption ranking ────────────────────────────────────────── */}
      <ReportsFuelRanking data={fuelRanking} loading={loading} />

      {/* ─── Fleet productivity ──────────────────────────────────────────────── */}
      <ReportsProductivitySection
        totalKmTraveled={summary.totalKmTraveled}
        vehicleProductivity={summary.vehicleProductivity}
        loading={loading}
      />

      {/* ─── Vehicle cost table ──────────────────────────────────────────────── */}
      <ReportsVehicleTable
        rows={summary.vehicleRanking}
        loading={loading}
        onViewVehicle={handleViewVehicle}
      />

      {/* ─── Vehicle detail modal ────────────────────────────────────────────── */}
      <VehicleDetailModal
        vehicle={selectedVehicle}
        isOpen={vehicleModalOpen}
        onClose={() => {
          setVehicleModalOpen(false);
          setSelectedVehicle(null);
        }}
      />
    </div>
  );
};
