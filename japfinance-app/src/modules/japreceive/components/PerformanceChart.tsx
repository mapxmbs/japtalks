import { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { X } from 'lucide-react';

interface PerformanceData {
  name: string;
  value: number;
  color: string;
  users: string[];
}

const performanceData: PerformanceData[] = [
  { name: 'Excelente (>100)', value: 8, color: '#22c55e', users: ['João Silva', 'Maria Santos', 'Carlos Rocha', 'Fernanda Lima', 'Roberto Alves', 'Patricia Costa', 'Lucas Mendes', 'Julia Ferreira'] },
  { name: 'Ótimo (80-100)', value: 12, color: '#3b82f6', users: ['Pedro Costa', 'Ana Oliveira', 'Ricardo Santos', 'Camila Souza', 'Marcos Pereira', 'Beatriz Silva', 'Diego Martins', 'Aline Rodrigues', 'Felipe Gomes', 'Larissa Dias', 'Bruno Cardoso', 'Renata Almeida'] },
  { name: 'Bom (60-80)', value: 9, color: '#eab308', users: ['Gabriel Lima', 'Mariana Borges', 'Thiago Oliveira', 'Isabela Santos', 'Rafael Costa', 'Carolina Ribeiro', 'Leonardo Silva', 'Amanda Sousa', 'Rodrigo Nunes'] },
  { name: 'Ruim (0-60)', value: 3, color: '#ef4444', users: ['Juliana Alves', 'Paulo Fernandes', 'Vanessa Moreira'] },
];

export function PerformanceChart() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div
        className="bg-white rounded-lg border border-gray-200 p-6 cursor-pointer shadow-sm hover:shadow-md transition-shadow"
        onClick={() => setIsModalOpen(true)}
      >
        <h3 className="font-semibold text-lg text-gray-900 mb-4">Desempenho por Categoria</h3>
        <p className="text-sm text-gray-500 mb-4">Clique para ver detalhes</p>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={performanceData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, value }) => `${value}`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {performanceData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">Desempenho Detalhado por Categoria</h2>
                <p className="text-gray-600 mt-1">Análise completa dos colaboradores</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-6 h-6 text-gray-600" />
              </button>
            </div>
            <div className="p-6">
              <div className="bg-gray-50 rounded-lg p-6 mb-6">
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={performanceData}
                      cx="50%"
                      cy="50%"
                      labelLine
                      label={({ name, value, percent }) => `${name}: ${value} (${(percent! * 100).toFixed(0)}%)`}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {performanceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-6">
                <h3 className="font-semibold text-lg text-gray-900">Colaboradores por Categoria</h3>
                {performanceData.map((category, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                      <h4 className="font-semibold text-gray-900">{category.name}</h4>
                      <span className="text-sm text-gray-500">({category.value} colaboradores)</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {category.users.map((user, userIndex) => (
                        <div key={userIndex} className="bg-gray-50 px-3 py-2 rounded text-sm text-gray-700">
                          {user}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-3">Resumo</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Total de Colaboradores</p>
                    <p className="text-2xl font-semibold text-gray-900">32</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Média de Desempenho</p>
                    <p className="text-2xl font-semibold text-gray-900">82%</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Acima da Meta</p>
                    <p className="text-2xl font-semibold text-green-600">20</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Abaixo da Meta</p>
                    <p className="text-2xl font-semibold text-red-600">3</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
