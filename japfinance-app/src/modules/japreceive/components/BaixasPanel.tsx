import { useState } from 'react';
import { ArrowLeft, CheckCircle, FileText, Download, Eye, X, Bot, Hand, Split, AlertCircle, Clock } from 'lucide-react';

export interface BaixasPanelProps {
  /** Opcional: navegar para outra seção (ex.: 'dashboard') */
  onNavigate?: (section: string) => void;
}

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
    cliente: 'Bemol',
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
    cliente: 'Riachuelo',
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
    cliente: 'Magazine Luiza',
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
    cliente: 'Carrefour',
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
];

export function BaixasPanel({ onNavigate }: BaixasPanelProps) {
  const [selectedTitulo, setSelectedTitulo] = useState<TituloBaixa | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showBaixaModal, setShowBaixaModal] = useState(false);

  const aguardandoValidacao = mockTitulos.filter(t => t.status === 'Aguardando Validação').length;
  const aprovados = mockTitulos.filter(t => t.status === 'Aprovado').length;
  const baixados = mockTitulos.filter(t => t.status === 'Baixado').length;
  const totalValorBaixado = mockTitulos.filter(t => t.status === 'Baixado').reduce((sum, t) => sum + t.valorPago, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Aguardando Validação':
        return 'bg-yellow-100 text-yellow-800';
      case 'Aprovado':
        return 'bg-blue-100 text-blue-800';
      case 'Baixado':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTipoBaixaColor = (tipo: string) => {
    switch (tipo) {
      case 'Automática':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Manual':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Parcial':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const handleDarBaixa = (titulo: TituloBaixa) => {
    alert(`Baixa confirmada!\n\nTítulo: ${titulo.cliente}\nValor: R$ ${titulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\nTipo: ${titulo.tipoBaixa}\n\n✅ Sistema recalculou saldo e reposicionou o título.`);
  };

  return (
    <div className="min-h-screen bg-[#F0EFEE] px-10 py-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Header */}
        <div className="mb-6">
          {onNavigate && (
            <button
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2 text-[#827F7F] hover:text-black mb-4 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-[14px] font-medium">Voltar ao Dashboard</span>
            </button>
          )}
          <div>
            <h1 className="text-[30px] font-bold text-black">Baixas - Encerrar o Título Corretamente</h1>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Aguardando Validação</p>
                <p className="text-[24px] font-bold text-yellow-600">{aguardandoValidacao}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-yellow-600 flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Aprovados</p>
                <p className="text-[24px] font-bold text-blue-600">{aprovados}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-blue-600 flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Baixados</p>
                <p className="text-[24px] font-bold text-green-600">{baixados}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-green-600 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Valor Baixado</p>
                <p className="text-[20px] font-bold text-black">R$ {totalValorBaixado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-black flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Tipos de Baixa */}
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm mb-6">
          <h2 className="text-[18px] font-bold text-black mb-4">Tipos de Baixa</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-black text-white rounded-[12px] p-5">
              <div className="flex items-center gap-3 mb-3">
                <Bot className="w-6 h-6" />
                <h3 className="font-bold text-[16px]">Automática</h3>
              </div>
              <p className="text-[14px] text-gray-300 mb-3">boleto, pix, cartão, crédito fornecedor</p>
              <div className="text-[12px] space-y-1 text-gray-400">
                <div>• Identificação automática do pagamento</div>
                <div>• Baixa imediata após conciliação</div>
                <div>• Sem necessidade de aprovação manual</div>
              </div>
            </div>

            <div className="bg-black text-white rounded-[12px] p-5">
              <div className="flex items-center gap-3 mb-3">
                <Hand className="w-6 h-6" />
                <h3 className="font-bold text-[16px]">Manual</h3>
              </div>
              <p className="text-[14px] text-gray-300 mb-3">ajustes, acordos especiais (com alçada)</p>
              <div className="text-[12px] space-y-1 text-gray-400">
                <div>• Requer aprovação do responsável</div>
                <div>• Documentação obrigatória do motivo</div>
                <div>• Auditoria completa da operação</div>
              </div>
            </div>

            <div className="bg-black text-white rounded-[12px] p-5">
              <div className="flex items-center gap-3 mb-3">
                <Split className="w-6 h-6" />
                <h3 className="font-bold text-[16px]">Parcial</h3>
              </div>
              <p className="text-[14px] text-gray-300 mb-3">pagamentos parciais ou entrada de acordo</p>
              <div className="text-[12px] space-y-1 text-gray-400">
                <div>• Sistema recalcula saldo automaticamente</div>
                <div>• Título permanece ativo</div>
                <div>• Reposicionamento na régua de cobrança</div>
              </div>
            </div>
          </div>
        </div>

        {/* Lista de Títulos */}
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F0EFEE] flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-black">
              Títulos Aguardando Baixa
              <span className="ml-3 text-[14px] font-medium text-[#827F7F]">
                ({mockTitulos.length} {mockTitulos.length === 1 ? 'título' : 'títulos'})
              </span>
            </h2>
            <button className="px-4 py-2 h-11 border border-[#F0EFEE] rounded-[12px] hover:bg-[#F0EFEE] text-[14px] font-medium flex items-center gap-2">
              <Download className="w-4 h-4" />
              Exportar
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#F0EFEE] border-b border-[#F0EFEE]">
                <tr>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Cliente</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Valor Original</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Valor Pago</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Vencimento</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Dt. Pagamento</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Tipo Baixa</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Status</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEE]">
                {mockTitulos.map((titulo) => (
                  <tr key={titulo.id} className="hover:bg-[#F0EFEE] transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-[14px] font-semibold text-black">{titulo.cliente}</p>
                        <p className="text-[12px] text-[#827F7F]">{titulo.doc}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[14px] font-bold text-black">
                      R$ {titulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-[14px] font-bold text-green-600">
                          R$ {titulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                        {titulo.valorPago < titulo.valorOriginal && (
                          <p className="text-[12px] text-red-600">
                            Saldo: R$ {(titulo.valorOriginal - titulo.valorPago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-[14px] text-black">{titulo.vencimento}</td>
                    <td className="px-6 py-4 text-[14px] text-black">{titulo.dataPagamento}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {titulo.tipoBaixa === 'Automática' && <Bot className="w-4 h-4 text-blue-600" />}
                        {titulo.tipoBaixa === 'Manual' && <Hand className="w-4 h-4 text-purple-600" />}
                        {titulo.tipoBaixa === 'Parcial' && <Split className="w-4 h-4 text-orange-600" />}
                        <span className={`px-2 py-1 text-[12px] font-semibold rounded border ${getTipoBaixaColor(titulo.tipoBaixa)}`}>
                          {titulo.tipoBaixa}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-[12px] font-semibold rounded-md ${getStatusColor(titulo.status)}`}>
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
                          className="p-2 bg-[#3E3F40] hover:bg-[#3E3F40] rounded-[12px] transition-all duration-200 shadow-sm"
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
                            className="p-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 rounded-[12px] transition-all duration-200 shadow-md"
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
      </div>

      {/* Modal Detalhes */}
      {showDetailModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-[24px] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-[#F0EFEE] flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-bold text-black">Detalhes do Título</h2>
                <p className="text-[14px] text-[#827F7F]">{selectedTitulo.cliente}</p>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="text-[#827F7F] hover:text-black">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-[#F0EFEE] rounded-[12px] p-4">
                  <p className="text-[12px] text-[#827F7F] mb-1">Valor Original</p>
                  <p className="text-[24px] font-bold text-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="border border-[#F0EFEE] rounded-[12px] p-4">
                  <p className="text-[12px] text-[#827F7F] mb-1">Valor Pago</p>
                  <p className="text-[24px] font-bold text-green-600">R$ {selectedTitulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
              </div>

              <div className="bg-[#F0EFEE] rounded-[12px] p-4 border border-[#F0EFEE]">
                <h3 className="text-[14px] font-bold text-black mb-3">Informações de Pagamento</h3>
                <div className="grid grid-cols-2 gap-4 text-[14px]">
                  <div>
                    <p className="text-[12px] text-[#827F7F]">Tipo de Baixa</p>
                    <span className={`inline-block mt-1 px-2 py-1 text-[12px] font-semibold rounded border ${getTipoBaixaColor(selectedTitulo.tipoBaixa)}`}>
                      {selectedTitulo.tipoBaixa}
                    </span>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F]">Motivo</p>
                    <p className="font-medium text-black mt-1">{selectedTitulo.motivo}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F]">Data de Pagamento</p>
                    <p className="font-medium text-black mt-1">{selectedTitulo.dataPagamento}</p>
                  </div>
                  {selectedTitulo.responsavel && (
                    <div>
                      <p className="text-[12px] text-[#827F7F]">Responsável</p>
                      <p className="font-medium text-black mt-1">{selectedTitulo.responsavel}</p>
                    </div>
                  )}
                </div>
              </div>

              {selectedTitulo.valorPago < selectedTitulo.valorOriginal && (
                <div className="bg-orange-50 border border-orange-200 rounded-[12px] p-4">
                  <div className="flex items-start gap-3">
                    <Split className="w-5 h-5 text-orange-600 mt-0.5" />
                    <div>
                      <p className="text-[14px] font-bold text-orange-900 mb-1">Baixa Parcial</p>
                      <p className="text-[12px] text-orange-800">
                        Saldo Remanescente: <span className="font-bold">R$ {(selectedTitulo.valorOriginal - selectedTitulo.valorPago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                      </p>
                      <p className="text-[12px] text-orange-700 mt-2 italic">
                        O sistema irá recalcular o saldo e reposicionar o título na régua de cobrança.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#F0EFEE] flex gap-3 justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[14px] font-medium rounded-[12px] transition-all duration-200"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dar Baixa */}
      {showBaixaModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowBaixaModal(false)}>
          <div className="bg-white rounded-[24px] max-w-lg w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-[#F0EFEE]">
              <h2 className="text-[20px] font-bold text-black">Confirmar Baixa do Título</h2>
              <p className="text-[14px] text-[#827F7F] mt-1">{selectedTitulo.cliente}</p>
            </div>

            <div className="p-6">
              <div className="bg-yellow-50 border border-yellow-200 rounded-[12px] p-4 mb-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="text-[14px] font-bold text-yellow-900 mb-1">Atenção</p>
                    <p className="text-[12px] text-yellow-800">
                      Esta ação irá encerrar o título {selectedTitulo.tipoBaixa === 'Parcial' ? 'parcialmente' : 'totalmente'} e ficará registrada na auditoria.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-[14px] mb-4">
                <div className="flex justify-between">
                  <span className="text-[#827F7F]">Valor Original:</span>
                  <span className="font-bold text-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#827F7F]">Valor Pago:</span>
                  <span className="font-bold text-green-600">R$ {selectedTitulo.valorPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                {selectedTitulo.valorPago < selectedTitulo.valorOriginal && (
                  <div className="flex justify-between">
                    <span className="text-[#827F7F]">Saldo Remanescente:</span>
                    <span className="font-bold text-red-600">R$ {(selectedTitulo.valorOriginal - selectedTitulo.valorPago).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#827F7F]">Tipo de Baixa:</span>
                  <span className={`px-2 py-0.5 text-[12px] font-semibold rounded ${getTipoBaixaColor(selectedTitulo.tipoBaixa).replace('border-', 'border-0 ')}`}>
                    {selectedTitulo.tipoBaixa}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#827F7F]">Motivo:</span>
                  <span className="font-medium text-black">{selectedTitulo.motivo}</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#F0EFEE] flex gap-3 justify-end">
              <button
                onClick={() => setShowBaixaModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[14px] font-medium rounded-[12px] transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  handleDarBaixa(selectedTitulo);
                  setShowBaixaModal(false);
                }}
                className="px-6 py-2.5 h-11 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Confirmar Baixa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
