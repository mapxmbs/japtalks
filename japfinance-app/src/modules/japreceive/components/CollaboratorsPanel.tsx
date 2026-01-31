import { useState } from 'react';
import { Search, Filter, TrendingUp, TrendingDown } from 'lucide-react';

interface Collaborator {
  id: number;
  name: string;
  score: number;
  collections: number;
  successRate: number;
  trend: 'up' | 'down';
  status: 'excellent' | 'great' | 'good' | 'poor';
}

const mockCollaborators: Collaborator[] = [
  { id: 1, name: 'João Silva', score: 105, collections: 45, successRate: 82, trend: 'up', status: 'excellent' },
  { id: 2, name: 'Maria Santos', score: 92, collections: 38, successRate: 78, trend: 'up', status: 'great' },
  { id: 3, name: 'Pedro Costa', score: 88, collections: 35, successRate: 75, trend: 'down', status: 'great' },
  { id: 4, name: 'Ana Oliveira', score: 75, collections: 30, successRate: 70, trend: 'up', status: 'good' },
  { id: 5, name: 'Carlos Ferreira', score: 68, collections: 28, successRate: 65, trend: 'down', status: 'good' },
  { id: 6, name: 'Juliana Alves', score: 45, collections: 20, successRate: 50, trend: 'down', status: 'poor' },
];

const statusConfig = {
  excellent: { label: 'Excelente', color: 'bg-green-100 text-green-700 border-green-200' },
  great: { label: 'Ótimo', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  good: { label: 'Bom', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  poor: { label: 'Ruim', color: 'bg-red-100 text-red-700 border-red-200' },
};

export function CollaboratorsPanel() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filteredCollaborators = mockCollaborators.filter(collab => {
    const matchesSearch = collab.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || collab.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Painel de Colaboradores</h2>
        <p className="text-gray-600 mt-2">Acompanhamento e desempenho em tempo real</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Buscar colaborador..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Todos os Status</option>
              <option value="excellent">Excelente</option>
              <option value="great">Ótimo</option>
              <option value="good">Bom</option>
              <option value="poor">Ruim</option>
            </select>
            <button type="button" className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filtros
            </button>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="font-semibold text-blue-900 mb-3">Escala de Desempenho</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full" />
            <span className="text-sm text-gray-700">Ruim: 0-60</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full" />
            <span className="text-sm text-gray-700">Bom: 60-80</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full" />
            <span className="text-sm text-gray-700">Ótimo: 80-100</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full" />
            <span className="text-sm text-gray-700">Excelente: &gt;100</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Colaborador</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Pontuação</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Cobranças</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Taxa de Sucesso</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Tendência</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredCollaborators.map((collab) => (
                <tr key={collab.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white font-semibold">
                        {collab.name.charAt(0)}
                      </div>
                      <span className="font-medium text-gray-900">{collab.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-2xl font-semibold text-gray-900">{collab.score}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-gray-700">{collab.collections}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-gray-700">{collab.successRate}%</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium border ${statusConfig[collab.status].color}`}>
                      {statusConfig[collab.status].label}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {collab.trend === 'up' ? (
                      <TrendingUp className="w-5 h-5 text-green-500" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-red-500" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
