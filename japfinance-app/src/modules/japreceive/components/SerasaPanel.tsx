import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, FileText, Download, Eye, CheckCircle, X, TrendingDown, UserX, RefreshCw, DollarSign, Clock, Ban, HandshakeIcon } from 'lucide-react';
import { japreceiveApi } from '@/services/japreceive/japreceiveApi';
import type { JapReceiveSerasaTituloItem } from '@/services/japreceive/types';

type TituloSerasa = JapReceiveSerasaTituloItem;

export function SerasaPanel() {
  const [activeTab, setActiveTab] = useState<'hibernacao' | 'negativados'>('hibernacao');
  const [selectedTitulo, setSelectedTitulo] = useState<TituloSerasa | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [titulos, setTitulos] = useState<TituloSerasa[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [filterCliente, setFilterCliente] = useState('');
  const [filterDoc, setFilterDoc] = useState('');
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterNegociacao, setFilterNegociacao] = useState('Todos');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setSyncError(null);
        const status = activeTab === 'hibernacao' ? 'hibernacao' : 'negativado';
        const data = await japreceiveApi.getSerasaTitulos({ status });
        if (!cancelled) setTitulos(data);
      } catch (error: any) {
        if (!cancelled) setSyncError(error?.response?.data?.message ?? error?.message ?? 'Erro ao carregar Serasa/SPC');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const emHibernacao = useMemo(() => titulos.filter((t) => t.status === 'Em Hibernação').length, [titulos]);
  const negativados = useMemo(
    () => titulos.filter((t) => t.status === 'Negativado' || t.status === 'Em Negociação' || t.status === 'Aguardando Retirada').length,
    [titulos]
  );
  const emNegociacao = useMemo(() => titulos.filter((t) => t.temNegociacao).length, [titulos]);
  const totalValor = useMemo(() => titulos.filter((t) => t.status !== 'Retirado').reduce((sum, t) => sum + t.saldoDevedor, 0), [titulos]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Em Hibernação':
        return 'bg-warning-100 text-warning-800 border-warning-300';
      case 'Negativado':
        return 'bg-error-100 text-error-800 border-error-300';
      case 'Em Negociação':
        return 'bg-info-100 text-info-800 border-info-300';
      case 'Aguardando Retirada':
        return 'bg-neutral-100 text-neutral-800 border-neutral-300';
      case 'Retirado':
        return 'bg-success-100 text-success-800 border-success-300';
      default:
        return 'bg-neutral-100 text-neutral-800 border-neutral-300';
    }
  };

  const filteredTitulos = titulos.filter(titulo => {
    const matchTab = activeTab === 'hibernacao' 
      ? titulo.status === 'Em Hibernação'
      : titulo.status !== 'Em Hibernação';
    
    const matchCliente = titulo.cliente.toLowerCase().includes(filterCliente.toLowerCase());
    const matchDoc = (titulo.doc ?? '').includes(filterDoc);
    const matchStatus = filterStatus === 'Todos' || titulo.status === filterStatus;
    const matchNegociacao = filterNegociacao === 'Todos' || 
      (filterNegociacao === 'Com Negociação' && titulo.temNegociacao) ||
      (filterNegociacao === 'Sem Negociação' && !titulo.temNegociacao);
    
    return matchTab && matchCliente && matchDoc && matchStatus && matchNegociacao;
  });

  async function handleSolicitarRetirada(): Promise<void> {
    if (!selectedTitulo) return;
    try {
      await japreceiveApi.postSerasaExcluir(selectedTitulo.id);
      const status = activeTab === 'hibernacao' ? 'hibernacao' : 'negativado';
      setTitulos(await japreceiveApi.getSerasaTitulos({ status }));
      setShowDetailModal(false);
      setSyncError(null);
    } catch (error: any) {
      setSyncError(error?.response?.data?.message ?? error?.message ?? 'Falha ao solicitar retirada no Serasa/SPC');
    }
  }

  return (
    <div className="min-h-screen bg-japhub-gray-light px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-japhub-gray-medium mb-2">Em Hibernação</p>
                <p className="text-2xl font-bold text-warning-600">{emHibernacao}</p>
                <p className="text-xs text-japhub-gray-medium mt-1">Aguardando negativação</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-warning-600 flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-japhub-gray-medium mb-2">Negativados</p>
                <p className="text-2xl font-bold text-error-600">{negativados}</p>
                <p className="text-xs text-japhub-gray-medium mt-1">No Serasa/SPC</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-error-600 flex items-center justify-center">
                <UserX className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-japhub-gray-medium mb-2">Em Negociação</p>
                <p className="text-2xl font-bold text-info-600">{emNegociacao}</p>
                <p className="text-xs text-japhub-gray-medium mt-1">Com proposta ativa</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-info-600 flex items-center justify-center">
                <HandshakeIcon className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-japhub-gray-medium mb-2">Valor Total</p>
                <p className="text-xl font-bold text-japhub-black">R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="rounded-xl border border-japhub-gray-light shadow-sm mb-6">
          <div className="border-b border-japhub-gray-light">
            <div className="flex">
              <button
                onClick={() => setActiveTab('hibernacao')}
                className={`flex-1 px-6 py-4 text-sm font-semibold transition-all ${
                  activeTab === 'hibernacao'
                    ? 'border-b-2 border-black text-japhub-black bg-japhub-gray-light'
                    : 'text-japhub-gray-medium hover:text-japhub-black hover:bg-japhub-gray-light'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Clock className="w-5 h-5" />
                  <span>Hibernação ({emHibernacao})</span>
                </div>
                <p className="text-xs text-japhub-gray-medium mt-1">Títulos fora da régua, aguardando negativação</p>
              </button>
              <button
                onClick={() => setActiveTab('negativados')}
                className={`flex-1 px-6 py-4 text-sm font-semibold transition-all ${
                  activeTab === 'negativados'
                    ? 'border-b-2 border-black text-japhub-black bg-japhub-gray-light'
                    : 'text-japhub-gray-medium hover:text-japhub-black hover:bg-japhub-gray-light'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <UserX className="w-5 h-5" />
                  <span>Negativados ({negativados})</span>
                </div>
                <p className="text-xs text-japhub-gray-medium mt-1">Títulos já incluídos no Serasa/SPC</p>
              </button>
            </div>
          </div>

          {/* Filtros */}
          <div className="p-6 bg-japhub-gray-light border-b border-japhub-gray-light">
            <h3 className="text-sm font-bold text-japhub-black mb-4">Filtros - SERASA</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <input
                type="text"
                placeholder="Nome do cliente"
                value={filterCliente}
                onChange={(e) => setFilterCliente(e.target.value)}
                className="h-11 px-4 bg-white border border-japhub-gray-light rounded-lg text-sm focus-visible:border-neutral-400 focus-visible:ring-1 focus-visible:ring-neutral-400 transition-colors"
              />
              <input
                type="text"
                placeholder="CPF/CNPJ"
                value={filterDoc}
                onChange={(e) => setFilterDoc(e.target.value)}
                className="h-11 px-4 bg-white border border-japhub-gray-light rounded-lg text-sm focus-visible:border-neutral-400 focus-visible:ring-1 focus-visible:ring-neutral-400 transition-colors"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="h-11 px-4 bg-white border border-japhub-gray-light rounded-lg text-sm focus-visible:border-neutral-400 focus-visible:ring-1 focus-visible:ring-neutral-400 transition-colors"
              >
                <option>Todos</option>
                <option>Em Hibernação</option>
                <option>Negativado</option>
                <option>Em Negociação</option>
                <option>Aguardando Retirada</option>
                <option>Retirado</option>
              </select>
              <select
                value={filterNegociacao}
                onChange={(e) => setFilterNegociacao(e.target.value)}
                className="h-11 px-4 bg-white border border-japhub-gray-light rounded-lg text-sm focus-visible:border-neutral-400 focus-visible:ring-1 focus-visible:ring-neutral-400 transition-colors"
              >
                <option>Todos</option>
                <option>Com Negociação</option>
                <option>Sem Negociação</option>
              </select>
              <input
                type="date"
                placeholder="Data de entrada"
                className="h-11 px-4 bg-white border border-japhub-gray-light rounded-lg text-sm focus-visible:border-neutral-400 focus-visible:ring-1 focus-visible:ring-neutral-400 transition-colors"
              />
            </div>
          </div>

          {/* Tabela */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-japhub-gray-light border-b border-japhub-gray-light">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Cliente</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Valor Original</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Saldo Devedor</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Vencimento</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Data Entrada</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Dias Serasa</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Protocolo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Negociação</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-japhub-gray-medium uppercase tracking-wide">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEE] bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center text-sm text-japhub-gray-medium">
                      Sincronizando dados do Serasa/SPC...
                    </td>
                  </tr>
                ) : filteredTitulos.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center">
                      <FileText className="w-12 h-12 text-japhub-gray-medium mx-auto mb-3" />
                      <p className="text-sm text-japhub-gray-medium">Nenhum título encontrado</p>
                    </td>
                  </tr>
                ) : (
                  filteredTitulos.map((titulo) => (
                    <tr key={titulo.id} className="hover:bg-japhub-gray-light transition-colors">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-semibold text-japhub-black">{titulo.cliente}</p>
                          <p className="text-xs text-japhub-gray-medium">{titulo.doc}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-japhub-black">
                        R$ {titulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-error-600">
                        R$ {titulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-sm text-japhub-black">{titulo.vencimento}</td>
                      <td className="px-6 py-4 text-sm text-japhub-black">{titulo.dataEntrada}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-bold rounded ${
                          titulo.diasSerasa > 15 ? 'bg-error-100 text-error-800' :
                          titulo.diasSerasa > 7 ? 'bg-warning-100 text-warning-800' :
                          'bg-info-100 text-info-800'
                        }`}>
                          {titulo.diasSerasa} dias
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {titulo.protocolo ? (
                          <span className="text-xs font-sans tabular-nums text-japhub-gray-medium">{titulo.protocolo}</span>
                        ) : (
                          <span className="text-xs text-japhub-gray-medium">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-md border ${getStatusColor(titulo.status)}`}>
                          {titulo.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {titulo.temNegociacao ? (
                          <span className="flex items-center gap-1 text-xs font-semibold text-info-700">
                            <HandshakeIcon className="w-4 h-4" />
                            Sim
                          </span>
                        ) : (
                          <span className="text-xs text-japhub-gray-medium">Não</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => {
                            setSelectedTitulo(titulo);
                            setShowDetailModal(true);
                          }}
                          className="p-2 bg-japhub-gray-dark hover:bg-japhub-gray-dark rounded-lg transition-all duration-200 shadow-sm"
                          title="Visualizar"
                        >
                          <Eye className="w-4 h-4 text-white" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Credit Bureau Integration */}
        <div className="bg-japhub-gray-dark rounded-xl p-6 shadow-xl text-white">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2">
                <RefreshCw className="w-5 h-5" />
                Credit Bureau Integration
              </h2>
              <p className="text-sm text-neutral-400 mt-1">Integração automática com Serasa/SPC</p>
            </div>
            <div className={`px-3 py-1 rounded-md text-xs font-bold ${syncError ? 'bg-error-600' : 'bg-success-600'}`}>
              {syncError ? 'Com erro' : 'Conectado'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
              <p className="text-xs text-neutral-400 mb-1">Última Sincronização</p>
              <p className="text-sm font-bold">{new Date().toLocaleString('pt-BR')}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
              <p className="text-xs text-neutral-400 mb-1">Status API</p>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-success-400 animate-pulse"></div>
                <p className="text-sm font-bold">{loading ? 'Sincronizando' : syncError ? 'Instável' : 'Operacional'}</p>
              </div>
            </div>
            <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
              <p className="text-xs text-neutral-400 mb-1">Próxima Atualização</p>
              <p className="text-sm font-bold">Sob demanda</p>
            </div>
          </div>

          {syncError && (
            <div className="mt-4 rounded-lg border border-error-400 bg-error-900/40 px-4 py-3 text-xs text-error-100">
              {syncError}
            </div>
          )}

          <div className="mt-4 flex gap-3">
            <button
              onClick={async () => {
                try {
                  setLoading(true);
                  const status = activeTab === 'hibernacao' ? 'hibernacao' : 'negativado';
                  const data = await japreceiveApi.getSerasaTitulos({ status });
                  setTitulos(data);
                  setSyncError(null);
                } catch (error: any) {
                  setSyncError(error?.response?.data?.message ?? error?.message ?? 'Falha na sincronização');
                } finally {
                  setLoading(false);
                }
              }}
              className="flex-1 px-4 py-2 h-11 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-semibold transition-colors backdrop-blur-sm"
            >
              Sincronizar Agora
            </button>
            <button
              onClick={() => {
                setFilterCliente('');
                setFilterDoc('');
                setFilterStatus('Todos');
                setFilterNegociacao('Todos');
              }}
              className="flex-1 px-4 py-2 h-11 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-semibold transition-colors backdrop-blur-sm"
            >
              Limpar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Modal Detalhes */}
      {showDetailModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-japhub-gray-light flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-japhub-black">Detalhes do Título em Serasa</h2>
                <p className="text-sm text-japhub-gray-medium">{selectedTitulo.cliente}</p>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="text-japhub-gray-medium hover:text-japhub-black">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status Badge */}
              <div className="flex items-center justify-between">
                <span className={`px-4 py-2 text-sm font-semibold rounded-lg border ${getStatusColor(selectedTitulo.status)}`}>
                  {selectedTitulo.status}
                </span>
                <div className="text-right">
                  <p className="text-xs text-japhub-gray-medium">ID do Título</p>
                  <p className="text-sm font-bold text-japhub-black">#{selectedTitulo.id}</p>
                </div>
              </div>

              {/* Valores */}
              <div className="bg-error-50 rounded-xl p-5 border border-error-200">
                <h3 className="text-sm font-bold text-japhub-black mb-4">Informações Financeiras</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-japhub-gray-medium mb-1">Valor Original</p>
                    <p className="text-xl font-bold text-japhub-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-xs text-japhub-gray-medium mb-1">Saldo Devedor</p>
                    <p className="text-xl font-bold text-error-600">R$ {selectedTitulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              {/* Protocolo Serasa */}
              {selectedTitulo.protocolo && (
                <div className="border border-japhub-gray-light rounded-xl p-5 bg-japhub-gray-light">
                  <h3 className="text-sm font-bold text-japhub-black mb-3">Protocolo Serasa</h3>
                  <div className="flex items-center justify-between">
                    <span className="font-sans tabular-nums text-sm font-bold text-japhub-black">{selectedTitulo.protocolo}</span>
                    <button className="px-3 py-1 h-11 bg-japhub-gray-dark text-white rounded-lg text-xs font-semibold hover:bg-japhub-gray-dark transition-colors">
                      Copiar
                    </button>
                  </div>
                  <p className="text-xs text-japhub-gray-medium mt-2">Protocolo de inclusão no bureau de crédito</p>
                </div>
              )}

              {/* Cronologia */}
              <div className="border border-japhub-gray-light rounded-xl p-5">
                <h3 className="text-sm font-bold text-japhub-black mb-4">Cronologia</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-error-600 flex items-center justify-center flex-shrink-0">
                      <TrendingDown className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Entrada em Serasa</p>
                      <p className="text-xs text-japhub-gray-medium">{selectedTitulo.dataEntrada}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-warning-600 flex items-center justify-center flex-shrink-0">
                      <Ban className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Saiu da Cobrança Ativa</p>
                      <p className="text-xs text-japhub-gray-medium">{selectedTitulo.dataEntrada}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-japhub-gray-medium flex items-center justify-center flex-shrink-0">
                      <AlertCircle className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Vencimento Original</p>
                      <p className="text-xs text-japhub-gray-medium">{selectedTitulo.vencimento}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Negociação */}
              {selectedTitulo.temNegociacao && (
                <div className="bg-info-50 border border-info-200 rounded-xl p-5">
                  <div className="flex items-start gap-3">
                    <HandshakeIcon className="w-5 h-5 text-info-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-info-900 mb-1">Negociação em Andamento</p>
                      <p className="text-xs text-info-800">{selectedTitulo.observacoes}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Informações Adicionais */}
              <div className="border border-japhub-gray-light rounded-xl p-5">
                <h3 className="text-sm font-bold text-japhub-black mb-3">Informações Adicionais</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-japhub-gray-medium">CPF/CNPJ</p>
                    <p className="font-medium text-japhub-black">{selectedTitulo.doc}</p>
                  </div>
                  <div>
                    <p className="text-xs text-japhub-gray-medium">Dias em Serasa</p>
                    <p className="font-bold text-error-600">{selectedTitulo.diasSerasa} dias</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-japhub-gray-light flex gap-3 justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-japhub-gray-light hover:bg-japhub-gray-light text-japhub-black text-sm font-medium rounded-lg transition-all duration-200"
              >
                Fechar
              </button>
              {selectedTitulo.status === 'Em Negociação' && (
                <button className="px-6 py-2.5 h-11 bg-japhub-gray-dark hover:bg-japhub-gray-dark text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                  <HandshakeIcon className="w-4 h-4" />
                  Gerenciar Negociação
                </button>
              )}
              {(selectedTitulo.saldoDevedor === 0 || selectedTitulo.status === 'Aguardando Retirada') && (
                <button
                  onClick={() => { void handleSolicitarRetirada(); }}
                  className="px-6 py-2.5 h-11 bg-success-600 hover:bg-success-700 text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Solicitar Retirada
                </button>
              )}
              <button className="px-6 py-2.5 h-11 bg-japhub-gray-dark hover:bg-japhub-gray-dark text-white text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                <Download className="w-4 h-4" />
                Baixar Comprovante
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
