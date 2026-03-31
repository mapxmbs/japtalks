import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, FileText, Download, Eye, CheckCircle, X, TrendingDown, UserX, RefreshCw, DollarSign, Clock, Ban, HandshakeIcon } from 'lucide-react';
import { japreceiveApi } from '@/services/japreceive/japreceiveApi';
import type { JapReceiveSerasaTituloItem } from '@/services/japreceive/types';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar, type PageToolbarFilterOption } from '@japhub/shared';

type TituloSerasa = JapReceiveSerasaTituloItem;

/** Dados de demonstração quando a API retorna vazio ou falha. */
const MOCK_SERASA_TITULOS: TituloSerasa[] = [
  {
    id: 'mock-ser-001',
    cliente: 'Transportadora Norte LTDA',
    doc: '12.345.678/0001-95',
    valorOriginal: 184_920.5,
    saldoDevedor: 184_920.5,
    vencimento: '18/11/2025',
    dataEntrada: '02/12/2025',
    diasSerasa: 9,
    protocolo: 'SR-2025-884102',
    status: 'Em Hibernação',
    temNegociacao: false,
    observacoes: 'Aguardando fim do prazo de hibernação antes de negativação.',
  },
  {
    id: 'mock-ser-002',
    cliente: 'Distribuidora Amazônia S/A',
    doc: '08.691.709/0001-33',
    valorOriginal: 67_340.0,
    saldoDevedor: 62_100.0,
    vencimento: '05/10/2025',
    dataEntrada: '20/10/2025',
    diasSerasa: 24,
    protocolo: 'SR-2025-771903',
    status: 'Em Hibernação',
    temNegociacao: false,
  },
  {
    id: 'mock-ser-003',
    cliente: 'Comércio de Alimentos Pantanal ME',
    doc: '45.987.120/0001-88',
    valorOriginal: 23_450.75,
    saldoDevedor: 23_450.75,
    vencimento: '28/12/2025',
    dataEntrada: '05/01/2026',
    diasSerasa: 4,
    status: 'Em Hibernação',
    temNegociacao: false,
    observacoes: 'Primeiro envio ao bureau.',
  },
  {
    id: 'mock-ser-004',
    cliente: 'Indústria Metalúrgica Sul Brasil LTDA',
    doc: '33.044.886/0001-41',
    valorOriginal: 412_800.0,
    saldoDevedor: 398_200.0,
    vencimento: '15/08/2025',
    dataEntrada: '01/09/2025',
    diasSerasa: 45,
    protocolo: 'SR-2025-550214',
    status: 'Negativado',
    temNegociacao: false,
  },
  {
    id: 'mock-ser-005',
    cliente: 'Logística Integrada Centro-Oeste S/A',
    doc: '61.203.190/0001-04',
    valorOriginal: 98_200.0,
    saldoDevedor: 98_200.0,
    vencimento: '22/07/2025',
    dataEntrada: '10/08/2025',
    diasSerasa: 52,
    protocolo: 'SR-2025-441887',
    status: 'Negativado',
    temNegociacao: false,
  },
  {
    id: 'mock-ser-006',
    cliente: 'Construtora Horizonte Verde LTDA',
    doc: '19.876.543/0001-21',
    valorOriginal: 256_000.0,
    saldoDevedor: 198_500.0,
    vencimento: '30/06/2025',
    dataEntrada: '15/07/2025',
    diasSerasa: 38,
    protocolo: 'SR-2025-339001',
    status: 'Em Negociação',
    temNegociacao: true,
    observacoes: 'Proposta de parcelamento em 12x em análise pelo cliente.',
  },
  {
    id: 'mock-ser-007',
    cliente: 'Farmácias Rede Bem Estar S/A',
    doc: '52.110.987/0001-66',
    valorOriginal: 44_890.2,
    saldoDevedor: 38_000.0,
    vencimento: '12/09/2025',
    dataEntrada: '28/09/2025',
    diasSerasa: 31,
    protocolo: 'SR-2025-662340',
    status: 'Em Negociação',
    temNegociacao: true,
    observacoes: 'Desconto à vista negociado; aguardando formalização.',
  },
  {
    id: 'mock-ser-008',
    cliente: 'Têxtil Vale do Paraíba LTDA',
    doc: '27.555.888/0001-77',
    valorOriginal: 71_300.0,
    saldoDevedor: 0,
    vencimento: '03/05/2025',
    dataEntrada: '18/05/2025',
    diasSerasa: 18,
    protocolo: 'SR-2025-118445',
    status: 'Aguardando Retirada',
    temNegociacao: true,
    observacoes: 'Quitado em 12/03/2026; retirada solicitada ao bureau.',
  },
  {
    id: 'mock-ser-009',
    cliente: 'Auto Peças Estrada Real ME',
    doc: '10.222.333/0001-44',
    valorOriginal: 15_600.0,
    saldoDevedor: 0,
    vencimento: '20/02/2025',
    dataEntrada: '05/03/2025',
    diasSerasa: 0,
    protocolo: 'SR-2024-990012',
    status: 'Retirado',
    temNegociacao: false,
    observacoes: 'Baixa confirmada no Serasa.',
  },
];

function filterMockSerasaByTab(items: TituloSerasa[], tab: 'hibernacao' | 'negativados'): TituloSerasa[] {
  return tab === 'hibernacao'
    ? items.filter((t) => t.status === 'Em Hibernação')
    : items.filter((t) => t.status !== 'Em Hibernação');
}

const serasaTabFilters: PageToolbarFilterOption[] = [
  { id: 'hibernacao', label: 'Hibernação' },
  { id: 'negativados', label: 'Negativados' },
];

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
        if (!cancelled) {
          if (!data.length) {
            setTitulos(filterMockSerasaByTab(MOCK_SERASA_TITULOS, activeTab));
          } else {
            setTitulos(data);
          }
        }
      } catch (error: any) {
        if (!cancelled) {
          setTitulos(MOCK_SERASA_TITULOS);
          setSyncError(error?.response?.data?.message ?? error?.message ?? 'Erro ao carregar Serasa/SPC');
        }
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
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30';
      case 'Retirado':
        return 'bg-success-100 text-success-800 border-success-300';
      default:
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30';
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
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={serasaTabFilters}
          activeFilter={activeTab}
          onFilterChange={(id) => {
            if (id === 'hibernacao' || id === 'negativados') setActiveTab(id);
          }}
          searchPlaceholder="Buscar por nome do cliente..."
          searchValue={filterCliente}
          onSearchChange={setFilterCliente}
          rightActions={
            <button
              onClick={() => {
                setFilterCliente('');
                setFilterDoc('');
                setFilterStatus('Todos');
                setFilterNegociacao('Todos');
              }}
              className="flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light/50 text-sm font-medium transition-colors"
            >
              Limpar Filtros
            </button>
          }
        />
      }
      metrics={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Em Hibernação</p>
                <p className="text-xl font-bold text-warning-600">{emHibernacao}</p>
                <p className="text-sm text-japhub-gray-medium mt-1">Aguardando negativação</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-warning-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-warning-700" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Negativados</p>
                <p className="text-xl font-bold text-error-600">{negativados}</p>
                <p className="text-sm text-japhub-gray-medium mt-1">No Serasa/SPC</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-error-100 flex items-center justify-center">
                <UserX className="w-5 h-5 text-error-700" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Em Negociação</p>
                <p className="text-xl font-bold text-info-600">{emNegociacao}</p>
                <p className="text-sm text-japhub-gray-medium mt-1">Com proposta ativa</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-info-100 flex items-center justify-center">
                <HandshakeIcon className="w-5 h-5 text-info-700" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Valor Total</p>
                <p className="text-xl font-bold text-japhub-black">R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>
      }
      filters={
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="text-sm font-bold text-japhub-black mb-4">Filtros - SERASA</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <input
              type="text"
              placeholder="CPF/CNPJ"
              value={filterDoc}
              onChange={(e) => setFilterDoc(e.target.value)}
              className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
            />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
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
              className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
            >
              <option>Todos</option>
              <option>Com Negociação</option>
              <option>Sem Negociação</option>
            </select>
            <input
              type="date"
              placeholder="Data de entrada"
              className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
            />
          </div>
        </div>
      }
    >
      {/* Tabela */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-japhub-gray-light border-b border-japhub-gray-medium/15">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Cliente</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Valor Original</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Saldo Devedor</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Vencimento</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Data Entrada</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Dias Serasa</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Protocolo</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Negociação</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Ações</th>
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
                  <tr key={titulo.id} className="even:bg-japhub-gray-light/40 hover:bg-japhub-gray-light transition-colors">
                    <td className="px-6 py-4">
                      <div className="max-w-[200px]">
                        <p className="text-sm font-semibold text-japhub-black truncate">{titulo.cliente}</p>
                        <p className="text-sm text-japhub-gray-medium truncate">{titulo.doc}</p>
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
                      <span className={`px-2 py-1 text-sm font-bold rounded ${
                        titulo.diasSerasa > 15 ? 'bg-error-100 text-error-800' :
                        titulo.diasSerasa > 7 ? 'bg-warning-100 text-warning-800' :
                        'bg-info-100 text-info-800'
                      }`}>
                        {titulo.diasSerasa} dias
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {titulo.protocolo ? (
                        <span className="text-sm font-sans tabular-nums text-japhub-gray-medium">{titulo.protocolo}</span>
                      ) : (
                        <span className="text-sm text-japhub-gray-medium">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-sm font-semibold rounded-md border ${getStatusColor(titulo.status)}`}>
                        {titulo.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {titulo.temNegociacao ? (
                        <span className="flex items-center gap-1 text-sm font-semibold text-info-700">
                          <HandshakeIcon className="w-4 h-4" />
                          Sim
                        </span>
                      ) : (
                        <span className="text-sm text-japhub-gray-medium">Não</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => {
                          setSelectedTitulo(titulo);
                          setShowDetailModal(true);
                        }}
                        className="p-2 bg-japhub-gray-dark hover:bg-japhub-black rounded-lg transition-colors"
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
      <div className="bg-white border border-japhub-gray-medium/15 rounded-xl p-6 text-japhub-gray-dark">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <RefreshCw className="w-5 h-5" />
              Credit Bureau Integration
            </h2>
            <p className="text-sm text-japhub-gray-medium mt-1">Integração automática com Serasa/SPC</p>
          </div>
          <div className={`px-3 py-1 rounded-md text-sm font-bold text-white ${syncError ? 'bg-error-600' : 'bg-success-600'}`}>
            {syncError ? 'Com erro' : 'Conectado'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-japhub-gray-light rounded-lg p-4">
            <p className="text-sm text-japhub-gray-medium mb-1">Última Sincronização</p>
            <p className="text-sm font-bold text-japhub-black">{new Date().toLocaleString('pt-BR')}</p>
          </div>
          <div className="bg-japhub-gray-light rounded-lg p-4">
            <p className="text-sm text-japhub-gray-medium mb-1">Status API</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-success-400 animate-pulse"></div>
              <p className="text-sm font-bold text-japhub-black">{loading ? 'Sincronizando' : syncError ? 'Instável' : 'Operacional'}</p>
            </div>
          </div>
          <div className="bg-japhub-gray-light rounded-lg p-4">
            <p className="text-sm text-japhub-gray-medium mb-1">Próxima Atualização</p>
            <p className="text-sm font-bold text-japhub-black">Sob demanda</p>
          </div>
        </div>

        {syncError && (
          <div className="mt-4 rounded-lg border border-error-400 bg-error-100 px-4 py-3 text-sm text-error-800">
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
            className="flex-1 px-4 py-2 h-9 bg-japhub-gray-light hover:bg-japhub-gray-medium/20 rounded-lg text-sm font-semibold transition-colors"
          >
            Sincronizar Agora
          </button>
        </div>
      </div>

      {/* Modal Detalhes */}
      {showDetailModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-japhub-gray-medium/15 flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-japhub-black">Detalhes do Título em Serasa</h2>
                <p className="text-sm text-japhub-gray-medium truncate">{selectedTitulo.cliente}</p>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="text-japhub-gray-medium hover:text-japhub-black">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <span className={`px-4 py-2 text-sm font-semibold rounded-lg border ${getStatusColor(selectedTitulo.status)}`}>
                  {selectedTitulo.status}
                </span>
                <div className="text-right">
                  <p className="text-sm text-japhub-gray-medium">ID do Título</p>
                  <p className="text-sm font-bold text-japhub-black">#{selectedTitulo.id}</p>
                </div>
              </div>

              <div className="bg-error-50 rounded-xl p-5 border border-error-200">
                <h3 className="text-sm font-bold text-japhub-black mb-4">Informações Financeiras</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Valor Original</p>
                    <p className="text-xl font-bold text-japhub-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Saldo Devedor</p>
                    <p className="text-xl font-bold text-error-600">R$ {selectedTitulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              {selectedTitulo.protocolo && (
                <div className="border border-japhub-gray-medium/15 rounded-xl p-5 bg-japhub-gray-light">
                  <h3 className="text-sm font-bold text-japhub-black mb-3">Protocolo Serasa</h3>
                  <div className="flex items-center justify-between">
                    <span className="font-sans tabular-nums text-sm font-bold text-japhub-black">{selectedTitulo.protocolo}</span>
                    <button
                      type="button"
                      onClick={() => { navigator.clipboard.writeText(selectedTitulo.protocolo ?? '').then(() => alert('Protocolo copiado!')); }}
                      className="px-3 py-1 h-8 bg-japhub-gray-dark text-white rounded-lg text-sm font-semibold hover:bg-japhub-black transition-colors"
                    >
                      Copiar
                    </button>
                  </div>
                  <p className="text-sm text-japhub-gray-medium mt-2">Protocolo de inclusão no bureau de crédito</p>
                </div>
              )}

              <div className="border border-japhub-gray-medium/15 rounded-xl p-5">
                <h3 className="text-sm font-bold text-japhub-black mb-4">Cronologia</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-error-600 flex items-center justify-center flex-shrink-0">
                      <TrendingDown className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Entrada em Serasa</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.dataEntrada}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-warning-600 flex items-center justify-center flex-shrink-0">
                      <Ban className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Saiu da Cobrança Ativa</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.dataEntrada}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-japhub-gray-medium flex items-center justify-center flex-shrink-0">
                      <AlertCircle className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Vencimento Original</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.vencimento}</p>
                    </div>
                  </div>
                </div>
              </div>

              {selectedTitulo.temNegociacao && (
                <div className="bg-info-50 border border-info-200 rounded-xl p-5">
                  <div className="flex items-start gap-3">
                    <HandshakeIcon className="w-5 h-5 text-info-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-info-900 mb-1">Negociação em Andamento</p>
                      <p className="text-sm text-info-800">{selectedTitulo.observacoes}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="border border-japhub-gray-medium/15 rounded-xl p-5">
                <h3 className="text-sm font-bold text-japhub-black mb-3">Informações Adicionais</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-sm text-japhub-gray-medium">CPF/CNPJ</p>
                    <p className="font-medium text-japhub-black">{selectedTitulo.doc}</p>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium">Dias em Serasa</p>
                    <p className="font-bold text-error-600">{selectedTitulo.diasSerasa} dias</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-japhub-gray-medium/15 flex gap-3 justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-japhub-gray-medium/15 hover:bg-japhub-gray-light text-japhub-black text-sm font-medium rounded-lg transition-colors"
              >
                Fechar
              </button>
              {selectedTitulo.status === 'Em Negociação' && (
                <button
                  type="button"
                  onClick={() => alert('Módulo de negociação em desenvolvimento.')}
                  className="px-6 py-2.5 h-11 bg-japhub-gray-dark hover:bg-japhub-black text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                >
                  <HandshakeIcon className="w-4 h-4" />
                  Gerenciar Negociação
                </button>
              )}
              {(selectedTitulo.saldoDevedor === 0 || selectedTitulo.status === 'Aguardando Retirada') && (
                <button
                  onClick={() => { void handleSolicitarRetirada(); }}
                  className="px-6 py-2.5 h-11 bg-success-600 hover:bg-success-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Solicitar Retirada
                </button>
              )}
              <button
                type="button"
                onClick={() => alert('Download do comprovante em processamento.')}
                className="px-6 py-2.5 h-11 bg-japhub-gray-dark hover:bg-japhub-black text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Baixar Comprovante
              </button>
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
