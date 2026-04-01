import { useMemo, useState } from 'react';
import { HelpCircle, Eye, X, AlertTriangle, CheckSquare, FileText, Building, CreditCard, Edit2, Save, User, Clock, CheckCircle2, Calendar, DollarSign, Search, ArrowLeft } from 'lucide-react';
import {
  UNIDENTIFIED_PENDING_TRANSACTIONS,
  UNIDENTIFIED_RESOLVED_TRANSACTIONS,
  unidentifiedListCounts,
} from './unidentifiedMockData';

export type NaoIdentificadosView = 'main' | 'pending' | 'resolved';

export interface UnidentifiedCardProps {
  view: NaoIdentificadosView;
  /** Busca nas listas pendentes/resolvidos (toolbar do pai) */
  listSearchTerm: string;
  onNavigatePending: () => void;
  onNavigateResolved: () => void;
}

export function UnidentifiedCard({
  view,
  listSearchTerm,
  onNavigatePending,
  onNavigateResolved,
}: UnidentifiedCardProps) {
  const [showUnidentifiedModal, setShowUnidentifiedModal] = useState(false);
  const [showSimilarTitlesModal, setShowSimilarTitlesModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [selectedTitles, setSelectedTitles] = useState<number[]>([]);
  const [showTitleDetailsModal, setShowTitleDetailsModal] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState<any>(null);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editedPhone, setEditedPhone] = useState('');
  const [editedEmail, setEditedEmail] = useState('');
  const [selectedResolvedTransaction, setSelectedResolvedTransaction] = useState<any>(null);

  const openSimilarTitles = (transaction: any) => {
    setSelectedTransaction(transaction);
    setSelectedTitles([]);
    setShowSimilarTitlesModal(true);
  };

  const toggleTitleSelection = (titleId: number) => {
    setSelectedTitles(prev => 
      prev.includes(titleId) 
        ? prev.filter(id => id !== titleId)
        : [...prev, titleId]
    );
  };

  const selectAllTitles = (titleIds: number[]) => {
    if (selectedTitles.length === titleIds.length) {
      setSelectedTitles([]);
    } else {
      setSelectedTitles(titleIds);
    }
  };

  const openTitleDetails = (title: any) => {
    setSelectedTitle(title);
    setEditedPhone(title.telefone || '');
    setEditedEmail(title.email || '');
    setIsEditingContact(false);
    setShowTitleDetailsModal(true);
  };

  const saveContactChanges = () => {
    setIsEditingContact(false);
    alert('Contato atualizado com sucesso!');
  };

  const resolvedTransactions = UNIDENTIFIED_RESOLVED_TRANSACTIONS;
  const pendingTransactions = UNIDENTIFIED_PENDING_TRANSACTIONS;

  const filteredPending = useMemo(
    () =>
      pendingTransactions.filter(
        (trans) =>
          trans.id.toString().includes(listSearchTerm) ||
          trans.documento.toLowerCase().includes(listSearchTerm.toLowerCase()) ||
          trans.banco.toLowerCase().includes(listSearchTerm.toLowerCase())
      ),
    [pendingTransactions, listSearchTerm]
  );

  const filteredResolved = useMemo(
    () =>
      resolvedTransactions.filter(
        (trans) =>
          trans.id.toString().includes(listSearchTerm) ||
          trans.documento.includes(listSearchTerm) ||
          trans.resolvidoPor.toLowerCase().includes(listSearchTerm.toLowerCase())
      ),
    [resolvedTransactions, listSearchTerm]
  );

  return (
    <>
      {view === 'pending' && (
        <>
              <div className="space-y-4">
                {filteredPending.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="bg-white border-2 border-error-200 rounded-xl p-5 duration-200 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="px-3 py-1 bg-error-600 text-white text-sm font-bold rounded-full">
                            ID: {transaction.id}
                          </span>
                          <span className="text-sm text-japhub-gray-medium">{transaction.dataBoleto}</span>
                          <span className="text-sm text-japhub-gray-medium">{transaction.banco}</span>
                        </div>
                        <p className="text-sm text-japhub-gray-medium mb-1">
                          <span className="font-semibold">Documento:</span> {transaction.documento}
                        </p>
                        <p className="text-xl font-bold text-error-600">
                          R$ {transaction.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <button
                        onClick={() => openSimilarTitles(transaction)}
                        className="px-4 py-2 h-10 bg-error-600 hover:bg-error-700 text-white rounded-lg transition-colors"
                      >
                        Ver Títulos Semelhantes
                      </button>
                    </div>
                  </div>
                ))}
              </div>

          {/* Modal de Títulos Semelhantes */}
          {showSimilarTitlesModal && selectedTransaction && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowSimilarTitlesModal(false)}>
              <div className="bg-white rounded-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark p-6 rounded-t-xl sticky top-0 z-10">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold">Títulos Semelhantes - Transação #{selectedTransaction.id}</h2>
                      <p className="text-japhub-gray-medium mt-1">{selectedTransaction.similarTitles.length} títulos encontrados</p>
                    </div>
                    <button
                      onClick={() => setShowSimilarTitlesModal(false)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                {/* Tabela de Títulos */}
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-japhub-gray-light border-b-2 border-japhub-gray-light">
                          <th className="px-4 py-3 text-left">
                            <input
                              type="checkbox"
                              checked={selectedTitles.length === selectedTransaction.similarTitles.length}
                              onChange={() => selectAllTitles(selectedTransaction.similarTitles.map((t: any) => t.id))}
                              className="w-4 h-4 rounded border-japhub-gray-light"
                            />
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-medium">Nº Título</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-medium">Cliente</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-medium">Vencimento</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-japhub-gray-medium">Valor</th>
                          <th className="px-4 py-3 text-center text-sm font-semibold text-japhub-gray-medium">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedTransaction.similarTitles.map((title: any) => (
                          <tr key={title.id} className="border-b border-japhub-gray-light hover:bg-japhub-gray-light transition-colors">
                            <td className="px-4 py-4">
                              <input
                                type="checkbox"
                                checked={selectedTitles.includes(title.id)}
                                onChange={() => toggleTitleSelection(title.id)}
                                className="w-4 h-4 rounded border-japhub-gray-light"
                              />
                            </td>
                            <td className="px-4 py-4 text-sm font-medium text-japhub-black">{title.nmTitulo}</td>
                            <td className="px-4 py-4 text-sm text-japhub-gray-medium">{title.cliente}</td>
                            <td className="px-4 py-4 text-sm text-japhub-gray-medium">{title.vencimento}</td>
                            <td className="px-4 py-4 text-sm font-bold text-success-600 text-right">
                              R$ {title.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="px-4 py-4 text-center">
                              <button
                                onClick={() => openTitleDetails(title)}
                                className="p-2 bg-info-100 hover:bg-info-200 rounded-lg transition-colors"
                                title="Ver detalhes"
                              >
                                <Eye className="w-5 h-5 text-info-600" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Informação sobre seleção */}
                  {selectedTitles.length > 0 && (
                    <div className="mt-4 bg-info-50 border border-info-200 rounded-lg p-4">
                      <p className="text-sm text-info-900">
                        <span className="font-semibold">{selectedTitles.length}</span> {selectedTitles.length === 1 ? 'título selecionado' : 'títulos selecionados'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Footer com botão Voltar */}
                <div className="bg-japhub-gray-light border-t border-japhub-gray-light p-6 flex items-center justify-start gap-4 rounded-b-xl">
                  <button
                    onClick={() => setShowSimilarTitlesModal(false)}
                    className="px-6 py-3 h-10 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black font-semibold transition-colors flex items-center gap-2"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    Voltar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal de Detalhes do Título */}
          {showTitleDetailsModal && selectedTitle && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowTitleDetailsModal(false)}>
              <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark p-6 rounded-t-xl sticky top-0 z-10">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold">Detalhes do Título</h2>
                      <p className="text-japhub-gray-medium text-sm mt-1">{selectedTitle.cliente}</p>
                    </div>
                    <button
                      onClick={() => setShowTitleDetailsModal(false)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* Dados do Boleto */}
                  <div className="bg-info-50 rounded-xl border-2 border-info-200 p-5">
                    <h3 className="text-xl font-bold text-info-900 mb-4 flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Dados do Boleto
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white rounded-lg p-3 border border-info-200">
                        <p className="text-sm text-japhub-gray-medium mb-1">Nº Título</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedTitle.nmTitulo}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-info-200">
                        <p className="text-sm text-japhub-gray-medium mb-1">Vencimento</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedTitle.vencimento}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-info-200 md:col-span-2">
                        <p className="text-sm text-japhub-gray-medium mb-1">Valor</p>
                        <p className="text-xl font-bold text-success-600">R$ {selectedTitle.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                      </div>
                    </div>
                  </div>

                  {/* Dados do Cliente */}
                  <div className="bg-japhub-gray-light rounded-xl border-2 border-japhub-gray-medium/15 p-5">
                    <h3 className="text-xl font-bold text-japhub-gray-dark mb-4 flex items-center gap-2">
                      <Building className="w-5 h-5" />
                      Dados do Cliente
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15 md:col-span-2">
                        <p className="text-sm text-japhub-gray-medium mb-1">Razão Social</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedTitle.cliente}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                        <p className="text-sm text-japhub-gray-medium mb-1">CPF/CNPJ</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedTitle.doc}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                        <p className="text-sm text-japhub-gray-medium mb-1">Endereço</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedTitle.endereco}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                        <p className="text-sm text-japhub-gray-medium mb-1">Bairro</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedTitle.bairro}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                        <p className="text-sm text-japhub-gray-medium mb-1">CEP</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedTitle.cep}</p>
                      </div>
                    </div>
                  </div>

                  {/* Dados Contato - Editável */}
                  <div className="bg-success-50 rounded-xl border-2 border-success-200 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl font-bold text-success-900 flex items-center gap-2">
                        <CreditCard className="w-5 h-5" />
                        Dados de Contato
                      </h3>
                      {!isEditingContact ? (
                        <button
                          onClick={() => setIsEditingContact(true)}
                          className="px-4 py-2 h-10 bg-success-600 hover:bg-success-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                        >
                          <Edit2 className="w-4 h-4" />
                          Editar
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={saveContactChanges}
                            className="px-4 py-2 h-10 bg-success-600 hover:bg-success-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                          >
                            <Save className="w-4 h-4" />
                            Salvar
                          </button>
                          <button
                            onClick={() => {
                              setIsEditingContact(false);
                              setEditedPhone(selectedTitle.telefone || '');
                              setEditedEmail(selectedTitle.email || '');
                            }}
                            className="px-4 py-2 h-10 bg-japhub-gray-medium hover:bg-japhub-black text-white rounded-lg transition-colors text-sm font-medium"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white rounded-lg p-3 border border-success-200">
                        <p className="text-sm text-japhub-gray-medium mb-2">Telefone</p>
                        {!isEditingContact ? (
                          <p className="text-sm font-bold text-japhub-black">{selectedTitle.telefone}</p>
                        ) : (
                          <input
                            type="text"
                            value={editedPhone}
                            onChange={(e) => setEditedPhone(e.target.value)}
                            className="w-full px-3 py-2 h-10 border border-success-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/15 text-sm"
                            placeholder="(00) 00000-0000"
                          />
                        )}
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-success-200">
                        <p className="text-sm text-japhub-gray-medium mb-2">E-mail</p>
                        {!isEditingContact ? (
                          <p className="text-sm font-bold text-japhub-black">{selectedTitle.email}</p>
                        ) : (
                          <input
                            type="email"
                            value={editedEmail}
                            onChange={(e) => setEditedEmail(e.target.value)}
                            className="w-full px-3 py-2 h-10 border border-success-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/15 text-sm"
                            placeholder="email@exemplo.com"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="bg-japhub-gray-light border-t border-japhub-gray-light p-6 rounded-b-xl flex justify-end">
                  <button
                    onClick={() => setShowTitleDetailsModal(false)}
                    className="px-6 py-3 h-10 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors font-medium"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {view === 'resolved' && (
        <>
                <div>
                  {filteredResolved.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-japhub-gray-light flex items-center justify-center">
                        <Search className="w-10 h-10 text-japhub-gray-medium" />
                      </div>
                      <p className="text-japhub-gray-medium">Nenhuma transação encontrada</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredResolved.map((transaction) => (
                        <div
                          key={transaction.id}
                          className="bg-white border-2 border-success-200 rounded-xl p-5 duration-200 transition-all"
                        >
                          {/* Cabeçalho da Transação */}
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <span className="px-3 py-1 bg-success-600 text-white text-sm font-bold rounded-full">
                                  ID: {transaction.id}
                                </span>
                                <span className="text-sm text-japhub-gray-medium flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  {transaction.dataBoleto}
                                </span>
                                <span className="text-sm text-japhub-gray-medium">{transaction.banco}</span>
                              </div>
                              <div className="flex items-center gap-4">
                                <p className="text-sm text-japhub-gray-medium">
                                  <span className="font-semibold">Documento:</span> {transaction.documento}
                                </p>
                                <p className="text-xl font-bold text-success-600 flex items-center gap-1">
                                  <DollarSign className="w-5 h-5" />
                                  R$ {transaction.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </p>
                              </div>
                            </div>

                            <button
                              onClick={() => setSelectedResolvedTransaction(transaction)}
                              className="px-4 py-2 h-10 bg-success-600 hover:bg-success-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                            >
                              <Eye className="w-4 h-4" />
                              Ver Detalhes
                            </button>
                          </div>

                          {/* Info de Resolução */}
                          <div className="bg-white rounded-lg p-4 border border-success-200">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2 text-sm text-japhub-gray-medium">
                                  <CheckCircle2 className="w-4 h-4 text-success-600" />
                                  <span className="font-semibold">Resolvido por:</span>
                                  <span className="text-success-700 font-bold">{transaction.resolvidoPor}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-japhub-gray-medium">
                                  <Clock className="w-4 h-4" />
                                  {transaction.dataResolucao}
                                </div>
                              </div>
                              <div className="text-sm text-japhub-gray-medium">
                                <span className="font-semibold">{transaction.titulosAssociados.length}</span> {transaction.titulosAssociados.length === 1 ? 'título associado' : 'títulos associados'}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

          {/* Modal de Detalhes com Logs */}
          {selectedResolvedTransaction && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedResolvedTransaction(null)}>
              <div className="bg-white rounded-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark p-6 rounded-t-xl sticky top-0 z-10">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold">Relatório Completo - Transação #{selectedResolvedTransaction.id}</h2>
                      <p className="text-japhub-gray-medium mt-1">Logs de auditoria e histórico de ações</p>
                    </div>
                    <button
                      onClick={() => setSelectedResolvedTransaction(null)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* Informações da Transação */}
                  <div className="bg-info-50 rounded-xl border-2 border-info-200 p-5">
                    <h3 className="text-xl font-bold text-info-900 mb-4 flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Informações da Transação
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white rounded-lg p-3 border border-info-200">
                        <p className="text-sm text-japhub-gray-medium mb-1">ID</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedResolvedTransaction.id}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-info-200">
                        <p className="text-sm text-japhub-gray-medium mb-1">Data Boleto</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedResolvedTransaction.dataBoleto}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-info-200">
                        <p className="text-sm text-japhub-gray-medium mb-1">Documento</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedResolvedTransaction.documento}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-info-200">
                        <p className="text-sm text-japhub-gray-medium mb-1">Banco</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedResolvedTransaction.banco}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-info-200 md:col-span-2">
                        <p className="text-sm text-japhub-gray-medium mb-1">Valor</p>
                        <p className="text-xl font-bold text-success-600">R$ {selectedResolvedTransaction.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                      </div>
                      <div className="bg-white rounded-lg p-3 border border-info-200 md:col-span-2">
                        <p className="text-sm text-japhub-gray-medium mb-1">Data de Resolução</p>
                        <p className="text-sm font-bold text-japhub-black">{selectedResolvedTransaction.dataResolucao}</p>
                      </div>
                    </div>
                  </div>

                  {/* Títulos Associados */}
                  <div className="bg-japhub-gray-light rounded-xl border-2 border-japhub-gray-medium/15 p-5">
                    <h3 className="text-xl font-bold text-japhub-gray-dark mb-4 flex items-center gap-2">
                      <Building className="w-5 h-5" />
                      Títulos Associados ({selectedResolvedTransaction.titulosAssociados.length})
                    </h3>
                    <div className="space-y-3">
                      {selectedResolvedTransaction.titulosAssociados.map((titulo: any, idx: number) => (
                        <div key={idx} className="bg-white rounded-lg p-4 border border-japhub-gray-medium/15 flex items-center justify-between">
                          <div>
                            <p className="font-bold text-japhub-black">{titulo.nmTitulo}</p>
                            <p className="text-sm text-japhub-gray-medium">{titulo.cliente}</p>
                          </div>
                          <p className="text-xl font-bold text-success-600">
                            R$ {titulo.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Logs de Auditoria */}
                  <div className="bg-warning-50 rounded-xl border-2 border-warning-200 p-5">
                    <h3 className="text-xl font-bold text-warning-900 mb-4 flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Logs de Auditoria ({selectedResolvedTransaction.logs.length} ações)
                    </h3>
                    <div className="space-y-3">
                      {selectedResolvedTransaction.logs.map((log: any, idx: number) => (
                        <div key={idx} className="bg-white rounded-lg p-4 border-l-4 border-warning-400">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${
                                log.acao === 'Resolução' ? 'bg-success-100' :
                                log.acao === 'Edição' ? 'bg-info-100' :
                                'bg-japhub-gray-light'
                              }`}>
                                {log.acao === 'Resolução' ? (
                                  <CheckCircle2 className="w-5 h-5 text-success-600" />
                                ) : log.acao === 'Edição' ? (
                                  <Edit2 className="w-5 h-5 text-info-600" />
                                ) : (
                                  <Eye className="w-5 h-5 text-japhub-gray-medium" />
                                )}
                              </div>
                              <div>
                                <p className="font-bold text-japhub-black">{log.acao}</p>
                                <p className="text-sm text-japhub-gray-medium flex items-center gap-2 mt-1">
                                  <User className="w-4 h-4" />
                                  {log.usuario}
                                  <span className="text-japhub-gray-medium">•</span>
                                  <Clock className="w-4 h-4" />
                                  {log.data}
                                </p>
                              </div>
                            </div>
                          </div>
                          <p className="text-sm text-japhub-gray-medium ml-14">{log.detalhes}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="bg-japhub-gray-light border-t border-japhub-gray-light p-6 rounded-b-xl flex justify-end">
                  <button
                    onClick={() => setSelectedResolvedTransaction(null)}
                    className="px-6 py-3 h-10 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors font-medium"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {view === 'main' && (
        <>
          <div
            onClick={() => setShowUnidentifiedModal(true)}
            className="bg-error-50 rounded-xl border-2 border-error-200 p-6 text-center duration-200 transition-all cursor-pointer group"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-error-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <HelpCircle className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-xl font-semibold text-japhub-black mb-2">Não Identificados</h3>
            <p className="text-japhub-gray-medium text-sm">
              Gerencie pagamentos e transações não identificadas no sistema.
            </p>
          </div>

          {/* Modal Não Identificados */}
          {showUnidentifiedModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowUnidentifiedModal(false)}>
              <div className="bg-white rounded-xl max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
                <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark p-6 rounded-t-xl">
                  <h2 className="text-2xl font-semibold">Não Identificados</h2>
                  <p className="text-japhub-gray-medium mt-1">Escolha uma opção para visualizar</p>
                </div>
                <div className="p-6">
                  {/* Dois Botões Grandes para Escolha */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Botão Pendentes */}
                    <button
                      type="button"
                      onClick={() => {
                        setShowUnidentifiedModal(false);
                        onNavigatePending();
                      }}
                      className="bg-white border-2 border-warning-300 rounded-xl p-6 duration-200 transition-all group"
                    >
                      <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-warning-500 flex items-center justify-center group-hover:bg-warning-600 transition-colors">
                        <AlertTriangle className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-xl font-semibold text-japhub-black mb-2">Pendentes</h3>
                      <p className="text-japhub-gray-medium text-sm mb-4">Transações aguardando identificação</p>
                      <div className="text-xl font-bold text-warning-600">{unidentifiedListCounts.pending}</div>
                      <p className="text-sm text-japhub-gray-medium mt-1">transações</p>
                    </button>

                    {/* Botão Resolvidos */}
                    <button
                      type="button"
                      onClick={() => {
                        setShowUnidentifiedModal(false);
                        onNavigateResolved();
                      }}
                      className="bg-white border-2 border-success-300 rounded-xl p-6 duration-200 transition-all group"
                    >
                      <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-success-500 flex items-center justify-center group-hover:bg-success-600 transition-colors">
                        <CheckSquare className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-xl font-semibold text-japhub-black mb-2">Resolvidos</h3>
                      <p className="text-japhub-gray-medium text-sm mb-4">Transações já identificadas</p>
                      <div className="text-xl font-bold text-success-600">{unidentifiedListCounts.resolved}</div>
                      <p className="text-sm text-japhub-gray-medium mt-1">transações</p>
                    </button>
                  </div>

                  {/* Botão Fechar */}
                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => setShowUnidentifiedModal(false)}
                      className="px-6 py-2 h-10 bg-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light font-medium transition-colors"
                    >
                      Fechar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
