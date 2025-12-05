import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, FileText } from 'lucide-react';
import { TimelineData } from '../../services/types';
import { formatCurrencyBRL } from '../../utils/transformers';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TimelineChartProps {
  data: TimelineData | null;
  isLoading?: boolean;
  className?: string;
}

export const TimelineChart: React.FC<TimelineChartProps> = ({ data, isLoading, className }) => {
  const chartData = useMemo(() => {
    if (!data?.timeline) {
      console.log('[TimelineChart] Sem dados de timeline:', { hasData: !!data, timeline: data?.timeline });
      return [];
    }

    console.log('[TimelineChart] Processando dados:', {
      timelineLength: data.timeline.length,
      firstPoint: data.timeline[0],
      lastPoint: data.timeline[data.timeline.length - 1],
    });

    return data.timeline.map((point) => {
      const date = parseISO(point.date);
      return {
        date: format(date, 'dd/MM', { locale: ptBR }),
        dateFull: point.date,
        volume: point.count,
        valor: Number(point.amount.toFixed(2)),
        pagos: point.paidCount,
        valorPago: Number(point.paidAmount.toFixed(2)),
      };
    });
  }, [data]);

  if (isLoading) {
    return (
      <div className={`glass-card p-6 ${className || ''}`}>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-white/60 rounded w-1/3"></div>
          <div className="h-64 bg-white/60 rounded"></div>
        </div>
      </div>
    );
  }

  if (!data || chartData.length === 0) {
    return (
      <div className={`glass-card p-8 sm:p-12 text-center ${className || ''}`}>
        <TrendingUp className="mx-auto h-16 w-16 text-japhub-gray-medium mb-4 opacity-50" />
        <h3 className="mb-2 font-sans text-lg font-semibold text-japhub-black">Nenhum dado disponível</h3>
        <p className="text-sm text-japhub-gray-medium max-w-md mx-auto">
          Não há dados no período selecionado para gerar o gráfico de timeline.
        </p>
      </div>
    );
  }

  return (
    <div className={`glass-card p-6 ${className || ''}`}>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="rounded-xl bg-info-500 p-2 text-white">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-japhub-black">Evolução Temporal</h3>
            <p className="text-sm text-japhub-gray-medium">
              Volume e valores processados ao longo do tempo
            </p>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis 
            yAxisId="left"
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
            label={{ value: 'Volume', angle: -90, position: 'insideLeft', style: { fontSize: '12px' } }}
          />
          <YAxis 
            yAxisId="right"
            orientation="right"
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
            label={{ value: 'Valor (R$)', angle: 90, position: 'insideRight', style: { fontSize: '12px' } }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '12px',
            }}
            formatter={(value: any, name: string) => {
              if (name === 'valor' || name === 'valorPago') {
                return formatCurrencyBRL(value);
              }
              return value;
            }}
            labelFormatter={(label) => {
              const dataPoint = chartData.find((d) => d.date === label);
              if (dataPoint) {
                const fullDate = parseISO(dataPoint.dateFull);
                return format(fullDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
              }
              return label;
            }}
          />
          <Legend 
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="line"
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="volume"
            name="Solicitações"
            stroke="#2563EB"
            strokeWidth={2}
            dot={{ fill: '#2563EB', r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="valor"
            name="Valor Total (R$)"
            stroke="#059669"
            strokeWidth={2}
            dot={{ fill: '#059669', r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="valorPago"
            name="Valor Pago (R$)"
            stroke="#10B981"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ fill: '#10B981', r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-info-500"></div>
          <span className="text-japhub-gray-medium">Volume de solicitações</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-success-600"></div>
          <span className="text-japhub-gray-medium">Valor total programado</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-success-400 border-2 border-success-600 border-dashed"></div>
          <span className="text-japhub-gray-medium">Valor pago</span>
        </div>
      </div>
    </div>
  );
};

