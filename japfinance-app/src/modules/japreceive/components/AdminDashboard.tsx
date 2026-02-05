import { TrendingUp, DollarSign, AlertCircle, CheckCircle, XCircle, Scale, CheckCheck } from 'lucide-react';
import { StatCard } from './StatCard';
import { PerformanceChart } from './PerformanceChart';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';

const mockStats = [
  { title: 'Previsão de Entrada', value: 'R$ 125.000', change: '+18%', icon: DollarSign, color: 'blue' as const },
  { title: 'Saldo Arrecadado', value: 'R$ 89.500', change: '+12%', icon: CheckCircle, color: 'green' as const },
  { title: 'Taxa de Sucesso', value: '78%', change: '+5%', icon: TrendingUp, color: 'purple' as const },
  { title: 'Total de Cobranças', value: '248', change: '+15', icon: DollarSign, color: 'blue' as const },
];

const secondRowStats = [
  { title: 'Cobranças Pendentes', value: '42', change: '-8', icon: AlertCircle, color: 'orange' as const },
  { title: 'Total de Negativados', value: '18', change: '+3', icon: XCircle, color: 'red' as const },
  { title: 'Jurídico', value: '7', change: '+2', icon: Scale, color: 'purple' as const },
  { title: 'Total de Títulos Pagos', value: '206', change: '+22', icon: CheckCheck, color: 'green' as const },
];

const recentActivities = [
  { user: 'João Silva', action: 'Concluiu cobrança', target: '#1234', time: '5 min atrás' },
  { user: 'Maria Santos', action: 'Atualizou status', target: '#1235', time: '12 min atrás' },
  { user: 'Pedro Costa', action: 'Adicionou nota', target: '#1236', time: '25 min atrás' },
  { user: 'Ana Oliveira', action: 'Iniciou cobrança', target: '#1237', time: '1 hora atrás' },
];

export function AdminDashboard() {
  // Config do backend (features, integrações); usar config.features.* para exibir/ocultar seções no futuro
  const { config, loading: configLoading } = useJapReceiveConfig();

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Dashboard</h2>
        <p className="text-gray-600 mt-2">Visão geral do sistema de cobrança - Painel Administrativo</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {mockStats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {secondRowStats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <h3 className="font-semibold text-lg text-gray-900 mb-4">Atividades Recentes</h3>
          <div className="space-y-4">
            {recentActivities.map((activity, index) => (
              <div key={index} className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-semibold text-sm">{activity.user.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">
                    <span className="font-medium">{activity.user}</span> {activity.action}
                  </p>
                  <p className="text-sm text-gray-500">{activity.target} • {activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <PerformanceChart />
      </div>
    </div>
  );
}
