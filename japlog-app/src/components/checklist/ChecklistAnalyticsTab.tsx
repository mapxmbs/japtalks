import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts';
import { CheckCircle, XCircle, Clock, TrendingUp, AlertTriangle } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import { Vehicle } from '@/types/vehicle';

interface ChecklistAnalyticsTabProps {
  vehicles: Vehicle[];
}

const SKELETON = <div className="h-4 bg-gray-100 animate-pulse rounded w-full" />;

export const ChecklistAnalyticsTab: React.FC<ChecklistAnalyticsTabProps> = ({ vehicles }) => {
  const [data, setData] = useState<Awaited<ReturnType<typeof vehicleApi.getChecklistAnalytics>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [vehicleId, setVehicleId] = useState('');

  useEffect(() => {
    setLoading(true);
    vehicleApi
      .getChecklistAnalytics({ days, vehicleId: vehicleId || undefined })
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [days, vehicleId]);

  const selectClass =
    'border border-gray-200 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 cursor-pointer';

  const ov = data?.overview;

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={selectClass}>
          <option value={7}>Últimos 7 dias</option>
          <option value={30}>Últimos 30 dias</option>
          <option value={60}>Últimos 60 dias</option>
          <option value={90}>Últimos 90 dias</option>
        </select>
        <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className={selectClass}>
          <option value="">Todos os veículos</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>
          ))}
        </select>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-card">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-gray-500" />
            <span className="text-xs text-gray-500">Total realizadas</span>
          </div>
          {loading ? SKELETON : <p className="text-2xl font-bold text-gray-900">{ov?.total ?? 0}</p>}
          <p className="text-xs text-gray-400 mt-0.5">no período</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-card">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span className="text-xs text-gray-500">Aprovadas</span>
          </div>
          {loading ? SKELETON : <p className="text-2xl font-bold text-green-700">{ov?.approved ?? 0}</p>}
          {!loading && ov && ov.total > 0 && (
            <p className="text-xs text-gray-400 mt-0.5">{Math.round((ov.approved / ov.total) * 100)}% do total</p>
          )}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-card">
          <div className="flex items-center gap-2 mb-1">
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-xs text-gray-500">Reprovadas</span>
          </div>
          {loading ? SKELETON : <p className="text-2xl font-bold text-red-600">{ov?.rejected ?? 0}</p>}
          {!loading && ov && ov.total > 0 && (
            <p className="text-xs text-gray-400 mt-0.5">{Math.round((ov.rejected / ov.total) * 100)}% do total</p>
          )}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-card">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-yellow-500" />
            <span className="text-xs text-gray-500">Pendentes revisão</span>
          </div>
          {loading ? SKELETON : <p className="text-2xl font-bold text-yellow-600">{ov?.pendingReview ?? 0}</p>}
        </div>
      </div>

      {/* Compliance + Score row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-card">
          <p className="text-sm font-semibold text-gray-700 mb-1">Score médio</p>
          {loading ? (
            <div className="h-6 bg-gray-100 animate-pulse rounded w-20" />
          ) : (
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-gray-900">{ov?.avgScore ?? 0}</span>
              <span className="text-sm text-gray-500 mb-0.5">/ 100</span>
            </div>
          )}
          {!loading && ov && (
            <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${(ov.avgScore ?? 0) >= 80 ? 'bg-green-500' : (ov.avgScore ?? 0) >= 60 ? 'bg-yellow-400' : 'bg-red-500'}`}
                style={{ width: `${ov.avgScore ?? 0}%` }}
              />
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-card">
          <p className="text-sm font-semibold text-gray-700 mb-1">Taxa de cumprimento de atribuições</p>
          {loading ? (
            <div className="h-6 bg-gray-100 animate-pulse rounded w-20" />
          ) : ov?.assignmentComplianceRate !== null && ov?.assignmentComplianceRate !== undefined ? (
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-gray-900">{ov.assignmentComplianceRate}</span>
              <span className="text-sm text-gray-500 mb-0.5">%</span>
            </div>
          ) : (
            <p className="text-sm text-gray-400 mt-1">Sem atribuições no período</p>
          )}
          {!loading && ov?.assignmentComplianceRate !== null && ov?.assignmentComplianceRate !== undefined && (
            <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${ov.assignmentComplianceRate >= 80 ? 'bg-green-500' : ov.assignmentComplianceRate >= 50 ? 'bg-yellow-400' : 'bg-red-500'}`}
                style={{ width: `${ov.assignmentComplianceRate}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Daily trend chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card">
        <p className="text-sm font-semibold text-gray-700 mb-4">Inspeções realizadas por dia</p>
        {loading ? (
          <div className="h-48 bg-gray-50 animate-pulse rounded-lg" />
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={data?.dailyTrend ?? []} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: '#9ca3af' }}
                tickFormatter={(v: string) => v.slice(5)}
              />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} allowDecimals={false} />
              <Tooltip
                formatter={(value) => [typeof value === 'number' ? value : 0, 'Inspeções']}
                labelFormatter={(label) => (typeof label === 'string' ? label : String(label ?? ''))}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#16a34a"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bottom row: by-template + top failed items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By template */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card">
          <p className="text-sm font-semibold text-gray-700 mb-4">Compliance por template</p>
          {loading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-8 bg-gray-100 animate-pulse rounded" />)}</div>
          ) : !data?.byTemplate.length ? (
            <p className="text-sm text-gray-400">Sem dados no período</p>
          ) : (
            <div className="space-y-3">
              {data.byTemplate.map((t) => (
                <div key={t.templateId ?? '_'}>
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="font-medium text-gray-700 truncate max-w-[60%]">{t.templateName}</span>
                    <span className="text-gray-500">{t.complianceRate}% — {t.total} execuções</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${t.complianceRate >= 80 ? 'bg-green-500' : t.complianceRate >= 50 ? 'bg-yellow-400' : 'bg-red-500'}`}
                      style={{ width: `${t.complianceRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top failed items */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <p className="text-sm font-semibold text-gray-700">Top itens reprovados</p>
          </div>
          {loading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-7 bg-gray-100 animate-pulse rounded" />)}</div>
          ) : !data?.topFailedItems.length ? (
            <p className="text-sm text-gray-400">Nenhuma reprovação no período 🎉</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={data.topFailedItems.slice(0, 8)}
                layout="vertical"
                margin={{ top: 0, right: 8, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3af' }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#6b7280' }}
                  width={120}
                  tickFormatter={(v: string) => v.length > 18 ? v.slice(0, 18) + '…' : v}
                />
                <Tooltip formatter={(value) => [typeof value === 'number' ? value : 0, 'Reprovações']} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {data.topFailedItems.slice(0, 8).map((_, i) => (
                    <Cell key={i} fill={i === 0 ? '#ef4444' : i <= 2 ? '#f97316' : '#fbbf24'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
