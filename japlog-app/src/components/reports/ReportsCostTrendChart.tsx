import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Card } from '../ui/Card';
import type { ReportsMonthlyCostPoint } from '../../types/vehicle';

interface Props {
  data: ReportsMonthlyCostPoint[];
  loading: boolean;
}

const fmtBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || payload.length === 0) return null;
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
      {payload.map((entry: any) => (
        <p key={entry.dataKey} style={{ color: entry.color, margin: '2px 0' }}>
          {entry.name}: {fmtBRL(entry.value ?? 0)}
        </p>
      ))}
      {payload.length >= 2 && (
        <p style={{ color: '#D1D5DB', marginTop: 4, borderTop: '1px solid #374151', paddingTop: 4 }}>
          Total: {fmtBRL(payload.reduce((s: number, e: any) => s + (e.value ?? 0), 0))}
        </p>
      )}
    </div>
  );
};

export const ReportsCostTrendChart: React.FC<Props> = ({ data, loading }) => {
  return (
    <Card fillHeight title="Tendências de Custos" icon={TrendingUp}>
      <div className="flex-1 min-h-0 w-full" style={{ minHeight: '18rem' }}>
        {loading ? (
          <div className="h-full flex items-center justify-center" style={{ minHeight: '18rem' }}>
            <div className="animate-pulse text-sm text-zinc-400">Carregando dados...</div>
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center" style={{ minHeight: '18rem' }}>
            <p className="text-sm text-zinc-400">Nenhum dado disponível para o período.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minHeight={288}>
            <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="reportsFuelGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="reportsMaintGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="reportsFinesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) =>
                  v >= 1000 ? `R$${(v / 1000).toFixed(0)}k` : `R$${v}`
                }
                width={64}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="fuel"
                name="Combustível"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="url(#reportsFuelGrad)"
                dot={false}
                activeDot={{ r: 5, fill: '#3b82f6', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="maintenance"
                name="Manutenção"
                stroke="#ef4444"
                strokeWidth={2}
                fill="url(#reportsMaintGrad)"
                dot={false}
                activeDot={{ r: 5, fill: '#ef4444', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="fines"
                name="Multas"
                stroke="#f97316"
                strokeWidth={2}
                fill="url(#reportsFinesGrad)"
                dot={false}
                activeDot={{ r: 5, fill: '#f97316', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-3 flex items-center justify-center gap-6 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-blue-500" />
          <span className="text-xs text-zinc-500">Combustível</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500" />
          <span className="text-xs text-zinc-500">Manutenção</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-orange-500" />
          <span className="text-xs text-zinc-500">Multas</span>
        </div>
      </div>
    </Card>
  );
};
