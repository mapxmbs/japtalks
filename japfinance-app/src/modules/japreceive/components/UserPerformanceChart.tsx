import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Target, DollarSign, Award } from 'lucide-react';

const monthlyData = [
  { month: 'Jan', cobrado: 28000, meta: 35000 },
  { month: 'Fev', cobrado: 32000, meta: 35000 },
  { month: 'Mar', cobrado: 29500, meta: 35000 },
  { month: 'Abr', cobrado: 35000, meta: 35000 },
  { month: 'Mai', cobrado: 38000, meta: 35000 },
  { month: 'Jun', cobrado: 28500, meta: 35000 },
];

const weeklyData = [
  { week: 'Sem 1', cobrado: 7200 },
  { week: 'Sem 2', cobrado: 6800 },
  { week: 'Sem 3', cobrado: 8100 },
  { week: 'Sem 4', cobrado: 6400 },
];

const categoryData = [
  { name: 'Cobranças Realizadas', value: 55, color: '#10b981' },
  { name: 'Negociações', value: 12, color: '#f59e0b' },
  { name: 'Sem Retorno', value: 8, color: '#ef4444' },
];

const detailedStats = [
  { label: 'Taxa de Conversão', value: '82%', icon: Target, color: 'green' },
  { label: 'Ticket Médio', value: 'R$ 4.250', icon: DollarSign, color: 'blue' },
  { label: 'Melhor Semana', value: 'Semana 3', icon: Award, color: 'purple' },
  { label: 'Crescimento', value: '+15%', icon: TrendingUp, color: 'green' },
];

export function UserPerformanceChart() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div
        className="bg-white rounded-lg border border-gray-200 p-6 cursor-pointer shadow-sm hover:shadow-md transition-shadow"
        onClick={() => setIsModalOpen(true)}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg text-gray-900">Desempenho Individual</h3>
          <span className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full">Clique para detalhes</span>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
            <Legend />
            <Bar dataKey="cobrado" fill="#3b82f6" name="Cobrado" radius={[8, 8, 0, 0]} />
            <Bar dataKey="meta" fill="#e5e7eb" name="Meta" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Meta do Mês</span>
            <span className="font-semibold text-gray-900">R$ 35.000</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-2">
            <span className="text-gray-600">Alcançado</span>
            <span className="font-semibold text-green-600">R$ 28.500 (81%)</span>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-t-xl">
              <h2 className="text-3xl font-semibold">Desempenho Detalhado</h2>
              <p className="text-blue-100 mt-2">Análise completa do seu desempenho individual</p>
            </div>
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                {detailedStats.map((stat, index) => {
                  const Icon = stat.icon;
                  return (
                    <div key={index} className="bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-lg p-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${stat.color === 'green' ? 'bg-green-100' : stat.color === 'blue' ? 'bg-blue-100' : 'bg-purple-100'}`}>
                        <Icon className={`w-5 h-5 ${stat.color === 'green' ? 'text-green-600' : stat.color === 'blue' ? 'text-blue-600' : 'text-purple-600'}`} />
                      </div>
                      <p className="text-sm text-gray-600">{stat.label}</p>
                      <p className="text-2xl font-semibold text-gray-900 mt-1">{stat.value}</p>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="font-semibold text-lg text-gray-900 mb-4">Desempenho Mensal</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                      <Legend />
                      <Line type="monotone" dataKey="cobrado" stroke="#3b82f6" strokeWidth={3} name="Cobrado" />
                      <Line type="monotone" dataKey="meta" stroke="#9ca3af" strokeWidth={2} strokeDasharray="5 5" name="Meta" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="font-semibold text-lg text-gray-900 mb-4">Desempenho Semanal (Junho)</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={weeklyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                      <Bar dataKey="cobrado" fill="#8b5cf6" name="Cobrado" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="font-semibold text-lg text-gray-900 mb-4">Distribuição por Categoria</h3>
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
                          <p className="font-medium text-gray-900">{category.name}</p>
                          <p className="text-sm text-gray-600">{category.value} cobranças</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <button onClick={() => setIsModalOpen(false)} className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold">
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
