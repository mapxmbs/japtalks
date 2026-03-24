import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Target, DollarSign, Award } from 'lucide-react';

const defaultMonthlyData = [
  { month: 'Jan', cobrado: 0, meta: 0 },
  { month: 'Fev', cobrado: 0, meta: 0 },
  { month: 'Mar', cobrado: 0, meta: 0 },
  { month: 'Abr', cobrado: 0, meta: 0 },
];

const weeklyData = [
  { week: 'Sem 1', cobrado: 0 },
  { week: 'Sem 2', cobrado: 0 },
  { week: 'Sem 3', cobrado: 0 },
  { week: 'Sem 4', cobrado: 0 },
];

const categoryData = [
  { name: 'Cobranças Realizadas', value: 0, color: '#10b981' },
  { name: 'Negociações', value: 0, color: '#f59e0b' },
  { name: 'Sem Retorno', value: 0, color: '#ef4444' },
];

export interface UserPerformanceChartProps {
  monthlyData?: { month: string; cobrado: number; meta: number }[];
  metaAtual?: number;
  alcancado?: number;
  percentual?: number;
}

export function UserPerformanceChart({ monthlyData: propMonthlyData, metaAtual = 0, alcancado = 0, percentual = 0 }: UserPerformanceChartProps = {}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const monthlyData = (propMonthlyData && propMonthlyData.length > 0) ? propMonthlyData : defaultMonthlyData;

  const detailedStats = [
    { label: 'Taxa de Conversão', value: `${percentual}%`, icon: Target, color: 'green' as const },
    { label: 'Meta do mês', value: `R$ ${metaAtual.toLocaleString('pt-BR')}`, icon: DollarSign, color: 'blue' as const },
    { label: 'Alcançado', value: `R$ ${alcancado.toLocaleString('pt-BR')}`, icon: Award, color: 'purple' as const },
    { label: 'Desempenho', value: `${percentual}%`, icon: TrendingUp, color: 'green' as const },
  ];

  return (
    <>
      <div
        className="bg-white rounded-xl border border-japhub-gray-light p-6 cursor-pointer shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200"
        onClick={() => setIsModalOpen(true)}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg text-japhub-black">Desempenho Individual</h3>
          <span className="text-xs text-japhub-gray-medium bg-japhub-gray-light px-3 py-1 rounded-full">Clique para detalhes</span>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(value: number) => `R$ ${Number(value).toLocaleString('pt-BR')}`} contentStyle={{ borderRadius: '12px', border: '1px solid #F0EFEE' }} />
            <Legend />
            <Bar dataKey="cobrado" fill="#3b82f6" name="Cobrado" radius={[8, 8, 0, 0]} />
            <Bar dataKey="meta" fill="#e5e7eb" name="Meta" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 pt-4 border-t border-japhub-gray-light">
          <div className="flex items-center justify-between text-sm">
            <span className="text-japhub-gray-medium">Meta do Mês</span>
            <span className="font-semibold text-japhub-black">R$ {metaAtual.toLocaleString('pt-BR')}</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-2">
            <span className="text-japhub-gray-medium">Alcançado</span>
            <span className="font-semibold text-green-600">R$ {alcancado.toLocaleString('pt-BR')} ({percentual}%)</span>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-[24px] shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-t-[24px]">
              <h2 className="text-3xl font-semibold">Desempenho Detalhado</h2>
              <p className="text-blue-100 mt-2">Análise completa do seu desempenho individual</p>
            </div>
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                {detailedStats.map((stat, index) => {
                  const Icon = stat.icon;
                  const bg = stat.color === 'green' ? 'bg-green-100' : stat.color === 'blue' ? 'bg-blue-100' : 'bg-purple-100';
                  const text = stat.color === 'green' ? 'text-green-600' : stat.color === 'blue' ? 'text-blue-600' : 'text-purple-600';
                  return (
                    <div key={index} className="bg-gradient-to-br from-[#F0EFEE] to-white border border-japhub-gray-light rounded-xl p-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${bg}`}>
                        <Icon className={`w-5 h-5 ${text}`} />
                      </div>
                      <p className="text-sm text-japhub-gray-medium">{stat.label}</p>
                      <p className="text-2xl font-semibold text-japhub-black mt-1">{stat.value}</p>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <div className="bg-japhub-gray-light rounded-xl p-6">
                  <h3 className="font-semibold text-lg text-japhub-black mb-4">Desempenho Mensal</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`} contentStyle={{ borderRadius: '12px', border: '1px solid #F0EFEE' }} />
                      <Legend />
                      <Line type="monotone" dataKey="cobrado" stroke="#3b82f6" strokeWidth={3} name="Cobrado" />
                      <Line type="monotone" dataKey="meta" stroke="#9ca3af" strokeWidth={2} strokeDasharray="5 5" name="Meta" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-japhub-gray-light rounded-xl p-6">
                  <h3 className="font-semibold text-lg text-japhub-black mb-4">Desempenho Semanal (Junho)</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={weeklyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`} contentStyle={{ borderRadius: '12px', border: '1px solid #F0EFEE' }} />
                      <Bar dataKey="cobrado" fill="#8b5cf6" name="Cobrado" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-japhub-gray-light rounded-xl p-6">
                <h3 className="font-semibold text-lg text-japhub-black mb-4">Distribuição por Categoria</h3>
                <div className="flex items-center justify-center gap-12">
                  <ResponsiveContainer width="50%" height={300}>
                    <PieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`} outerRadius={100} fill="#8884d8" dataKey="value">
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-4">
                    {categoryData.map((category, index) => (
                      <div key={index} className="flex items-center gap-4">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                        <div>
                          <p className="font-medium text-japhub-black">{category.name}</p>
                          <p className="text-sm text-japhub-gray-medium">{category.value} cobranças</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <button onClick={() => setIsModalOpen(false)} className="px-6 py-3 h-11 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
