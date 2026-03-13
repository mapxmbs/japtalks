import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Download,
  DollarSign,
  Droplets,
  AlertTriangle,
  Gauge,
  Truck,
  ChevronLeft,
  ChevronRight,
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
import { FilterBar } from '../components/ui/FilterBar';
import { FuelAuditTable } from '../components/fuel/FuelAuditTable';
import { vehicleApi } from '../services/vehicleApi';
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
};

function fmtCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const LIMIT = 50;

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
  const [vehicles, setVehicles] = useState<Array<{ id: string; plate: string }>>([]);

  useEffect(() => {
    vehicleApi.listVehicles({ limit: 500 }).then(vs => {
      setVehicles(vs.map(v => ({ id: v.id, plate: v.plate })));
    }).catch(() => {});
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
      const result = await vehicleApi.getFuelAudit(filters);
      setData(result);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [period.from, period.to, vehicleId, driverName, source, fuelType, stationName, selectedAnomalies, offset, sortBy, sortDir]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePeriodChange = (from: string, to: string) => {
    setPeriod({ from, to });
    setOffset(0);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setOffset(0);
  };

  const toggleAnomaly = (type: FuelAnomalyType) => {
    setSelectedAnomalies(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type],
    );
    setOffset(0);
  };

  const clearFilters = () => {
    setVehicleId('');
    setDriverName('');
    setSource('');
    setFuelType('');
    setStationName('');
    setSelectedAnomalies([]);
    setPeriod({ from: '', to: '' });
    setOffset(0);
  };

  const hasActiveFilters = !!(vehicleId || driverName || source || fuelType || stationName || selectedAnomalies.length > 0);
  const activeExtraCount = [vehicleId, driverName, source, fuelType, stationName].filter(Boolean).length + (selectedAnomalies.length > 0 ? 1 : 0);

  const s = data?.summary;
  const pagination = data?.pagination;
  const totalPages = pagination ? Math.ceil(pagination.total / LIMIT) : 0;
  const currentPage = pagination ? Math.floor(pagination.offset / LIMIT) + 1 : 1;

  // Export CSV
  const handleExportCsv = () => {
    if (!data || data.entries.length === 0) return;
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
    const headers = [
      'Data', 'Placa', 'Veículo', 'Motorista', 'Litros', 'Valor', 'Preço/L',
      'Odômetro', 'Km Percorrido', 'Consumo km/L', 'Desvio %', 'Custo/km',
      'Posto', 'Endereço', 'Fonte', 'Status', 'Anomalias',
    ];
    lines.push(headers.map(esc).join(SEP));
    for (const e of data.entries) {
      const row = [
        new Date(e.refuelDate).toLocaleString('pt-BR'),
        e.vehiclePlate,
        e.vehicleModel,
        e.driverName ?? '',
        e.liters.toLocaleString('pt-BR'),
        fmtCurrency(e.amount),
        e.pricePerLiter != null ? `R$ ${e.pricePerLiter.toFixed(2)}` : '',
        e.odometerKm != null ? String(e.odometerKm) : '',
        e.kmTraveled != null ? e.kmTraveled.toLocaleString('pt-BR') : '',
        e.effectiveAverage != null ? e.effectiveAverage.toFixed(2) : '',
        e.consumptionDeviation != null ? e.consumptionDeviation.toFixed(1) : '',
        e.costPerKm != null ? `R$ ${e.costPerKm.toFixed(2)}` : '',
        e.stationName ?? '',
        e.gasStationAddress ?? '',
        e.source === 'veloe' ? 'Veloe' : 'Manual',
        e.veloeStatus ?? '',
        e.anomalies.map(a => a.label).join(', '),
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
        <button
          onClick={handleExportCsv}
          disabled={!data || data.entries.length === 0}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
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
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30 min-w-[120px]"
            >
              <option value="">Todos veículos</option>
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.plate}</option>)}
            </select>
            <input
              type="text"
              value={driverName}
              onChange={e => { setDriverName(e.target.value); setOffset(0); }}
              placeholder="Motorista..."
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30 w-[120px]"
            />
            <select
              value={source}
              onChange={e => { setSource(e.target.value); setOffset(0); }}
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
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
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30 w-[110px]"
            />
            <input
              type="text"
              value={stationName}
              onChange={e => { setStationName(e.target.value); setOffset(0); }}
              placeholder="Posto..."
              className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-amber-500/30 w-[110px]"
            />
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiCard
          icon={<DollarSign className="w-4 h-4 text-green-500" />}
          label="Total Gasto"
          value={s ? fmtCurrency(s.totalAmount) : '—'}
          sub="no período"
          bg="bg-green-50"
          color="text-green-700"
          loading={loading}
        />
        <KpiCard
          icon={<Droplets className="w-4 h-4 text-blue-500" />}
          label="Litros"
          value={s ? s.totalLiters.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : '—'}
          sub="abastecidos"
          bg="bg-blue-50"
          color="text-blue-700"
          loading={loading}
        />
        <KpiCard
          icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
          label="Anomalias"
          value={s ? `${s.totalAnomalies}` : '—'}
          sub={s ? `${s.anomalyRate}% dos registros` : ''}
          bg="bg-amber-50"
          color="text-amber-700"
          loading={loading}
        />
        <KpiCard
          icon={<DollarSign className="w-4 h-4 text-purple-500" />}
          label="Preço Médio/L"
          value={s && s.avgPricePerLiter > 0 ? `R$ ${s.avgPricePerLiter.toFixed(2)}` : '—'}
          sub="por litro"
          bg="bg-purple-50"
          color="text-purple-700"
          loading={loading}
        />
        <KpiCard
          icon={<Gauge className="w-4 h-4 text-teal-500" />}
          label="Consumo Médio"
          value={s && s.avgConsumption > 0 ? `${s.avgConsumption.toFixed(1)} km/L` : '—'}
          sub={s ? `${s.vehiclesCount} veículos` : ''}
          bg="bg-teal-50"
          color="text-teal-700"
          loading={loading}
        />
      </div>

      {/* Anomaly chart + anomaly type toggles */}
      {s && s.byAnomalyType.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-gray-700">Distribuição de Anomalias</h3>
          </div>
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 min-w-0">
              <ResponsiveContainer width="100%" height={Math.max(120, s.byAnomalyType.length * 32)}>
                <BarChart data={s.byAnomalyType} layout="vertical" margin={{ top: 0, right: 30, left: 0, bottom: 0 }}>
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: '#374151' }} axisLine={false} tickLine={false} width={140} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', fontSize: '12px', color: '#F9FAFB' }}
                    labelStyle={{ color: '#9CA3AF' }}
                    formatter={(value: any) => [`${value} ocorrências`, '']}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {s.byAnomalyType.map((item, idx) => (
                      <Cell key={idx} fill={SEVERITY_COLORS[item.type] ?? '#6b7280'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap lg:flex-col gap-1.5 lg:w-52 shrink-0">
              <span className="text-xs text-gray-400 font-medium mb-1 w-full">Filtrar por tipo:</span>
              {ANOMALY_OPTIONS.map(({ type, label }) => {
                const active = selectedAnomalies.includes(type);
                return (
                  <button
                    key={type}
                    onClick={() => toggleAnomaly(type)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      active
                        ? 'bg-amber-100 border-amber-300 text-amber-800 font-semibold'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Audit table */}
      <FuelAuditTable
        entries={data?.entries ?? []}
        loading={loading}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
      />

      {/* Pagination */}
      {pagination && pagination.total > LIMIT && (
        <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
          <span className="text-xs text-gray-500">
            {pagination.offset + 1}–{Math.min(pagination.offset + LIMIT, pagination.total)} de {pagination.total}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOffset(Math.max(0, offset - LIMIT))}
              disabled={offset === 0}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs text-gray-600 font-medium">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setOffset(offset + LIMIT)}
              disabled={offset + LIMIT >= pagination.total}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ icon, label, value, sub, bg, color, loading }: {
  icon: React.ReactNode; label: string; value: string; sub: string;
  bg: string; color: string; loading: boolean;
}) {
  return (
    <div className={`${bg} rounded-xl p-4`}>
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <span className={`text-xs font-medium ${color.replace('700', '600')}`}>{label}</span>
      </div>
      {loading ? (
        <div className={`h-7 w-20 ${bg.replace('50', '100')} animate-pulse rounded`} />
      ) : (
        <p className={`text-xl font-bold ${color}`}>{value}</p>
      )}
      <p className={`text-xs ${color.replace('700', '400')} mt-0.5`}>{sub}</p>
    </div>
  );
}

export default JapFleetFuelAuditPage;
