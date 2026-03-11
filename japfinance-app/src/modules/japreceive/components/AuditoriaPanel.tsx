import { useState } from 'react';
import { ArrowLeft, FileText, TrendingUp, UserCheck, Scale, TrendingDown, Handshake, Clock, Briefcase, User, Shield, DollarSign, X, MessageSquare, Download, Search, Filter, ChevronRight } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export interface AuditoriaPanelProps {
  /** Opcional: navegar para outra seção (ex.: 'dashboard') */
  onNavigate?: (section: string) => void;
}

interface AuditLog {
  id: number;
  usuario: string;
  acao: string;
  titulo: string;
  cliente: string;
  dataHora: string;
  detalhes: string;
}

const mockAuditLogs: AuditLog[] = [
  { id: 1, usuario: 'João Silva', acao: 'Deu baixa manual', titulo: '#1234', cliente: 'Bemol', dataHora: '03/03/2026 14:35', detalhes: 'Baixa parcial - R$ 15.000,00' },
  { id: 2, usuario: 'Maria Santos', acao: 'Editou título', titulo: '#5678', cliente: 'Magazine Luiza', dataHora: '03/03/2026 13:22', detalhes: 'Alterou vencimento de 10/02 para 15/02' },
  { id: 3, usuario: 'Carlos Mendes', acao: 'Enviou para Serasa', titulo: '#9012', cliente: 'Carrefour', dataHora: '03/03/2026 11:15', detalhes: 'Título enviado para negativação' },
  { id: 4, usuario: 'Ana Silva', acao: 'Criou acordo', titulo: '#3456', cliente: 'Ambev', dataHora: '03/03/2026 10:05', detalhes: 'Acordo em 12x de R$ 5.000,00' },
  { id: 5, usuario: 'Paulo Santos', acao: 'Marcou como incobrável', titulo: '#7890', cliente: 'Empresa XYZ', dataHora: '03/03/2026 09:30', detalhes: 'Título marcado como incobrável - sem bens penhoráveis' },
  { id: 6, usuario: 'João Silva', acao: 'Cadastrou título', titulo: '#2468', cliente: 'Riachuelo', dataHora: '03/03/2026 08:45', detalhes: 'Novo título cadastrado - R$ 32.500,00' },
];

const auditChartData = [
  { name: 'Quem fez', value: 25, color: '#3B82F6' },
  { name: 'O que fez', value: 25, color: '#10B981' },
  { name: 'Em qual título', value: 25, color: '#F59E0B' },
  { name: 'Quando', value: 25, color: '#8B5CF6' },
];

export function AuditoriaPanel({ onNavigate }: AuditoriaPanelProps) {
  const [activeSection, setActiveSection] = useState<'relatorios' | 'cadastros' | 'auditoria'>('relatorios');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          {onNavigate && (
            <button
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2 text-gray-500 hover:text-black mb-4 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm font-medium">Voltar ao Dashboard</span>
            </button>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-black tracking-tight">Auditoria, Relatórios e Cadastros</h1>
            <p className="text-sm sm:text-base text-gray-500 mt-1">Central de controle, relatórios e configurações do sistema</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-6">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveSection('relatorios')}
              className={`flex-1 px-6 py-4 text-sm font-semibold transition-all ${
                activeSection === 'relatorios'
                  ? 'border-b-2 border-black text-black bg-gray-50'
                  : 'text-gray-500 hover:text-black hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <FileText className="w-5 h-5" />
                <span>RELATÓRIOS</span>
              </div>
            </button>
            <button
              onClick={() => setActiveSection('cadastros')}
              className={`flex-1 px-6 py-4 text-sm font-semibold transition-all ${
                activeSection === 'cadastros'
                  ? 'border-b-2 border-black text-black bg-gray-50'
                  : 'text-gray-500 hover:text-black hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <Briefcase className="w-5 h-5" />
                <span>CADASTROS</span>
              </div>
            </button>
            <button
              onClick={() => setActiveSection('auditoria')}
              className={`flex-1 px-6 py-4 text-sm font-semibold transition-all ${
                activeSection === 'auditoria'
                  ? 'border-b-2 border-black text-black bg-gray-50'
                  : 'text-gray-500 hover:text-black hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <Search className="w-5 h-5" />
                <span>AUDITORIA</span>
              </div>
            </button>
          </div>
        </div>

        {/* RELATÓRIOS SECTION */}
        {activeSection === 'relatorios' && (
          <div className="space-y-6">
            {/* Tipos de Relatórios */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-black mb-6">RELATÓRIOS</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <button
                  onClick={() => setSelectedReport('aging')}
                  className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left"
                >
                  <Clock className="w-8 h-8 mb-3" />
                  <h3 className="text-base font-bold mb-1">Aging</h3>
                  <p className="text-xs text-gray-300">Análise de vencimentos por período</p>
                </button>

                <button
                  onClick={() => setSelectedReport('performance')}
                  className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left"
                >
                  <UserCheck className="w-8 h-8 mb-3" />
                  <h3 className="text-base font-bold mb-1">Performance por cobrador</h3>
                  <p className="text-xs text-gray-300">Indicadores de cada cobrador</p>
                </button>

                <button
                  onClick={() => setSelectedReport('serasa')}
                  className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left"
                >
                  <TrendingDown className="w-8 h-8 mb-3" />
                  <h3 className="text-base font-bold mb-1">Serasa</h3>
                  <p className="text-xs text-gray-300">Títulos negativados e em hibernação</p>
                </button>

                <button
                  onClick={() => setSelectedReport('recuperacao')}
                  className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left"
                >
                  <TrendingUp className="w-8 h-8 mb-3" />
                  <h3 className="text-base font-bold mb-1">Recuperação</h3>
                  <p className="text-xs text-gray-300">Taxa de recuperação de crédito</p>
                </button>

                <button
                  onClick={() => setSelectedReport('promessas')}
                  className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left"
                >
                  <Handshake className="w-8 h-8 mb-3" />
                  <h3 className="text-base font-bold mb-1">Promessas</h3>
                  <p className="text-xs text-gray-300">Acompanhamento de promessas de pagamento</p>
                </button>

                <button
                  onClick={() => setSelectedReport('juridico')}
                  className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left"
                >
                  <Scale className="w-8 h-8 mb-3" />
                  <h3 className="text-base font-bold mb-1">Jurídico</h3>
                  <p className="text-xs text-gray-300">Processos e ações judiciais</p>
                </button>
              </div>
            </div>

            {/* Filtros de Relatórios */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h3 className="text-base font-bold text-black mb-4">FILTROS — RELATÓRIOS</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nome do cliente</label>
                  <input
                    type="text"
                    placeholder="Buscar cliente..."
                    className="w-full h-11 px-4 bg-white border border-gray-300 rounded-lg text-sm focus:border-gray-500 focus:ring-2 focus:ring-gray-200 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">CPF/CNPJ</label>
                  <input
                    type="text"
                    placeholder="00.000.000/0000-00"
                    className="w-full h-11 px-4 bg-white border border-gray-300 rounded-lg text-sm focus:border-gray-500 focus:ring-2 focus:ring-gray-200 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Período</label>
                  <select className="w-full h-11 px-4 bg-white border border-gray-300 rounded-lg text-sm focus:border-gray-500 focus:ring-2 focus:ring-gray-200 transition-colors">
                    <option>Últimos 7 dias</option>
                    <option>Últimos 30 dias</option>
                    <option>Últimos 90 dias</option>
                    <option>Este mês</option>
                    <option>Mês anterior</option>
                    <option>Personalizado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Unidade</label>
                  <select className="w-full h-11 px-4 bg-white border border-gray-300 rounded-lg text-sm focus:border-gray-500 focus:ring-2 focus:ring-gray-200 transition-colors">
                    <option>Todas as unidades</option>
                    <option>Manaus - AM</option>
                    <option>São Paulo - SP</option>
                    <option>Rio de Janeiro - RJ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Carteira</label>
                  <select className="w-full h-11 px-4 bg-white border border-gray-300 rounded-lg text-sm focus:border-gray-500 focus:ring-2 focus:ring-gray-200 transition-colors">
                    <option>Todas as carteiras</option>
                    <option>Varejo</option>
                    <option>Atacado</option>
                    <option>Moda</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select className="w-full h-11 px-4 bg-white border border-gray-300 rounded-lg text-sm focus:border-gray-500 focus:ring-2 focus:ring-gray-200 transition-colors">
                    <option>Todos os status</option>
                    <option>A vencer</option>
                    <option>Vencido</option>
                    <option>Em cobrança</option>
                    <option>Pago</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <button className="flex-1 px-6 py-3 bg-gradient-to-r from-black to-gray-800 hover:from-gray-800 hover:to-gray-600 text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2">
                  <Filter className="w-4 h-4" />
                  Aplicar Filtros
                </button>
                <button className="px-6 py-3 bg-transparent border border-gray-300 hover:bg-gray-50 hover:border-gray-500 text-black text-sm font-medium rounded-lg transition-all duration-200">
                  Limpar
                </button>
              </div>
            </div>

            {/* Preview de Relatório */}
            {selectedReport && (
              <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base font-bold text-black">Financial Overview</h3>
                  <button className="px-4 py-2 bg-black text-white rounded-lg text-sm font-semibold hover:bg-gray-800 transition-colors flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Exportar PDF
                  </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                  {/* Gráfico de Linha */}
                  <div>
                    <p className="text-xs text-gray-600 mb-3">Quarterly Revenue</p>
                    <ResponsiveContainer width="100%" height={200}>
                      <LineChart data={[
                        { name: 'Jan', value: 400 },
                        { name: 'Feb', value: 300 },
                        { name: 'Mar', value: 500 },
                        { name: 'Apr', value: 450 },
                        { name: 'May', value: 600 },
                        { name: 'Jun', value: 550 }
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                        <XAxis dataKey="name" stroke="#6B7280" style={{ fontSize: '11px' }} />
                        <YAxis stroke="#6B7280" style={{ fontSize: '11px' }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="value" stroke="#000000" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Gráfico de Pizza */}
                  <div>
                    <p className="text-xs text-gray-600 mb-3">Expense Breakdown</p>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Rent', value: 35, color: '#3B82F6' },
                            { name: 'Payroll', value: 30, color: '#10B981' },
                            { name: 'Marketing', value: 20, color: '#F59E0B' },
                            { name: 'Other', value: 15, color: '#8B5CF6' }
                          ]}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          dataKey="value"
                        >
                          {[
                            { name: 'Rent', value: 35, color: '#3B82F6' },
                            { name: 'Payroll', value: 30, color: '#10B981' },
                            { name: 'Marketing', value: 20, color: '#F59E0B' },
                            { name: 'Other', value: 15, color: '#8B5CF6' }
                          ].map((entry, index) => (
                            <Cell key={`audit-expenses-cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                {/* Métricas */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-xs text-gray-600 mb-1">Revenue</p>
                    <p className="text-2xl font-bold text-black">718</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-xs text-gray-600 mb-1">Net Profit</p>
                    <p className="text-2xl font-bold text-black">344</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-xs text-gray-600 mb-1">Operating Margin</p>
                    <p className="text-2xl font-bold text-black">328</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-xs text-gray-600 mb-1">Quarterly ROAS</p>
                    <p className="text-2xl font-bold text-black">438</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CADASTROS SECTION */}
        {activeSection === 'cadastros' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-black mb-6">CADASTROS</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Carteiras */}
                <button className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left group">
                  <div className="flex items-center justify-between mb-3">
                    <Briefcase className="w-8 h-8" />
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <h3 className="text-base font-bold">Carteiras</h3>
                </button>

                {/* Usuários */}
                <button className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left group">
                  <div className="flex items-center justify-between mb-3">
                    <User className="w-8 h-8" />
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <h3 className="text-base font-bold">Usuários</h3>
                </button>

                {/* Perfis */}
                <button className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left group">
                  <div className="flex items-center justify-between mb-3">
                    <Shield className="w-8 h-8" />
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <h3 className="text-base font-bold">Perfis</h3>
                </button>

                {/* Tipos de título */}
                <button className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left group">
                  <div className="flex items-center justify-between mb-3">
                    <FileText className="w-8 h-8" />
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <h3 className="text-base font-bold">Tipos de título</h3>
                </button>

                {/* Tipos de recebível */}
                <button className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left group">
                  <div className="flex items-center justify-between mb-3">
                    <DollarSign className="w-8 h-8" />
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <h3 className="text-base font-bold">Tipos de recebível</h3>
                </button>

                {/* Motivos de baixa */}
                <button className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left group">
                  <div className="flex items-center justify-between mb-3">
                    <X className="w-8 h-8" />
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <h3 className="text-base font-bold">Motivos de baixa</h3>
                </button>

                {/* Scripts */}
                <button className="p-6 bg-black hover:bg-gray-800 text-white rounded-xl transition-all shadow-md hover:shadow-lg text-left group col-span-1 sm:col-span-2 lg:col-span-3">
                  <div className="flex items-center justify-between mb-3">
                    <MessageSquare className="w-8 h-8" />
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <h3 className="text-base font-bold">Scripts</h3>
                  <p className="text-xs text-gray-300 mt-1">Templates de mensagens para cobrança</p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* AUDITORIA SECTION */}
        {activeSection === 'auditoria' && (
          <div className="space-y-6">
            {/* Gráfico de Auditoria */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-black mb-6">AUDITORIA</h2>
              <div className="flex flex-col lg:flex-row items-center gap-8">
                <div className="w-full lg:w-1/2">
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={auditChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={true}
                        label={({ name }) => name}
                        outerRadius={100}
                        innerRadius={60}
                        dataKey="value"
                      >
                        {auditChartData.map((entry, index) => (
                          <Cell key={`audit-chart-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full lg:w-1/2 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                    <p className="text-sm font-semibold text-black">Quem fez</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-green-500"></div>
                    <p className="text-sm font-semibold text-black">O que fez</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-orange-500"></div>
                    <p className="text-sm font-semibold text-black">Em qual título</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-purple-500"></div>
                    <p className="text-sm font-semibold text-black">Quando</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabela de Auditoria */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-lg font-bold text-black">Audit Trail</h2>
                <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Exportar
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Usuário</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Ação</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Título</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Cliente</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Data/Hora</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Detalhes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {mockAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-600">#{log.id}</td>
                        <td className="px-6 py-4 text-sm font-semibold text-black">{log.usuario}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{log.acao}</td>
                        <td className="px-6 py-4 text-sm font-mono text-gray-700">{log.titulo}</td>
                        <td className="px-6 py-4 text-sm text-gray-700">{log.cliente}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{log.dataHora}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{log.detalhes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}