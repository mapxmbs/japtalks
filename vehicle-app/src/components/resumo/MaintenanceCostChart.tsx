import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { mockMaintenanceCostData } from '../../data/resumoMockData';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

export const MaintenanceCostChart: React.FC = () => {
  const [period, setPeriod] = useState<'6m' | '12m'>('6m');
  const chartData = period === '6m' ? mockMaintenanceCostData : mockMaintenanceCostData;

  return (
    <div className="bg-white p-6 rounded-xl shadow-card border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          <span className="w-2 h-6 bg-gray-800 rounded-full" />
          Tendência de Gastos com Manutenção
        </h3>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as '6m' | '12m')}
          className="bg-gray-50 border border-gray-200 text-gray-700 text-xs rounded px-2 py-1 outline-none focus:ring-1 focus:ring-gray-500"
        >
          <option value="6m">Últimos 6 meses</option>
          <option value="12m">Este ano</option>
        </select>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="maintenanceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#333333" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#333333" stopOpacity={0} />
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
              tickFormatter={(v: number) => `R$${(v / 1000).toFixed(0)}k`}
              width={60}
            />
            <Tooltip
              formatter={(value: number | undefined) => [
                value != null ? formatCurrency(value) : '-',
                'Custo',
              ]}
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelStyle={{ color: '#6B7280' }}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="#333333"
              strokeWidth={2}
              fill="url(#maintenanceGradient)"
              dot={{ r: 4, fill: '#FFFFFF', stroke: '#333333', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#333333', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
