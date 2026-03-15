import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  ShieldCheck,
  Download,
  DollarSign,
  Droplets,
  AlertTriangle,
  Gauge,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  FileSpreadsheet,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
// Dynamic import — jspdf carrega só ao exportar PDF
const loadJsPdf = () => Promise.all([import('jspdf'), import('jspdf-autotable')] as const);
import { FilterBar } from '../components/ui/FilterBar';
import { FuelAuditTable } from '../components/fuel/FuelAuditTable';
import { Badge } from '../components/ui/Badge';
import { vehicleApi } from '../services/vehicleApi';
import { useVehiclesCache } from '../hooks/useVehiclesCache';
import type { FuelAuditResponse, FuelAuditFilters, FuelAnomalyType } from '../types/vehicle';

const ANOMALY_OPTIONS: Array<{ type: FuelAnomalyType; label: string }> = [
  { type: 'HIGH_PRICE', label: 'Preço elevado' },
  { type: 'HIGH_VOLUME', label: 'Volume elevado' },
  { type: 'CONSUMPTION_DEVIATION', label: 'Desvio de consumo' },
  { type: 'FREQUENT_REFUEL', label: 'Abast. frequente' },
  { type: 'ODOMETER_INCONSISTENCY', label: 'Inconsistência odômetro' },
  { type: 'DENIED_TRANSACTION', label: 'Transação negada' },
  { type: 'UNUSUAL_HOUR', label: 'Horário incomum' },
  { type: 'MANUAL_NO_ODOMETER', label: 'Sem odômetro' },
  { type: 'ZERO_LITERS', label: 'Zero litros' },
  { type: 'AMOUNT_EQUALS_LITERS', label: 'Valor igual litros' },
  { type: 'SUSPICIOUS_LOW_PRICE', label: 'Preço suspeito' },
];

const SEVERITY_COLORS: Record<string, string> = {
  HIGH_PRICE: '#f59e0b',
  HIGH_VOLUME: '#f97316',
  CONSUMPTION_DEVIATION: '#ef4444',
  FREQUENT_REFUEL: '#dc2626',
  ODOMETER_INCONSISTENCY: '#b91c1c',
  DENIED_TRANSACTION: '#991b1b',
  UNUSUAL_HOUR: '#3b82f6',
  MANUAL_NO_ODOMETER: '#6b7280',
  ZERO_LITERS: '#7c3aed',
  AMOUNT_EQUALS_LITERS: '#be185d',
  SUSPICIOUS_LOW_PRICE: '#0d9488',
};

function fmtCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function fmtDate(d: string) {
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })
      + ' ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return d;
  }
}

interface VeloeCard {
  vehicleId: string | null;
  plate: string;
  vehicleModel: string;
  cardNumber: string;
  balance: number | null;
  limit: number | null;
  status: string;
  linkedAt: string | null;
  driverName: string | null;
  monthSpent: number;
  monthLiters: number;
  monthRefuels: number;
  lastRefuelDate: string | null;
  lastRefuelAmount: number | null;
  lastRefuelStation: string | null;
  lastRefuelStatus: string | null;
}

const LIMIT = 10;
const CARDS_PREVIEW = 5;

export function JapFleetFuelAuditPage() {
  const [data, setData] = useState<FuelAuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState({ from: '', to: '' });
  const [vehicleId, setVehicleId] = useState('');
  const [driverName, setDriverName] = useState('');
  const [source, setSource] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [stationName, setStationName] = useState('');
  const [selectedAnomalies, setSelectedAnomalies] = useState<FuelAnomalyType[]>([]);
  const [offset, setOffset] = useState(0);
  const [sortBy, setSortBy] = useState('refuelDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [gasStationState, setGasStationState] = useState('');
  const { vehicles: cachedVehicles } = useVehiclesCache({ limit: 500 });
  const vehicles = useMemo(() => cachedVehicles.map(v => ({ id: v.id, plate: v.plate })), [cachedVehicles]);
  const [veloeCards, setVeloeCards] = useState<VeloeCard[]>([]);
  const [veloeCardsLoading, setVeloeCardsLoading] = useState(true);
  const [cardsExpanded, setCardsExpanded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  // Close export menu on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) setShowExportMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    vehicleApi.getVeloeCardsDetail().then(setVeloeCards).catch(() => {}).finally(() => setVeloeCardsLoading(false));
  }, []);

  const fetchData = useCallback(async () => {
    if (!period.from || !period.to) return;
    setLoading(true);
    try {
      const filters: FuelAuditFilters = {
        from: period.from,
        to: period.to,
        limit: LIMIT,
        offset,
        sortBy,
        sortDir,
      };
      if (vehicleId) filters.vehicleId = vehicleId;
      if (driverName) filters.driverName = driverName;
      if (source) filters.source = source;
      if (fuelType) filters.fuelType = fuelType;
      if (stationName) filters.stationName = stationName;
      if (selectedAnomalies.length > 0) filters.anomalyTypes = selectedAnomalies;
      if (gasStationState) filters.gasStationState = gasStationState;
      const result = await vehicleApi.getFuelAudit(filters);
      setData(result);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period.from, period.to, vehicleId, driverName, source, fuelType, stationName, selectedAnomalies, gasStationState, offset, sortBy, sortDir]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handlePeriodChange = (from: string, to: string) => { setPeriod({ from, to }); setOffset(0); };

  const handleSort = (field: string) => {
    if (sortBy === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortDir('desc'); }
    setOffset(0);
  };

  const toggleAnomaly = (type: FuelAnomalyType) => {
    setSelectedAnomalies(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
    setOffset(0);
  };

  const goToPage = (newOffset: number) => {
    setOffset(newOffset);
    setTimeout(() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  };

  const clearFilters = () => {
    setVehicleId(''); setDriverName(''); setSource(''); setFuelType(''); setStationName(''); setGasStationState('');
    setSelectedAnomalies([]); setPeriod({ from: '', to: '' }); setOffset(0);
  };

  const hasActiveFilters = !!(vehicleId || driverName || source || fuelType || stationName || gasStationState || selectedAnomalies.length > 0);
  const activeExtraCount = [vehicleId, driverName, source, fuelType, stationName, gasStationState].filter(Boolean).length + (selectedAnomalies.length > 0 ? 1 : 0);

  const s = data?.summary;
  const pagination = data?.pagination;
  const totalPages = pagination ? Math.ceil(pagination.total / LIMIT) : 0;
  const currentPage = pagination ? Math.floor(pagination.offset / LIMIT) + 1 : 1;

  // ── Export CSV ──
  const handleExportCsv = () => {
    if (!data || data.entries.length === 0) return;
    setShowExportMenu(false);
    const SEP = ';';
    const esc = (v: string) => {
      if (v.includes(SEP) || v.includes('"') || v.includes('\n')) return `"${v.replace(/"/g, '""')}"`;
      return v;
    };
    const lines: string[] = [];
    lines.push('Auditoria de Combustível');
    lines.push(`Gerado em ${new Date().toLocaleString('pt-BR')}`);
    lines.push(`Período: ${period.from} a ${period.to}`);
    if (s) {
      lines.push(`Total gasto: ${fmtCurrency(s.totalAmount)}`);
      lines.push(`Total litros: ${s.totalLiters.toLocaleString('pt-BR')}`);
      lines.push(`Anomalias: ${s.totalAnomalies} (${s.anomalyRate}%)`);
    }
    lines.push('');
    const headers = ['Data', 'Placa', 'Veículo', 'Motorista', 'Litros', 'Valor', 'Preço/L', 'Odômetro', 'Km Percorrido', 'Consumo km/L', 'Desvio %', 'Custo/km', 'Posto', 'Endereço', 'Fonte', 'Status', 'Anomalias'];
    lines.push(headers.map(esc).join(SEP));
    for (const e of data.entries) {
      const row = [
        new Date(e.refuelDate).toLocaleString('pt-BR'), e.vehiclePlate, e.vehicleModel, e.driverName ?? '',
        e.liters.toLocaleString('pt-BR'), fmtCurrency(e.amount), e.pricePerLiter != null ? `R$ ${e.pricePerLiter.toFixed(2)}` : '',
        e.odometerKm != null ? String(e.odometerKm) : '', e.kmTraveled != null ? e.kmTraveled.toLocaleString('pt-BR') : '',
        e.effectiveAverage != null ? e.effectiveAverage.toFixed(2) : '', e.consumptionDeviation != null ? e.consumptionDeviation.toFixed(1) : '',
        e.costPerKm != null ? `R$ ${e.costPerKm.toFixed(2)}` : '', e.stationName ?? '', e.gasStationAddress ?? '',
        e.source === 'veloe' ? 'Veloe' : 'Manual', e.veloeStatus ?? '', e.anomalies.map(a => a.label).join(', '),
      ];
      lines.push(row.map(esc).join(SEP));
    }
    const csv = lines.join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auditoria-combustivel-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Export PDF ──
  const handleExportPdf = async () => {
    if (!data || data.entries.length === 0) return;
    setShowExportMenu(false);
    const [{ jsPDF }, { default: autoTable }] = await loadJsPdf();
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const margin = 14;
    let y = margin;

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Auditoria de Combustível', margin, y);
    y += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')} — Período: ${period.from} a ${period.to}`, margin, y);
    y += 10;

    if (s) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('Resumo', margin, y);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      const kpis = [
        `Total gasto: ${fmtCurrency(s.totalAmount)}`,
        `Litros: ${s.totalLiters.toLocaleString('pt-BR')}`,
        `Anomalias: ${s.totalAnomalies} (${s.anomalyRate}%)`,
        `Preço médio/L: R$ ${s.avgPricePerLiter.toFixed(2)}`,
        `Consumo médio: ${s.avgConsumption.toFixed(1)} km/L`,
        `Veículos: ${s.vehiclesCount}`,
      ];
      doc.text(kpis.join('  |  '), margin, y);
      y += 10;
    }

    // Anomalies summary table
    if (s && s.byAnomalyType.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('Anomalias por Tipo', margin, y);
      y += 6;
      autoTable(doc, {
        startY: y,
        head: [['Tipo', 'Ocorrências']],
        body: s.byAnomalyType.map(a => [a.label, String(a.count)]),
        margin: { left: margin, right: margin },
        theme: 'striped',
        headStyles: { fillColor: [245, 158, 11], fontSize: 8 },
        styles: { fontSize: 8 },
        columnStyles: { 1: { halign: 'right' } },
      });
      y = (doc as any).lastAutoTable.finalY + 8;
    }

    // Entries table
    if (data.entries.length > 0) {
      if (y > 170) { doc.addPage(); y = margin; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('Registros de Abastecimento', margin, y);
      y += 6;

      const rows = data.entries.map(e => [
        fmtDate(e.refuelDate),
        e.vehiclePlate,
        `${e.liters.toFixed(1)} L`,
        fmtCurrency(e.amount),
        e.pricePerLiter != null ? `R$ ${e.pricePerLiter.toFixed(2)}` : '',
        e.consumptionDeviation != null ? `${e.consumptionDeviation.toFixed(1)}%` : '',
        e.driverName ?? '',
        e.stationName ?? '',
        e.anomalies.map(a => a.label).join(', '),
      ]);

      autoTable(doc, {
        startY: y,
        head: [['Data', 'Placa', 'Litros', 'Valor', 'R$/L', 'Desvio', 'Motorista', 'Posto', 'Anomalias']],
        body: rows,
        margin: { left: margin, right: margin },
        theme: 'striped',
        headStyles: { fillColor: [245, 158, 11], fontSize: 7 },
        styles: { fontSize: 7, cellPadding: 1.5 },
        columnStyles: {
          0: { cellWidth: 22 },
          2: { halign: 'right', cellWidth: 14 },
          3: { halign: 'right', cellWidth: 18 },
          4: { halign: 'right', cellWidth: 14 },
          5: { halign: 'right', cellWidth: 14 },
        },
      });
    }

    doc.save(`auditoria-combustivel-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await vehicleApi.syncVeloe();
      if (result.status === 'unavailable') {
        toast.error('Credenciais Veloe não configuradas.');
      } else {
        toast.success(`Sincronizado: ${result.synced} novos, ${result.skipped} já existentes.`);
        fetchData();
        vehicleApi.getVeloeCardsDetail().then(setVeloeCards).catch(() => {});
      }
    } catch {
      toast.error('Erro ao sincronizar dados Veloe.');
    } finally {
      setSyncing(false);
    }
  };

  const canExport = data && data.entries.length > 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Auditoria de Combustível</h1>
            <p className="text-xs text-gray-400">Investigação de anomalias e inconsistências</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
        {/* Sync button */}
        <button
          onClick={handleSync}
          disabled={syncing}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Sincronizando...' : 'Sincronizar Veloe'}
        </button>
        {/* Export dropdown */}
        <div ref={exportRef} className="relative">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            disabled={!canExport}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-4 h-4" />
            Exportar
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {showExportMenu && canExport && (
            <div className="absolute right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20 min-w-[160px]">
              <button
                onClick={handleExportCsv}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <FileSpreadsheet className="w-4 h-4 text-green-600" />
                Exportar CSV
              </button>
              <button
                onClick={handleExportPdf}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <FileText className="w-4 h-4 text-red-500" />
                Exportar PDF
              </button>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* FilterBar */}
      <FilterBar
        period={period}
        onPeriodChange={handlePeriodChange}
        defaultPreset="30d"
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        activeExtraCount={activeExtraCount}
        extraFilters={
          <>
            <select
              value={vehicleId}
              onChange={e => { setVehicleId(e.target.value); setOffset(0); }}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 min-w-[120px]"
            >
              <option value="">Todos veículos</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </select>
            <select
              value={gasStationState}
              onChange={e => { setGasStationState(e.target.value); setOffset(0); }}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 min-w-[100px]"
            >
              <option value="">Todos estados</option>
              {(data?.summary.availableStates ?? []).map(st => <option key={st} value={st}>{st}</option>)}
            </select>
            <input
              type="text"
              value={driverName}
              onChange={e => { setDriverName(e.target.value); setOffset(0); }}
              placeholder="Motorista..."
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 w-[120px]"
            />
            <select
              value={source}
              onChange={e => { setSource(e.target.value); setOffset(0); }}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30"
            >
              <option value="">Todas fontes</option>
              <option value="manual">Manual</option>
              <option value="veloe">Veloe</option>
            </select>
            <input
              type="text"
              value={fuelType}
              onChange={e => { setFuelType(e.target.value); setOffset(0); }}
              placeholder="Combustível..."
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 w-[110px]"
            />
            <input
              type="text"
              value={stationName}
              onChange={e => { setStationName(e.target.value); setOffset(0); }}
              placeholder="Posto..."
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 w-[110px]"
            />
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard icon={<DollarSign className="w-5 h-5 text-green-500" />} label="Total Gasto" value={s ? fmtCurrency(s.totalAmount) : '—'} sub="no período" bg="bg-green-50" color="text-green-700" loading={loading} />
        <KpiCard icon={<Droplets className="w-5 h-5 text-blue-500" />} label="Litros" value={s ? s.totalLiters.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : '—'} sub="abastecidos" bg="bg-blue-50" color="text-blue-700" loading={loading} />
        <KpiCard icon={<AlertTriangle className="w-5 h-5 text-amber-500" />} label="Anomalias" value={s ? `${s.totalAnomalies}` : '—'} sub={s ? `${s.anomalyRate}% dos registros` : ''} bg="bg-amber-50" color="text-amber-700" loading={loading} />
        <KpiCard icon={<DollarSign className="w-5 h-5 text-purple-500" />} label="Preço Médio/L" value={s && s.avgPricePerLiter > 0 ? `R$ ${s.avgPricePerLiter.toFixed(2)}` : '—'} sub="por litro" bg="bg-purple-50" color="text-purple-700" loading={loading} />
        <KpiCard icon={<Gauge className="w-5 h-5 text-teal-500" />} label="Consumo Médio" value={s && s.avgConsumption > 0 ? `${s.avgConsumption.toFixed(1)} km/L` : '—'} sub={s ? `${s.vehiclesCount} veículos` : ''} bg="bg-teal-50" color="text-teal-700" loading={loading} />
      </div>

      {/* Anomaly chart + anomaly type toggles */}
      {s && s.byAnomalyType.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-5">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h3 className="text-base font-semibold text-gray-800">Distribuição de Anomalias</h3>
            <span className="text-xs text-gray-400 ml-1">({s.byAnomalyType.reduce((a, b) => a + b.count, 0)} total)</span>
          </div>
          <div className="mb-5">
            <ResponsiveContainer width="100%" height={Math.max(160, s.byAnomalyType.length * 40)}>
              <BarChart data={s.byAnomalyType} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barSize={20}>
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="label" tick={{ fontSize: 12, fill: '#374151' }} axisLine={false} tickLine={false} width={160} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', fontSize: '13px', color: '#F9FAFB', padding: '8px 12px' }}
                  labelStyle={{ color: '#D1D5DB', fontWeight: 600, marginBottom: '2px' }}
                  itemStyle={{ color: '#F9FAFB' }}
                  formatter={(value: any) => [`${value} ocorrências`, '']}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {s.byAnomalyType.map((item, idx) => (
                    <Cell key={idx} fill={SEVERITY_COLORS[item.type] ?? '#6b7280'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2.5 block">Filtrar por tipo</span>
            <div className="flex flex-wrap gap-2">
              {ANOMALY_OPTIONS.map(({ type, label }) => {
                const active = selectedAnomalies.includes(type);
                const dotColor = SEVERITY_COLORS[type] ?? '#6b7280';
                return (
                  <button
                    key={type}
                    onClick={() => toggleAnomaly(type)}
                    className={`flex items-center gap-2 text-[13px] px-3 py-1.5 rounded-lg border transition-colors ${
                      active ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Audit table */}
      <div ref={tableRef}>
        <FuelAuditTable entries={data?.entries ?? []} loading={loading} sortBy={sortBy} sortDir={sortDir} onSort={handleSort} />
      </div>

      {/* Pagination */}
      {pagination && pagination.total > LIMIT && (
        <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
          <span className="text-xs text-gray-500">
            {pagination.offset + 1}–{Math.min(pagination.offset + LIMIT, pagination.total)} de {pagination.total}
          </span>
          <div className="flex items-center gap-2">
            <button onClick={() => goToPage(Math.max(0, offset - LIMIT))} disabled={offset === 0} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs text-gray-600 font-medium">{currentPage} / {totalPages}</span>
            <button onClick={() => goToPage(offset + LIMIT)} disabled={offset + LIMIT >= pagination.total} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Veloe Cards Section — collapsible */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setCardsExpanded(e => !e)}
          className="w-full flex items-center justify-between px-5 py-4 border-b border-gray-100 hover:bg-gray-50/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-500" />
            <h3 className="font-semibold text-gray-900">Cartões Veloe</h3>
            <span className="text-xs text-gray-400 ml-1">{veloeCards.length} cartões</span>
          </div>
          {cardsExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        {cardsExpanded && (
          veloeCardsLoading ? (
            <div className="p-8 text-center"><div className="animate-pulse text-sm text-gray-400">Carregando cartões...</div></div>
          ) : veloeCards.length === 0 ? (
            <div className="p-8 text-center"><p className="text-sm text-gray-400">Nenhum cartão Veloe encontrado no contrato.</p></div>
          ) : (
            <>
              {/* Desktop */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead className="bg-gray-50/80 border-b border-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase">Veículo</th>
                      <th className="px-3 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase">Motorista</th>
                      <th className="px-3 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase">Cartão</th>
                      <th className="px-3 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase">Status</th>
                      <th className="px-3 py-2 text-right text-[10px] font-semibold text-gray-500 uppercase">Saldo</th>
                      <th className="px-3 py-2 text-right text-[10px] font-semibold text-gray-500 uppercase">Limite</th>
                      <th className="px-3 py-2 text-right text-[10px] font-semibold text-gray-500 uppercase">Gasto no mês</th>
                      <th className="px-3 py-2 text-right text-[10px] font-semibold text-gray-500 uppercase">Litros mês</th>
                      <th className="px-3 py-2 text-center text-[10px] font-semibold text-gray-500 uppercase">Abast. mês</th>
                      <th className="px-3 py-2 text-left text-[10px] font-semibold text-gray-500 uppercase">Último abast.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {veloeCards.map(c => {
                      const isActive = c.status.toLowerCase().includes('ativo') && !c.status.toLowerCase().includes('bloq');
                      const isUnlinked = !c.vehicleId;
                      return (
                        <tr key={c.cardNumber} className={`hover:bg-gray-50/60 ${isUnlinked ? 'opacity-60' : ''}`}>
                          <td className="px-3 py-2">
                            <span className={`font-semibold ${isUnlinked ? 'text-gray-400 italic' : 'text-gray-900'}`}>{c.plate}</span>
                            <span className={`text-[11px] ml-1.5 text-gray-400`}>{c.vehicleModel}</span>
                          </td>
                          <td className="px-3 py-2 text-gray-600 text-xs">{c.driverName ?? '—'}</td>
                          <td className="px-3 py-2 text-gray-600 font-mono text-xs">{c.cardNumber}</td>
                          <td className="px-3 py-2">
                            <Badge variant={isActive ? 'success' : 'error'} size="sm">{c.status}</Badge>
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-medium text-gray-900">
                            {c.balance != null ? fmtCurrency(c.balance) : '—'}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-gray-600">
                            {c.limit != null ? fmtCurrency(c.limit) : '—'}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-gray-700">{fmtCurrency(c.monthSpent)}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-gray-700">{c.monthLiters.toFixed(1)}</td>
                          <td className="px-3 py-2 text-center tabular-nums text-gray-600">{c.monthRefuels}</td>
                          <td className="px-3 py-2 text-gray-600 text-xs">
                            {c.lastRefuelDate ? (
                              <span>
                                {fmtDate(c.lastRefuelDate)}
                                {c.lastRefuelStation && <span className="text-gray-400 ml-1">· {c.lastRefuelStation}</span>}
                                {c.lastRefuelStatus === 'NEGADA' && <Badge variant="error" size="sm" className="ml-1">Negada</Badge>}
                              </span>
                            ) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* Mobile */}
              <div className="md:hidden divide-y divide-gray-100">
                {veloeCards.map(c => {
                  const isActive = c.status.toLowerCase().includes('ativo') && !c.status.toLowerCase().includes('bloq');
                  const isUnlinked = !c.vehicleId;
                  return (
                    <div key={c.cardNumber} className={`p-3 space-y-1.5 ${isUnlinked ? 'opacity-60' : ''}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <span className={`font-semibold text-sm ${isUnlinked ? 'text-gray-400 italic' : 'text-gray-900'}`}>{c.plate}</span>
                          <span className="text-xs text-gray-400 ml-1">{c.vehicleModel}</span>
                        </div>
                        <Badge variant={isActive ? 'success' : 'error'} size="sm">{c.status}</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        <div><span className="text-gray-400">Cartão:</span> <span className="font-mono">{c.cardNumber}</span></div>
                        <div><span className="text-gray-400">Motorista:</span> {c.driverName ?? '—'}</div>
                        <div><span className="text-gray-400">Saldo:</span> <span className="font-medium">{c.balance != null ? fmtCurrency(c.balance) : '—'}</span></div>
                        <div><span className="text-gray-400">Limite:</span> {c.limit != null ? fmtCurrency(c.limit) : '—'}</div>
                        <div><span className="text-gray-400">Gasto mês:</span> {fmtCurrency(c.monthSpent)}</div>
                        <div><span className="text-gray-400">Litros mês:</span> {c.monthLiters.toFixed(1)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
}

function KpiCard({ icon, label, value, sub, bg, color, loading }: {
  icon: React.ReactNode; label: string; value: string; sub: string;
  bg: string; color: string; loading: boolean;
}) {
  return (
    <div className={`${bg} rounded-xl p-5`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className={`text-sm font-medium ${color.replace('700', '600')}`}>{label}</span>
      </div>
      {loading ? (
        <div className={`h-8 w-24 ${bg.replace('50', '100')} animate-pulse rounded`} />
      ) : (
        <p className={`text-2xl font-bold ${color} leading-tight`}>{value}</p>
      )}
      <p className={`text-xs ${color.replace('700', '500')} mt-1`}>{sub}</p>
    </div>
  );
}

export default JapFleetFuelAuditPage;
