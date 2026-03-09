import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { Card } from '../ui/Card';
import type { ReportsExpenseDistribution } from '../../types/vehicle';

interface Props {
  distribution: ReportsExpenseDistribution;
  loading: boolean;
}

const CATEGORIES = [
  { key: 'fuel' as const, label: 'Combustível', color: '#3b82f6' },
  { key: 'corrective' as const, label: 'Corretiva', color: '#ef4444' },
  { key: 'preventive' as const, label: 'Preventiva', color: '#10b981' },
  { key: 'fines' as const, label: 'Multas', color: '#f97316' },
  { key: 'other' as const, label: 'Outros', color: '#9ca3af' },
];

const fmtBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload[0]) return null;
  const item = payload[0];
  return (
    <div
      style={{
        backgroundColor: '#1F2937',
        border: 'none',
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '12px',
        color: '#F9FAFB',
      }}
    >
      <p style={{ color: item.payload?.color ?? '#9CA3AF', fontWeight: 600 }}>{item.name}</p>
      <p>{fmtBRL(item.value ?? 0)}</p>
    </div>
  );
};

export const ReportsExpenseDonut: React.FC<Props> = ({ distribution, loading }) => {
  const total =
    distribution.fuel +
    distribution.corrective +
    distribution.preventive +
    distribution.other +
    (distribution.fines ?? 0);

  const pieData = CATEGORIES.map(cat => ({
    name: cat.label,
    value: distribution[cat.key],
    color: cat.color,
    key: cat.key,
  })).filter(d => d.value > 0);

  const hasData = total > 0;

  return (
    <Card fillHeight title="Distribuição de Despesas" icon={PieChartIcon}>
      {loading ? (
        <div className="flex-1 flex items-center justify-center min-h-[12rem]">
          <div className="animate-pulse text-sm text-gray-400">Carregando...</div>
        </div>
      ) : !hasData ? (
        <div className="flex-1 flex items-center justify-center min-h-[12rem]">
          <p className="text-sm text-gray-400">Sem dados para o período.</p>
        </div>
      ) : (
        <>
          <div className="flex-1 flex flex-col items-center">
            <div style={{ width: '100%', height: 200, position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={88}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              {/* Center label */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center',
                  pointerEvents: 'none',
                }}
              >
                <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Total</p>
                <p className="text-base font-extrabold text-gray-900">
                  {total >= 1000
                    ? `${(total / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`
                    : fmtBRL(total)}
                </p>
              </div>
            </div>

            {/* Legend */}
            <div className="w-full space-y-2.5 mt-2">
              {CATEGORIES.filter(cat => distribution[cat.key] > 0).map(cat => {
                const pct = total > 0 ? ((distribution[cat.key] / total) * 100).toFixed(1) : '0';
                return (
                  <div key={cat.key} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-gray-600 font-medium">{cat.label}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-gray-900">{pct}%</span>
                      <span className="text-xs text-gray-400 ml-1.5">
                        {fmtBRL(distribution[cat.key])}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </Card>
  );
};
