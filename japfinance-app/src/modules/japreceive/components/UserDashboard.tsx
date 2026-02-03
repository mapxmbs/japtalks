import { DollarSign, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { StatCard } from './StatCard';
import { UserPerformanceChart } from './UserPerformanceChart';

const userStats = [
  { title: 'Previsão de Entrada', value: 'R$ 35.000', change: 'Meta do mês', icon: DollarSign, color: 'blue' as const },
  { title: 'Saldo Arrecadado', value: 'R$ 28.500', change: '+12% vs mês anterior', icon: CheckCircle, color: 'green' as const },
  { title: 'Total de Cobranças', value: '67', change: '+8 este mês', icon: FileText, color: 'purple' as const },
  { title: 'Cobranças Pendentes', value: '12', change: 'Dias passados', icon: AlertCircle, color: 'orange' as const },
];

const recentUserActivities = [
  { action: 'Cobrança realizada', target: 'Cliente: TechCorp LTDA', value: 'R$ 5.200', time: '10 min atrás', status: 'success' as const },
  { action: 'Negociação em andamento', target: 'Cliente: Martins & Cia', value: 'R$ 3.800', time: '35 min atrás', status: 'pending' as const },
  { action: 'Cobrança realizada', target: 'Cliente: Silva Comércio', value: 'R$ 2.100', time: '1 hora atrás', status: 'success' as const },
  { action: 'Cliente não atendeu', target: 'Cliente: Oliveira SA', value: 'R$ 4.500', time: '2 horas atrás', status: 'failed' as const },
  { action: 'Acordo fechado', target: 'Cliente: Santos Indústria', value: 'R$ 8.900', time: '3 horas atrás', status: 'success' as const },
];

export function UserDashboard() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Dashboard</h2>
        <p className="text-base text-gray-600 mt-2">Visão geral do seu desempenho de cobranças</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {userStats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <h3 className="font-semibold text-lg text-gray-900 mb-4">Atividades Recentes</h3>
          <div className="space-y-4">
            {recentUserActivities.map((activity, index) => (
              <div key={index} className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    activity.status === 'success' ? 'bg-green-100' : activity.status === 'pending' ? 'bg-yellow-100' : 'bg-red-100'
                  }`}
                >
                  {activity.status === 'success' && <CheckCircle className="w-5 h-5 text-green-600" />}
                  {activity.status === 'pending' && <AlertCircle className="w-5 h-5 text-yellow-600" />}
                  {activity.status === 'failed' && <AlertCircle className="w-5 h-5 text-red-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                  <p className="text-sm text-gray-600">{activity.target}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-sm font-semibold text-gray-900">{activity.value}</span>
                    <span className="text-xs text-gray-500">{activity.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <UserPerformanceChart />
      </div>
    </div>
  );
}
