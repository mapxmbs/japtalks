import { useState, useMemo } from 'react';
import { CheckCircle, FileText, Download, Eye, X, Bot, Hand, Split, AlertCircle, Clock } from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar } from '@japhub/shared';

interface TituloBaixa {
  id: number;
  cliente: string;
  doc?: string;
  valorOriginal: number;
  valorPago: number;
  vencimento: string;
  dataPagamento: string;
  tipoBaixa: 'Automática' | 'Manual' | 'Parcial';
  status: 'Aguardando Validação' | 'Aprovado' | 'Baixado';
  motivo?: string;
  responsavel?: string;
  observacoes?: string;
}

const mockTitulos: TituloBaixa[] = [
  {
    id: 1,
    cliente: 'Bemol Comércio e Indústria',
    doc: '04.149.079/0001-34',
    valorOriginal: 45000,
    valorPago: 45000,
    vencimento: '09/02/2026',
    dataPagamento: '09/02/2026',
    tipoBaixa: 'Automática',
    status: 'Aguardando Validação',
    motivo: 'Boleto pago via PIX'
  },
  {
    id: 2,
    cliente: 'Riachuelo S/A',
    doc: '33.200.056/0001-12',
    valorOriginal: 32500,
    valorPago: 32500,
    vencimento: '14/02/2026',
    dataPagamento: '14/02/2026',
    tipoBaixa: 'Automática',
    status: 'Baixado',
    motivo: 'Pagamento via cartão identificado'
  },
  {
    id: 3,
    cliente: 'Magazine Luiza S/A',
    doc: '47.960.950/0001-21',
    valorOriginal: 78900,
    valorPago: 70000,
    vencimento: '04/02/2026',
    dataPagamento: '10/02/2026',
    tipoBaixa: 'Manual',
    status: 'Aguardando Validação',
    motivo: 'Acordo especial com desconto',
    responsavel: 'João Silva'
  },
  {
    id: 4,
    cliente: 'Carrefour Comércio e Indústria',
    doc: '45.543.915/0001-81',
    valorOriginal: 98500,
    valorPago: 30000,
    vencimento: '10/02/2026',
    dataPagamento: '15/02/2026',
    tipoBaixa: 'Parcial',
    status: 'Aguardando Validação',
    motivo: 'Entrada de acordo parcelado',
    responsavel: 'Maria Santos'
  },
  {
    id: 5,
    cliente: 'Natura Cosméticos S/A',
    doc: '71.673.990/0001-77',
    valorOriginal: 67200,
    valorPago: 67200,
    vencimento: '18/02/2026',
    dataPagamento: '18/02/2026',
    tipoBaixa: 'Automática',
    status: 'Baixado',
    motivo: 'Boleto identificado via CNAB'
  },
  {
    id: 6,
    cliente: 'Lojas Americanas',
    doc: '33.014.556/0001-96',
    valorOriginal: 54300,
    valorPago: 54300,
    vencimento: '20/02/2026',
    dataPagamento: '21/02/2026',
    tipoBaixa: 'Automática',
    status: 'Aprovado',
    motivo: 'PIX recebido e conciliado'
  },
  {
    id: 7,
    cliente: 'Via Varejo (Casas Bahia)',
    doc: '59.291.534/0001-67',
    valorOriginal: 112000,
    valorPago: 40000,
    vencimento: '12/02/2026',
    dataPagamento: '22/02/2026',
    tipoBaixa: 'Parcial',
    status: 'Aprovado',
    motivo: '1ª parcela de renegociação',
    responsavel: 'Carlos Almeida'
  },
  {
    id: 8,
    cliente: 'Ambev S/A',
    doc: '02.808.708/0001-07',
    valorOriginal: 89500,
    valorPago: 89500,
    vencimento: '25/02/2026',
    dataPagamento: '25/02/2026',
    tipoBaixa: 'Manual',
    status: 'Baixado',
    motivo: 'Crédito de rebate compensado',
    responsavel: 'Ana Costa'
  },
  {
    id: 9,
    cliente: 'Grupo Boticário',
    doc: '04.566.821/0001-42',
    valorOriginal: 28750,
    valorPago: 28750,
    vencimento: '27/02/2026',
    dataPagamento: '28/02/2026',
    tipoBaixa: 'Automática',
    status: 'Aguardando Validação',
    motivo: 'TED recebido com 1 dia de atraso'
  },
  {
    id: 10,
    cliente: 'Havan Lojas de Departamento',
    doc: '01.532.882/0001-30',
    valorOriginal: 73400,
    valorPago: 25000,
    vencimento: '01/03/2026',
    dataPagamento: '03/03/2026',
    tipoBaixa: 'Parcial',
    status: 'Aguardando Validação',
    motivo: 'Pagamento parcial aguardando saldo',
    responsavel: 'Pedro Mendes'
  },
];

const statusFilters = [
  { id: 'todos', label: 'Todos' },
  { id: 'Aguardando Validação', label: 'Aguardando' },
  { id: 'Aprovado', label: 'Aprovados' },
  { id: 'Baixado', label: 'Baixados' },
];

export function BaixasPanel() {
  const [titulos, setTitulos] = useState<TituloBaixa[]>(mockTitulos);
  const [selectedTitulo, setSelectedTitulo] = useState<TituloBaixa | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showBaixaModal, setShowBaixaModal] = useState(false);
  const [search, setSearch] = useState('');
  const [activeStatusFilter, setActiveStatusFilter] = useState('todos');

  const filteredBaixas = useMemo(() => {
    let items = titulos;
    if (activeStatusFilter !== 'todos') {
      items = items.filter(t => t.status === activeStatusFilter);
    }
    if (search.trim()) {
      const term = search.toLowerCase();
      items = items.filter(t =>
        t.cliente.toLowerCase().includes(term) ||
        t.doc?.toLowerCase().includes(term) ||
        t.tipoBaixa.toLowerCase().includes(term) ||
        t.status.toLowerCase().includes(term) ||
        t.motivo?.toLowerCase().includes(term) ||
        t.responsavel?.toLowerCase().includes(term)
      );
    }
    return items;
  }, [titulos, search, activeStatusFilter]);

  const aguardandoValidacao = titulos.filter(t => t.status === 'Aguardando Validação').length;
  const aprovados = titulos.filter(t => t.status === 'Aprovado').length;
  const baixados = titulos.filter(t => t.status === 'Baixado').length;
  const totalValorBaixado = titulos.filter(t => t.status === 'Baixado').reduce((sum, t) => sum + t.valorPago, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Aguardando Validação':
        return 'bg-warning-100 text-warning-800';
      case 'Aprovado':
        return 'bg-info-100 text-info-800';
      case 'Baixado':
        return 'bg-success-100 text-success-800';
      default:
        return 'bg-japhub-gray-light text-japhub-gray-dark';
    }
  };

  const getTipoBaixaColor = (tipo: string) => {
    switch (tipo) {
      case 'Automática':
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30';
      case 'Manual':
        return 'bg-japhub-gray-light text-japhub-gray-medium border-japhub-gray-medium/15';
      case 'Parcial':
        return 'bg-warning-100 text-warning-700 border-warning-300';
      default:
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30';
    }
  };

  const handleDarBaixa = (titulo: TituloBaixa) => {
    setTitulos(prev => prev.map(t =>
      t.id === titulo.id ? { ...t, status: 'Baixado' as const } : t
    ));
    alert(`Baixa confirmada!\n\nTítulo: ${titulo.cliente}\nValor: R$ ${titulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\nTipo: ${titulo.tipoBaixa}\n\nSistema recalculou saldo e reposicionou o título.`);
  };

  const handleExportBaixas = () => {
    const rows = [
      ['Cliente', 'CNPJ', 'Valor Original', 'Valor Pago', 'Vencimento', 'Dt. Pagamento', 'Tipo Baixa', 'Status', 'Motivo', 'Responsável'],
      ...filteredBaixas.map(t => [t.cliente, t.doc ?? '', String(t.valorOriginal), String(t.valorPago), t.vencimento, t.dataPagamento, t.tipoBaixa, t.status, t.motivo ?? '', t.responsavel ?? '']),
    ];
    const csv = rows.map(r => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `baixas-japreceive-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar baixa..."
          searchValue={search}
          onSearchChange={setSearch}
          filters={statusFilters}
          activeFilter={activeStatusFilter}
          onFilterChange={setActiveStatusFilter}
          rightActions={
            <button
              type="button"
              onClick={handleExportBaixas}
              className="flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light/50 text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Exportar
            </button>
          }
        />
      }
      metrics={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Aguardando Validação</p>
                <p className="text-xl font-bold text-warning-600">{aguardandoValidacao}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-warning-100 flex items-center justify-center">
                <Clock className="w-5 h-5 text-warning-700" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Aprovados</p>
                <p className="text-xl font-bold text-info-600">{aprovados}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-info-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-info-700" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Baixados</p>
                <p className="text-xl font-bold text-success-600">{baixados}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-success-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-success-700" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Valor Baixado</p>
                <p className="text-xl font-bold text-japhub-black">R$ {totalValorBaixado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>
      }
    >
      {/* Tipos de Baixa */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4">
        <h2 className="text-base font-bold text-japhub-black mb-3">Tipos de Baixa</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white border border-japhub-gray-medium/15 text-japhub-gray-dark rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Bot className="w-4 h-4" />
              <h3 className="font-bold text-sm">Automática</h3>
            </div>
            <p className="text-xs text-japhub-gray-medium mb-2">boleto, pix, cartão, crédito fornecedor</p>
            <div className="text-xs space-y-0.5 text-japhub-gray-medium">
              <div>• Identificação automática do pagamento</div>
              <div>• Baixa imediata após conciliação</div>
              <div>• Sem necessidade de aprovação manual</div>
            </div>
          </div>

          <div className="bg-white border border-japhub-gray-medium/15 text-japhub-gray-dark rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Hand className="w-4 h-4" />
              <h3 className="font-bold text-sm">Manual</h3>
            </div>
            <p className="text-xs text-japhub-gray-medium mb-2">ajustes, acordos especiais (com alçada)</p>
            <div className="text-xs space-y-0.5 text-japhub-gray-medium">
              <div>• Requer aprovação do responsável</div>
              <div>• Documentação obrigatória do motivo</div>
              <div>• Auditoria completa da operação</div>
            </div>
          </div>

          <div className="bg-white border border-japhub-gray-medium/15 text-japhub-gray-dark rounded-lg p-3">
            <div className="flex items-center gap-2 mb-2">
              <Split className="w-4 h-4" />
              <h3 className="font-bold text-sm">Parcial</h3>
            </div>
            <p className="text-xs text-japhub-gray-medium mb-2">pagamentos parciais ou entrada de acordo</p>
            <div className="text-xs space-y-0.5 text-japhub-gray-medium">
              <div>• Sistema recalcula saldo automaticamente</div>
              <div>• Título permanece ativo</div>
              <div>• Reposicionamento na régua de cobrança</div>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Títulos */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
        <div className="px-6 py-4 border-b border-japhub-gray-medium/15 flex items-center justify-between">
          <h2 className="text-xl font-bold text-japhub-black">
            Títulos Aguardando Baixa
            <span className="ml-3 text-sm font-medium text-japhub-gray-medium">
              ({filteredBaixas.length} {filteredBaixas.length === 1 ? 'título' : 'títulos'})
            </span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-japhub-gray-light border-b border-japhub-gray-medium/15">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Cliente</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Valor Original</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Valor Pago</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Vencimento</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Dt. Pagamento</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Tipo Baixa</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE]">
              {filteredBaixas.map((titulo) => (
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
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm font-bold text-success-600">
                        R$ {titulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                      {titulo.valorPago < titulo.valorOriginal && (
                        <p className="text-sm text-error-600">
                          Saldo: R$ {(titulo.valorOriginal - titulo.valorPago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-japhub-black">{titulo.vencimento}</td>
                  <td className="px-6 py-4 text-sm text-japhub-black">{titulo.dataPagamento}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {titulo.tipoBaixa === 'Automática' && <Bot className="w-4 h-4 text-japhub-gray-dark" />}
                      {titulo.tipoBaixa === 'Manual' && <Hand className="w-4 h-4 text-japhub-gray-medium" />}
                      {titulo.tipoBaixa === 'Parcial' && <Split className="w-4 h-4 text-warning-700" />}
                      <span className={`px-2 py-1 text-sm font-semibold rounded border ${getTipoBaixaColor(titulo.tipoBaixa)}`}>
                        {titulo.tipoBaixa}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 text-sm font-semibold rounded-md ${getStatusColor(titulo.status)}`}>
                      {titulo.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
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
                      {titulo.status === 'Aguardando Validação' && (
                        <button
                          onClick={() => {
                            setSelectedTitulo(titulo);
                            setShowBaixaModal(true);
                          }}
                          className="p-2 bg-success-600 hover:bg-success-700 rounded-lg transition-colors"
                          title="Dar Baixa"
                        >
                          <CheckCircle className="w-4 h-4 text-white" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detalhes */}
      {showDetailModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-japhub-gray-medium/15 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-japhub-black">Detalhes do Título</h2>
                <p className="text-sm text-japhub-gray-medium">{selectedTitulo.cliente}</p>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="text-japhub-gray-medium hover:text-japhub-black">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-japhub-gray-medium/15 rounded-lg p-4">
                  <p className="text-sm text-japhub-gray-medium mb-1">Valor Original</p>
                  <p className="text-2xl font-bold text-japhub-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="border border-japhub-gray-medium/15 rounded-lg p-4">
                  <p className="text-sm text-japhub-gray-medium mb-1">Valor Pago</p>
                  <p className="text-2xl font-bold text-success-600">R$ {selectedTitulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
              </div>

              <div className="bg-japhub-gray-light rounded-lg p-4 border border-japhub-gray-medium/15">
                <h3 className="text-sm font-bold text-japhub-black mb-3">Informações de Pagamento</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-sm text-japhub-gray-medium">Tipo de Baixa</p>
                    <span className={`inline-block mt-1 px-2 py-1 text-sm font-semibold rounded border ${getTipoBaixaColor(selectedTitulo.tipoBaixa)}`}>
                      {selectedTitulo.tipoBaixa}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium">Motivo</p>
                    <p className="font-medium text-japhub-black mt-1">{selectedTitulo.motivo}</p>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium">Data de Pagamento</p>
                    <p className="font-medium text-japhub-black mt-1">{selectedTitulo.dataPagamento}</p>
                  </div>
                  {selectedTitulo.responsavel && (
                    <div>
                      <p className="text-sm text-japhub-gray-medium">Responsável</p>
                      <p className="font-medium text-japhub-black mt-1">{selectedTitulo.responsavel}</p>
                    </div>
                  )}
                </div>
              </div>

              {selectedTitulo.valorPago < selectedTitulo.valorOriginal && (
                <div className="bg-warning-50 border border-warning-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Split className="w-5 h-5 text-warning-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-warning-900 mb-1">Baixa Parcial</p>
                      <p className="text-sm text-warning-800">
                        Saldo Remanescente: <span className="font-bold">R$ {(selectedTitulo.valorOriginal - selectedTitulo.valorPago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                      </p>
                      <p className="text-sm text-warning-700 mt-2 italic">
                        O sistema irá recalcular o saldo e reposicionar o título na régua de cobrança.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-japhub-gray-medium/15 flex gap-3 justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-japhub-gray-medium/15 hover:bg-japhub-gray-light text-japhub-black text-sm font-medium rounded-lg transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dar Baixa */}
      {showBaixaModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setShowBaixaModal(false)}>
          <div className="bg-white rounded-xl max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-japhub-gray-medium/15">
              <h2 className="text-xl font-bold text-japhub-black">Confirmar Baixa do Título</h2>
              <p className="text-sm text-japhub-gray-medium mt-1">{selectedTitulo.cliente}</p>
            </div>

            <div className="p-6">
              <div className="bg-warning-50 border border-warning-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-warning-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-warning-900 mb-1">Atenção</p>
                    <p className="text-sm text-warning-800">
                      Esta ação irá encerrar o título {selectedTitulo.tipoBaixa === 'Parcial' ? 'parcialmente' : 'totalmente'} e ficará registrada na auditoria.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-japhub-gray-medium">Valor Original:</span>
                  <span className="font-bold text-japhub-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-japhub-gray-medium">Valor Pago:</span>
                  <span className="font-bold text-success-600">R$ {selectedTitulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                {selectedTitulo.valorPago < selectedTitulo.valorOriginal && (
                  <div className="flex justify-between">
                    <span className="text-japhub-gray-medium">Saldo Remanescente:</span>
                    <span className="font-bold text-error-600">R$ {(selectedTitulo.valorOriginal - selectedTitulo.valorPago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-japhub-gray-medium">Tipo de Baixa:</span>
                  <span className={`px-2 py-0.5 text-sm font-semibold rounded ${getTipoBaixaColor(selectedTitulo.tipoBaixa).replace('border-', 'border-0 ')}`}>
                    {selectedTitulo.tipoBaixa}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-japhub-gray-medium">Motivo:</span>
                  <span className="font-medium text-japhub-black">{selectedTitulo.motivo}</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-japhub-gray-medium/15 flex gap-3 justify-end">
              <button
                onClick={() => setShowBaixaModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-japhub-gray-medium/15 hover:bg-japhub-gray-light text-japhub-black text-sm font-medium rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  handleDarBaixa(selectedTitulo);
                  setShowBaixaModal(false);
                }}
                className="px-6 py-2.5 h-11 bg-success-600 hover:bg-success-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Confirmar Baixa
              </button>
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
