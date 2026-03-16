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

/** Dados vindos da API; inicial vazio até integração. */
const EMPTY_LOGS: LogEntry[] = [];

const typeConfig = {
  create: { label: 'Criação', color: 'bg-green-100 text-green-700' },
  update: { label: 'Atualização', color: 'bg-blue-100 text-blue-700' },
  delete: { label: 'Exclusão', color: 'bg-red-100 text-red-700' },
  view: { label: 'Visualização', color: 'bg-[#F0EFEE] text-[#827F7F]' },
};

export function LogsPanel() {
  const [filterType, setFilterType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = EMPTY_LOGS.filter(log => {
    const matchesType = filterType === 'all' || log.type === filterType;
    const matchesSearch = log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.target.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-[30px] font-semibold text-black">Logs de Atualização</h2>
        <p className="text-[#827F7F] mt-2">Histórico de atividades do sistema</p>
      </div>

      <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-4 mb-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            placeholder="Buscar nos logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 h-11 border border-[#F0EFEE] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2 h-11 border border-[#F0EFEE] rounded-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Todos os Tipos</option>
            <option value="create">Criação</option>
            <option value="update">Atualização</option>
            <option value="delete">Exclusão</option>
            <option value="view">Visualização</option>
          </select>
          <button type="button" className="px-4 py-2 h-11 bg-[#F0EFEE] text-[#827F7F] rounded-[12px] hover:bg-[#F0EFEE] flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[20px] border border-[#F0EFEE] overflow-hidden shadow-sm">
        <div className="divide-y divide-[#F0EFEE]">
          {filteredLogs.map((log) => (
            <div key={log.id} className="p-6 hover:bg-[#F0EFEE]">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-black rounded-[12px] flex items-center justify-center flex-shrink-0">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-medium text-black">{log.user}</span>
                    <span className={`px-2 py-1 rounded text-[12px] font-medium ${typeConfig[log.type].color}`}>
                      {typeConfig[log.type].label}
                    </span>
                  </div>
                  <p className="text-[#827F7F] mb-1">
                    {log.action}: <span className="font-medium">{log.target}</span>
                  </p>
                  <p className="text-[14px] text-[#827F7F]">{log.timestamp}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
