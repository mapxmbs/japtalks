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
        className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 cursor-pointer shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200 transition-all"
        onClick={() => setIsModalOpen(true)}
      >
        <h3 className="font-semibold text-[18px] text-black mb-4">Desempenho por Categoria</h3>
        <p className="text-[14px] text-[#827F7F] mb-4">Clique para ver detalhes</p>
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
          <div className="bg-white rounded-[24px] shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-[#F0EFEE] p-6 flex items-center justify-between rounded-t-[24px]">
              <div>
                <h2 className="text-[24px] font-semibold text-black">Desempenho Detalhado por Categoria</h2>
                <p className="text-[#827F7F] mt-1">Análise completa dos colaboradores</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-[#F0EFEE] rounded-[12px] transition-colors">
                <X className="w-6 h-6 text-[#827F7F]" />
              </button>
            </div>
            <div className="p-6">
              <div className="bg-[#F0EFEE] rounded-[20px] p-6 mb-6">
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
                <h3 className="font-semibold text-[18px] text-black">Colaboradores por Categoria</h3>
                {performanceData.map((category, index) => (
                  <div key={index} className="border border-[#F0EFEE] rounded-[20px] p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                      <h4 className="font-semibold text-black">{category.name}</h4>
                      <span className="text-[14px] text-[#827F7F]">({category.value} colaboradores)</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {category.users.map((user, userIndex) => (
                        <div key={userIndex} className="bg-[#F0EFEE] px-3 py-2 rounded-[12px] text-[14px] text-[#827F7F]">
                          {user}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-[20px] p-4">
                <h3 className="font-semibold text-blue-900 mb-3">Resumo</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-[14px] text-[#827F7F]">Total de Colaboradores</p>
                    <p className="text-[24px] font-semibold text-black">32</p>
                  </div>
                  <div>
                    <p className="text-[14px] text-[#827F7F]">Média de Desempenho</p>
                    <p className="text-[24px] font-semibold text-black">82%</p>
                  </div>
                  <div>
                    <p className="text-[14px] text-[#827F7F]">Acima da Meta</p>
                    <p className="text-[24px] font-semibold text-green-600">20</p>
                  </div>
                  <div>
                    <p className="text-[14px] text-[#827F7F]">Abaixo da Meta</p>
                    <p className="text-[24px] font-semibold text-red-600">3</p>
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
