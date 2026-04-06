import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Activity, MapPin, Truck } from 'lucide-react';
import type { ReportsVehicleProductivity } from '../../types/vehicle';

interface Props {
  totalKmTraveled: number;
  vehicleProductivity: ReportsVehicleProductivity[];
  loading: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0];
  const row: ReportsVehicleProductivity = p?.payload;
  return (
    <div
      style={{
        backgroundColor: '#1F2937',
        border: 'none',
        borderRadius: '8px',
        padding: '10px 14px',
        fontSize: '12px',
        color: '#F9FAFB',
      }}
    >
      <p style={{ color: '#9CA3AF', marginBottom: 6 }}>{label}</p>
      <p style={{ color: '#60a5fa' }}>{row?.totalKm?.toLocaleString('pt-BR')} km rodados</p>
      <p style={{ color: '#9CA3AF', marginTop: 2 }}>{row?.activeDays ?? 0} dias ativos</p>
      {row?.utilizationPct != null && (
        <p style={{ color: '#34d399', marginTop: 2 }}>{row.utilizationPct}% utilização</p>
      )}
    </div>
  );
};

export const ReportsProductivitySection: React.FC<Props> = ({
  totalKmTraveled,
  vehicleProductivity,
  loading,
}) => {
  const avgUtilization =
    vehicleProductivity.length > 0
      ? Math.round(
          vehicleProductivity
            .filter(v => v.utilizationPct != null)
            .reduce((s, v) => s + (v.utilizationPct ?? 0), 0) /
            vehicleProductivity.filter(v => v.utilizationPct != null).length
        )
      : null;

  const fmtKm = (km: number) =>
    km >= 1000
      ? `${(km / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k km`
      : `${km.toLocaleString('pt-BR')} km`;

  // Color gradient: best (green) → worst (yellow)
  const getBarColor = (idx: number, total: number) => {
    const hue = Math.round(120 - (idx / Math.max(total - 1, 1)) * 50);
    return `hsl(${hue}, 70%, 50%)`;
  };

  return (
    <div className="bg-white rounded-xl shadow-card border border-zinc-200 p-6 space-y-6 overflow-hidden">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
          <Activity className="w-5 h-5 text-emerald-600" strokeWidth={1.8} />
        </div>
        <div>
          <h3 className="font-semibold text-zinc-900">Produtividade da Frota</h3>
          <p className="text-xs text-zinc-400 mt-0.5">Km rodados e utilização por veículo no período</p>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <MapPin className="w-4 h-4 text-blue-500" />
            <span className="text-xs font-medium text-blue-600">Km Totais</span>
          </div>
          {loading ? (
            <div className="h-7 w-24 bg-blue-100 animate-pulse rounded" />
          ) : (
            <p className="text-2xl font-bold text-blue-700">{fmtKm(totalKmTraveled)}</p>
          )}
          <p className="text-xs text-blue-400 mt-0.5">rodados no período</p>
        </div>

        <div className="bg-emerald-50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-4 h-4 text-emerald-500" />
            <span className="text-xs font-medium text-emerald-600">Utilização Média</span>
          </div>
          {loading ? (
            <div className="h-7 w-20 bg-emerald-100 animate-pulse rounded" />
          ) : (
            <p className="text-2xl font-bold text-emerald-700">
              {avgUtilization != null ? `${avgUtilization}%` : '—'}
            </p>
          )}
          <p className="text-xs text-emerald-400 mt-0.5">dias com atividade</p>
        </div>

        <div className="bg-purple-50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <Truck className="w-4 h-4 text-purple-500" />
            <span className="text-xs font-medium text-purple-600">Veículos Ativos</span>
          </div>
          {loading ? (
            <div className="h-7 w-12 bg-purple-100 animate-pulse rounded" />
          ) : (
            <p className="text-2xl font-bold text-purple-700">{vehicleProductivity.length}</p>
          )}
          <p className="text-xs text-purple-400 mt-0.5">com registros no período</p>
        </div>
      </div>

      {/* Bar chart */}
      {loading ? (
        <div className="h-48 flex items-center justify-center">
          <div className="animate-pulse text-sm text-zinc-400">Carregando...</div>
        </div>
      ) : vehicleProductivity.length === 0 ? (
        <div className="h-32 flex items-center justify-center">
          <p className="text-sm text-zinc-400">Nenhum dado de km disponível no período.</p>
        </div>
      ) : (
        <div>
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">
            Ranking por Km Rodados
          </p>
          <ResponsiveContainer width="100%" height={Math.max(180, vehicleProductivity.length * 38)}>
            <BarChart
              data={vehicleProductivity}
              layout="vertical"
              margin={{ top: 0, right: 40, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 10, fill: '#9CA3AF' }}
                axisLine={false}
                tickLine={false}
                domain={[0, 'auto']}
                tickFormatter={(v: number) =>
                  v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                }
              />
              <YAxis
                type="category"
                dataKey="plate"
                tick={{ fontSize: 11, fill: '#374151' }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="totalKm" name="Km Rodados" radius={[0, 4, 4, 0]}>
                {vehicleProductivity.map((_, idx) => (
                  <Cell key={idx} fill={getBarColor(idx, vehicleProductivity.length)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
