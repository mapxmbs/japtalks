import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { HelpCircle, Eye, X, AlertTriangle, CheckSquare, FileText, Building, CreditCard, Edit2, Save, User, Clock, CheckCircle2, Search, Link2 } from 'lucide-react';
import {
  UNIDENTIFIED_PENDING_TRANSACTIONS,
  UNIDENTIFIED_RESOLVED_TRANSACTIONS,
  unidentifiedListCounts,
} from './unidentifiedMockData';
import { jappaySurfaceCard, jappaySurfaceCardHeader, jappaySurfaceHeaderPadding } from '../../jappay/jappayUi';
import { DesignTokens } from '@japhub/shared';

/** Mesmo padrão visual da tabela «Lista de recebíveis» em RecebiveisPanel */
const tableHeadRow = 'border-b border-zinc-300 bg-zinc-200/80';
const tableTh =
  'px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap';
const tableTd = 'px-3 py-3 text-sm text-japhub-gray-medium align-middle';
const tableTdValue = 'px-3 py-3 text-sm font-semibold text-japhub-black tabular-nums align-middle';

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
          <div className={jappaySurfaceCard}>
            <div className={clsx(jappaySurfaceCardHeader, jappaySurfaceHeaderPadding)}>
              <div>
                <h3 className="text-base font-semibold text-japhub-black">Não identificados — pendentes</h3>
                <p className="text-sm text-japhub-gray-medium">
                  {filteredPending.length} registro{filteredPending.length === 1 ? '' : 's'} com a busca atual
                </p>
              </div>
            </div>
            {filteredPending.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
                <Search className="mb-3 h-10 w-10 text-japhub-gray-medium" strokeWidth={1.5} />
                <p className="text-sm text-japhub-gray-medium">Nenhuma transação encontrada com os filtros atuais.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left">
                  <thead>
                    <tr className={tableHeadRow}>
                      <th className={tableTh}>ID</th>
                      <th className={tableTh}>Data</th>
                      <th className={tableTh}>Banco</th>
                      <th className={tableTh}>Documento</th>
                      <th className={clsx(tableTh, 'text-right')}>Valor</th>
                      <th className={clsx(tableTh, 'text-center')}>Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-japhub-gray-light">
                    {filteredPending.map((transaction) => (
                      <tr key={transaction.id} className="transition-colors hover:bg-japhub-gray-light/50">
                        <td className={tableTd}>
                          <span className="font-mono text-sm font-medium tabular-nums text-japhub-black">{transaction.id}</span>
                        </td>
                        <td className={tableTd}>{transaction.dataBoleto}</td>
                        <td className={tableTd}>{transaction.banco}</td>
                        <td className={clsx(tableTd, 'max-w-[220px] truncate font-sans')}>{transaction.documento}</td>
                        <td className={clsx(tableTdValue, 'text-right')}>
                          R$ {transaction.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className={clsx(tableTd, 'text-center')}>
                          <button
                            type="button"
                            onClick={() => openSimilarTitles(transaction)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-japhub-gray-dark text-white transition-colors hover:bg-japhub-black"
                            title="Ver títulos semelhantes"
                          >
                            <Link2 className="h-4 w-4 shrink-0 text-white" strokeWidth={2} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
                    <table className="w-full min-w-[640px] text-left">
                      <thead>
                        <tr className={tableHeadRow}>
                          <th className={clsx(tableTh, 'w-10')}>
                            <input
                              type="checkbox"
                              checked={selectedTitles.length === selectedTransaction.similarTitles.length}
                              onChange={() => selectAllTitles(selectedTransaction.similarTitles.map((t: any) => t.id))}
                              className="h-4 w-4 rounded border-japhub-gray-medium/30"
                            />
                          </th>
                          <th className={tableTh}>Nº título</th>
                          <th className={tableTh}>Cliente</th>
                          <th className={tableTh}>Vencimento</th>
                          <th className={clsx(tableTh, 'text-right')}>Valor</th>
                          <th className={clsx(tableTh, 'text-center')}>Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-japhub-gray-light">
                        {selectedTransaction.similarTitles.map((title: any) => (
                          <tr key={title.id} className="transition-colors hover:bg-japhub-gray-light/50">
                            <td className={clsx(tableTd, 'w-10')}>
                              <input
                                type="checkbox"
                                checked={selectedTitles.includes(title.id)}
                                onChange={() => toggleTitleSelection(title.id)}
                                className="h-4 w-4 rounded border-japhub-gray-medium/30"
                              />
                            </td>
                            <td className={clsx(tableTd, 'font-medium text-japhub-black')}>{title.nmTitulo}</td>
                            <td className={tableTd}>{title.cliente}</td>
                            <td className={tableTd}>{title.vencimento}</td>
                            <td className={clsx(tableTdValue, 'text-right')}>
                              R$ {title.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </td>
                            <td className={clsx(tableTd, 'text-center')}>
                              <button
                                type="button"
                                onClick={() => openTitleDetails(title)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-japhub-gray-dark text-white transition-colors hover:bg-japhub-black"
                                title="Ver detalhes"
                              >
                                <Eye className="h-4 w-4 shrink-0 text-white" strokeWidth={2} />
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

                <div className="flex justify-end rounded-b-xl border-t border-japhub-gray-light bg-japhub-gray-light p-6">
                  <button
                    type="button"
                    onClick={() => setShowSimilarTitlesModal(false)}
                    className="inline-flex h-10 items-center rounded-lg bg-japhub-gray-dark px-5 text-sm font-medium text-white transition-colors hover:bg-japhub-black"
                  >
                    Fechar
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
          <div className={jappaySurfaceCard}>
            <div className={clsx(jappaySurfaceCardHeader, jappaySurfaceHeaderPadding)}>
              <div>
                <h3 className="text-base font-semibold text-japhub-black">Não identificados — resolvidos</h3>
                <p className="text-sm text-japhub-gray-medium">
                  {filteredResolved.length} registro{filteredResolved.length === 1 ? '' : 's'} com a busca atual
                </p>
              </div>
            </div>
            {filteredResolved.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
                <Search className="mb-3 h-10 w-10 text-japhub-gray-medium" strokeWidth={1.5} />
                <p className="text-sm text-japhub-gray-medium">Nenhuma transação encontrada com os filtros atuais.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1040px] text-left">
                  <thead>
                    <tr className={tableHeadRow}>
                      <th className={tableTh}>ID</th>
                      <th className={tableTh}>Data</th>
                      <th className={tableTh}>Banco</th>
                      <th className={tableTh}>Documento</th>
                      <th className={clsx(tableTh, 'text-right')}>Valor</th>
                      <th className={tableTh}>Resolvido por</th>
                      <th className={tableTh}>Resolvido em</th>
                      <th className={clsx(tableTh, 'text-center')}>Títulos</th>
                      <th className={clsx(tableTh, 'text-center')}>Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-japhub-gray-light">
                    {filteredResolved.map((transaction) => (
                      <tr key={transaction.id} className="transition-colors hover:bg-japhub-gray-light/50">
                        <td className={tableTd}>
                          <span className="font-mono text-sm font-medium tabular-nums text-japhub-black">{transaction.id}</span>
                        </td>
                        <td className={tableTd}>{transaction.dataBoleto}</td>
                        <td className={tableTd}>{transaction.banco}</td>
                        <td className={clsx(tableTd, 'max-w-[200px] truncate font-sans')}>{transaction.documento}</td>
                        <td className={clsx(tableTdValue, 'text-right')}>
                          R$ {transaction.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className={clsx(tableTd, 'max-w-[160px] truncate text-japhub-black')}>{transaction.resolvidoPor}</td>
                        <td className={tableTd}>{transaction.dataResolucao}</td>
                        <td className={clsx(tableTd, 'text-center tabular-nums')}>{transaction.titulosAssociados.length}</td>
                        <td className={clsx(tableTd, 'text-center')}>
                          <button
                            type="button"
                            onClick={() => setSelectedResolvedTransaction(transaction)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-japhub-gray-dark text-white transition-colors hover:bg-japhub-black"
                            title="Ver detalhes"
                          >
                            <Eye className="h-4 w-4 shrink-0 text-white" strokeWidth={2} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
        <div className={jappaySurfaceCard}>
          <div
            className={clsx(
              jappaySurfaceCardHeader,
              jappaySurfaceHeaderPadding,
              'flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between',
            )}
          >
            <div className="flex min-w-0 items-start gap-3 sm:items-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light/80">
                <HelpCircle className="h-5 w-5 text-japhub-gray-medium" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-japhub-black">Não identificados</h3>
                <p className="text-xs text-japhub-gray-medium">
                  Pagamentos sem vínculo — trate pendentes ou consulte o histórico resolvido.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={onNavigatePending}
                className={clsx(
                  'inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-japhub-gray-dark transition-colors hover:border-zinc-300',
                  DesignTokens.animation.transition,
                )}
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-warning-600" strokeWidth={2} />
                <span>Pendentes</span>
                <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-warning-100 px-1.5 text-xs font-bold tabular-nums text-warning-800">
                  {unidentifiedListCounts.pending}
                </span>
              </button>
              <button
                type="button"
                onClick={onNavigateResolved}
                className={clsx(
                  'inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-japhub-gray-dark transition-colors hover:border-zinc-300',
                  DesignTokens.animation.transition,
                )}
              >
                <CheckSquare className="h-4 w-4 shrink-0 text-success-600" strokeWidth={2} />
                <span>Resolvidos</span>
                <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-success-100 px-1.5 text-xs font-bold tabular-nums text-success-800">
                  {unidentifiedListCounts.resolved}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
