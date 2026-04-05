import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
} from 'recharts';
import { Fuel } from 'lucide-react';
import { Card } from '../ui/Card';

interface VehicleRankingItem {
  vehicleId: string;
  plate: string;
  model: string;
  kmPerLiter: number | null;
}

interface Props {
  data: VehicleRankingItem[];
  loading: boolean;
}

const getBarColor = (kmPerLiter: number): string => {
  if (kmPerLiter >= 4.0) return '#22c55e';
  if (kmPerLiter >= 3.0) return '#eab308';
  return '#ef4444';
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload[0]) return null;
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
      <p style={{ color: '#9CA3AF', marginBottom: 4 }}>{label}</p>
      <p style={{ color: getBarColor(payload[0].value) }}>
        {(payload[0].value as number).toFixed(2)} km/L
      </p>
    </div>
  );
};

export const ReportsFuelRanking: React.FC<Props> = ({ data, loading }) => {
  const displayData = (data ?? [])
    .filter(v => v.kmPerLiter !== null)
    .slice(0, 10)
    .map(v => ({
      name: v.plate,
      value: parseFloat((v.kmPerLiter as number).toFixed(2)),
      model: v.model,
    }));

  return (
    <Card title="Ranking de Consumo (km/L)" icon={Fuel}>
      {loading ? (
        <div className="h-48 flex items-center justify-center">
          <div className="animate-pulse text-sm text-zinc-400">Carregando...</div>
        </div>
      ) : displayData.length === 0 ? (
        <div className="h-48 flex items-center justify-center">
          <p className="text-sm text-zinc-400">
            Dados de consumo indisponíveis. Registre abastecimentos com odômetro para calcular.
          </p>
        </div>
      ) : (
        <div style={{ width: '100%', height: Math.max(180, displayData.length * 38) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={displayData}
              layout="vertical"
              margin={{ top: 0, right: 60, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                unit=" km/L"
                domain={[0, 'auto']}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                width={72}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="value"
                radius={[0, 4, 4, 0]}
                label={{
                  position: 'right',
                  fontSize: 11,
                  fill: '#374151',
                  formatter: (value) => (typeof value === 'number' ? value.toFixed(1) : ''),
                }}
              >
                {displayData.map((entry, index) => (
                  <Cell key={index} fill={getBarColor(entry.value)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Legend */}
      {displayData.length > 0 && (
        <div className="mt-3 flex items-center gap-6 justify-center text-xs text-zinc-500">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-green-500 inline-block" />
            <span>≥ 4 km/L (ótimo)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-yellow-500 inline-block" />
            <span>≥ 3 km/L (regular)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />
            <span>{'< 3 km/L (atenção)'}</span>
          </div>
        </div>
      )}
    </Card>
  );
};
