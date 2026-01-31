import { useState } from 'react';
import { Activity, Filter } from 'lucide-react';

interface LogEntry {
  id: number;
  timestamp: string;
  user: string;
  action: string;
  target: string;
  type: 'create' | 'update' | 'delete' | 'view';
}

const mockLogs: LogEntry[] = [
  { id: 1, timestamp: '2026-01-27 14:35:22', user: 'Admin', action: 'Atualizou regra', target: 'Meta de Cobranças', type: 'update' },
  { id: 2, timestamp: '2026-01-27 14:20:15', user: 'Jame', action: 'Criou aviso', target: 'Meta Mensal', type: 'create' },
  { id: 3, timestamp: '2026-01-27 13:45:08', user: 'João Silva', action: 'Concluiu cobrança', target: '#1234', type: 'update' },
  { id: 4, timestamp: '2026-01-27 13:30:42', user: 'Maria Santos', action: 'Visualizou relatório', target: 'Relatório Semanal', type: 'view' },
  { id: 5, timestamp: '2026-01-27 12:15:33', user: 'Admin', action: 'Criou usuário', target: 'Ana Oliveira', type: 'create' },
  { id: 6, timestamp: '2026-01-27 11:50:19', user: 'Pedro Costa', action: 'Atualizou nota', target: '#1236', type: 'update' },
  { id: 7, timestamp: '2026-01-27 11:20:05', user: 'Jame', action: 'Deletou aviso', target: 'Antigo comunicado', type: 'delete' },
  { id: 8, timestamp: '2026-01-27 10:45:51', user: 'João Silva', action: 'Iniciou cobrança', target: '#1238', type: 'create' },
];

const typeConfig = {
  create: { label: 'Criação', color: 'bg-green-100 text-green-700' },
  update: { label: 'Atualização', color: 'bg-blue-100 text-blue-700' },
  delete: { label: 'Exclusão', color: 'bg-red-100 text-red-700' },
  view: { label: 'Visualização', color: 'bg-gray-100 text-gray-700' },
};

export function LogsPanel() {
  const [filterType, setFilterType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = mockLogs.filter(log => {
    const matchesType = filterType === 'all' || log.type === filterType;
    const matchesSearch = log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.target.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Logs de Atualização</h2>
        <p className="text-gray-600 mt-2">Histórico de atividades do sistema</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            placeholder="Buscar nos logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Todos os Tipos</option>
            <option value="create">Criação</option>
            <option value="update">Atualização</option>
            <option value="delete">Exclusão</option>
            <option value="view">Visualização</option>
          </select>
          <button type="button" className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="divide-y divide-gray-200">
          {filteredLogs.map((log) => (
            <div key={log.id} className="p-6 hover:bg-gray-50">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center flex-shrink-0">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-medium text-gray-900">{log.user}</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${typeConfig[log.type].color}`}>
                      {typeConfig[log.type].label}
                    </span>
                  </div>
                  <p className="text-gray-700 mb-1">
                    {log.action}: <span className="font-medium">{log.target}</span>
                  </p>
                  <p className="text-sm text-gray-500">{log.timestamp}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
