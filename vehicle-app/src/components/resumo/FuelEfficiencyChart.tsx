import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { mockFuelEfficiencyData } from '../../data/resumoMockData';

export const FuelEfficiencyChart: React.FC = () => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-card border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          <span className="w-2 h-6 bg-green-500 rounded-full" />
          Eficiência de Combustível da Frota
        </h3>
        <button className="text-xs font-medium text-gray-700 hover:underline">
          Ver relatório completo
        </button>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={mockFuelEfficiencyData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="5 5" stroke="#E5E7EB" vertical={false} />
            <XAxis
              dataKey="week"
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[1.5, 3.0]}
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `${v.toFixed(1)}`}
              width={40}
            />
            <Tooltip
              formatter={(value: number | undefined) => [
                value != null ? `${value.toFixed(1)} km/L` : '-',
                'Média',
              ]}
              contentStyle={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelStyle={{ color: '#6B7280' }}
            />
            <Line
              type="monotone"
              dataKey="avg"
              stroke="#10B981"
              strokeWidth={3}
              dot={{ r: 4, fill: '#10B981', stroke: '#FFFFFF', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#10B981', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
