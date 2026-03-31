import { useState } from 'react';
import { HelpCircle, ArrowLeft, Eye, X, AlertTriangle, CheckSquare, FileText, Building, CreditCard, Edit2, Save, User, Clock, CheckCircle2, Calendar, DollarSign, Search, Filter } from 'lucide-react';

export function UnidentifiedCard() {
  const [showUnidentifiedModal, setShowUnidentifiedModal] = useState(false);
  const [showUnidentifiedPending, setShowUnidentifiedPending] = useState(false);
  const [showUnidentifiedResolved, setShowUnidentifiedResolved] = useState(false);
  const [showSimilarTitlesModal, setShowSimilarTitlesModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [selectedTitles, setSelectedTitles] = useState<number[]>([]);
  const [showTitleDetailsModal, setShowTitleDetailsModal] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState<any>(null);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editedPhone, setEditedPhone] = useState('');
  const [editedEmail, setEditedEmail] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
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
    console.log('Salvando alterações:', { telefone: editedPhone, email: editedEmail });
    setIsEditingContact(false);
  };

  // Mock de transações resolvidas com logs de auditoria
  const resolvedTransactions = [
    {
      id: 1229,
      dataBoleto: '20/02/2026',
      documento: '34.567.890/0001-12',
      banco: 'Bradesco',
      valor: 18500,
      dataResolucao: '22/02/2026 14:35',
      resolvidoPor: 'Carlos Silva',
      titulosAssociados: [
        { nmTitulo: '2890/1', valor: 9250, cliente: 'Empresa Delta LTDA' },
        { nmTitulo: '2890/2', valor: 9250, cliente: 'Empresa Delta LTDA' },
      ],
      logs: [
        { acao: 'Visualização', usuario: 'Maria Santos', data: '20/02/2026 09:15', detalhes: 'Abriu a transação para análise' },
        { acao: 'Visualização', usuario: 'Carlos Silva', data: '22/02/2026 10:20', detalhes: 'Revisou os títulos semelhantes' },
        { acao: 'Edição', usuario: 'Carlos Silva', data: '22/02/2026 14:30', detalhes: 'Atualizou telefone de contato' },
        { acao: 'Resolução', usuario: 'Carlos Silva', data: '22/02/2026 14:35', detalhes: 'Associou 2 títulos à transação' },
      ]
    },
    {
      id: 1228,
      dataBoleto: '18/02/2026',
      documento: '56.789.012/0001-34',
      banco: 'Itaú',
      valor: 12300,
      dataResolucao: '21/02/2026 16:48',
      resolvidoPor: 'Ana Paula',
      titulosAssociados: [
        { nmTitulo: '2775/1', valor: 12300, cliente: 'Transportes Sigma S.A.' },
      ],
      logs: [
        { acao: 'Visualização', usuario: 'Ana Paula', data: '19/02/2026 11:05', detalhes: 'Primeira análise da transação' },
        { acao: 'Visualização', usuario: 'João Mendes', data: '20/02/2026 15:30', detalhes: 'Verificou dados do cliente' },
        { acao: 'Edição', usuario: 'Ana Paula', data: '21/02/2026 16:40', detalhes: 'Corrigiu e-mail de contato' },
        { acao: 'Resolução', usuario: 'Ana Paula', data: '21/02/2026 16:48', detalhes: 'Associou 1 título à transação' },
      ]
    },
    {
      id: 1225,
      dataBoleto: '15/02/2026',
      documento: '78.901.234/0001-56',
      banco: 'Santander',
      valor: 25600,
      dataResolucao: '19/02/2026 10:22',
      resolvidoPor: 'Maria Santos',
      titulosAssociados: [
        { nmTitulo: '2650/1', valor: 6400, cliente: 'Indústria Omega LTDA' },
        { nmTitulo: '2650/2', valor: 6400, cliente: 'Indústria Omega LTDA' },
        { nmTitulo: '2650/3', valor: 6400, cliente: 'Indústria Omega LTDA' },
        { nmTitulo: '2650/4', valor: 6400, cliente: 'Indústria Omega LTDA' },
      ],
      logs: [
        { acao: 'Visualização', usuario: 'Maria Santos', data: '16/02/2026 08:45', detalhes: 'Identificou múltiplos títulos' },
        { acao: 'Visualização', usuario: 'Carlos Silva', data: '17/02/2026 14:20', detalhes: 'Revisou associações sugeridas' },
        { acao: 'Edição', usuario: 'Maria Santos', data: '19/02/2026 10:15', detalhes: 'Atualizou telefone e e-mail' },
        { acao: 'Resolução', usuario: 'Maria Santos', data: '19/02/2026 10:22', detalhes: 'Associou 4 títulos à transação' },
      ]
    },
    {
      id: 1223,
      dataBoleto: '12/02/2026',
      documento: '89.012.345/0001-78',
      banco: 'Banco do Brasil',
      valor: 7800,
      dataResolucao: '17/02/2026 13:55',
      resolvidoPor: 'João Mendes',
      titulosAssociados: [
        { nmTitulo: '2540/1', valor: 7800, cliente: 'Comércio Theta EIRELI' },
      ],
      logs: [
        { acao: 'Visualização', usuario: 'João Mendes', data: '13/02/2026 09:30', detalhes: 'Primeira verificação' },
        { acao: 'Visualização', usuario: 'João Mendes', data: '17/02/2026 13:45', detalhes: 'Confirmou dados do título' },
        { acao: 'Resolução', usuario: 'João Mendes', data: '17/02/2026 13:55', detalhes: 'Associou 1 título à transação' },
      ]
    },
    {
      id: 1220,
      dataBoleto: '10/02/2026',
      documento: '90.123.456/0001-90',
      banco: 'Caixa Econômica',
      valor: 16400,
      dataResolucao: '15/02/2026 11:18',
      resolvidoPor: 'Ana Paula',
      titulosAssociados: [
        { nmTitulo: '2420/1', valor: 8200, cliente: 'Distribuidora Kappa LTDA' },
        { nmTitulo: '2420/2', valor: 8200, cliente: 'Distribuidora Kappa LTDA' },
      ],
      logs: [
        { acao: 'Visualização', usuario: 'Carlos Silva', data: '11/02/2026 10:15', detalhes: 'Analisou transação' },
        { acao: 'Visualização', usuario: 'Ana Paula', data: '14/02/2026 16:30', detalhes: 'Revisou títulos disponíveis' },
        { acao: 'Edição', usuario: 'Ana Paula', data: '15/02/2026 11:10', detalhes: 'Atualizou dados de contato' },
        { acao: 'Resolução', usuario: 'Ana Paula', data: '15/02/2026 11:18', detalhes: 'Associou 2 títulos à transação' },
      ]
    },
  ];

  // Mock de dados de transações
  const pendingTransactions = [
    {
      id: 1235,
      dataBoleto: '05/03/2026',
      documento: '12.345.678/0001-90',
      banco: 'Itaú',
      valor: 15750,
      similarTitles: [
        { 
          id: 1, 
          nmTitulo: '3456/1', 
          valor: 7875, 
          vencimento: '05/03/2026', 
          cliente: 'Transportes ABC LTDA',
          telefone: '(11) 98765-4321',
          email: 'financeiro@transportesabc.com.br',
          doc: '12.345.678/0001-90',
          endereco: 'Rua das Flores, 123',
          bairro: 'Centro',
          cep: '01234-567'
        },
        { 
          id: 2, 
          nmTitulo: '3456/2', 
          valor: 7875, 
          vencimento: '05/03/2026', 
          cliente: 'Transportes ABC LTDA',
          telefone: '(11) 98765-4321',
          email: 'financeiro@transportesabc.com.br',
          doc: '12.345.678/0001-90',
          endereco: 'Rua das Flores, 123',
          bairro: 'Centro',
          cep: '01234-567'
        },
      ]
    },
    {
      id: 1236,
      dataBoleto: '04/03/2026',
      documento: '23.456.789/0001-01',
      banco: 'Bradesco',
      valor: 8250,
      similarTitles: [
        { 
          id: 3, 
          nmTitulo: '3457/1', 
          valor: 8250, 
          vencimento: '04/03/2026', 
          cliente: 'Comércio XYZ S.A.',
          telefone: '(21) 99876-5432',
          email: 'contato@comercioxyz.com',
          doc: '23.456.789/0001-01',
          endereco: 'Av. Principal, 456',
          bairro: 'Jardins',
          cep: '12345-678'
        },
      ]
    },
    {
      id: 1237,
      dataBoleto: '03/03/2026',
      documento: '34.567.890/0001-12',
      banco: 'Santander',
      valor: 22500,
      similarTitles: [
        { 
          id: 4, 
          nmTitulo: '3458/1', 
          valor: 7500, 
          vencimento: '03/03/2026', 
          cliente: 'Indústria Delta LTDA',
          telefone: '(31) 91234-5678',
          email: 'pagamentos@industriadelta.com.br',
          doc: '34.567.890/0001-12',
          endereco: 'Rua Industrial, 789',
          bairro: 'Distrito Industrial',
          cep: '23456-789'
        },
        { 
          id: 5, 
          nmTitulo: '3458/2', 
          valor: 7500, 
          vencimento: '03/03/2026', 
          cliente: 'Indústria Delta LTDA',
          telefone: '(31) 91234-5678',
          email: 'pagamentos@industriadelta.com.br',
          doc: '34.567.890/0001-12',
          endereco: 'Rua Industrial, 789',
          bairro: 'Distrito Industrial',
          cep: '23456-789'
        },
        { 
          id: 6, 
          nmTitulo: '3458/3', 
          valor: 7500, 
          vencimento: '03/03/2026', 
          cliente: 'Indústria Delta LTDA',
          telefone: '(31) 91234-5678',
          email: 'pagamentos@industriadelta.com.br',
          doc: '34.567.890/0001-12',
          endereco: 'Rua Industrial, 789',
          bairro: 'Distrito Industrial',
          cep: '23456-789'
        },
      ]
    },
    {
      id: 1238,
      dataBoleto: '02/03/2026',
      documento: '45.678.901/0001-23',
      banco: 'Banco do Brasil',
      valor: 12000,
      similarTitles: [
        { 
          id: 7, 
          nmTitulo: '3459/1', 
          valor: 6000, 
          vencimento: '02/03/2026', 
          cliente: 'Distribuidora Omega S.A.',
          telefone: '(41) 98765-1234',
          email: 'financeiro@omega.com',
          doc: '45.678.901/0001-23',
          endereco: 'Av. Comercial, 321',
          bairro: 'Centro Empresarial',
          cep: '34567-890'
        },
        { 
          id: 8, 
          nmTitulo: '3459/2', 
          valor: 6000, 
          vencimento: '02/03/2026', 
          cliente: 'Distribuidora Omega S.A.',
          telefone: '(41) 98765-1234',
          email: 'financeiro@omega.com',
          doc: '45.678.901/0001-23',
          endereco: 'Av. Comercial, 321',
          bairro: 'Centro Empresarial',
          cep: '34567-890'
        },
      ]
    },
    {
      id: 1239,
      dataBoleto: '01/03/2026',
      documento: '56.789.012/0001-34',
      banco: 'Caixa Econômica',
      valor: 9800,
      similarTitles: [
        { 
          id: 9, 
          nmTitulo: '3460/1', 
          valor: 9800, 
          vencimento: '01/03/2026', 
          cliente: 'Serviços Sigma EIRELI',
          telefone: '(51) 99123-4567',
          email: 'contato@servicos sigma.com.br',
          doc: '56.789.012/0001-34',
          endereco: 'Rua dos Serviços, 654',
          bairro: 'Zona Sul',
          cep: '45678-901'
        },
      ]
    },
    {
      id: 1240,
      dataBoleto: '28/02/2026',
      documento: '67.890.123/0001-45',
      banco: 'Itaú',
      valor: 18900,
      similarTitles: [
        { 
          id: 10, 
          nmTitulo: '3461/1', 
          valor: 6300, 
          vencimento: '28/02/2026', 
          cliente: 'Logística Beta LTDA',
          telefone: '(61) 98234-5678',
          email: 'financeiro@logisticabeta.com',
          doc: '67.890.123/0001-45',
          endereco: 'Rodovia BR-101, Km 45',
          bairro: 'Distrito Logístico',
          cep: '56789-012'
        },
        { 
          id: 11, 
          nmTitulo: '3461/2', 
          valor: 6300, 
          vencimento: '28/02/2026', 
          cliente: 'Logística Beta LTDA',
          telefone: '(61) 98234-5678',
          email: 'financeiro@logisticabeta.com',
          doc: '67.890.123/0001-45',
          endereco: 'Rodovia BR-101, Km 45',
          bairro: 'Distrito Logístico',
          cep: '56789-012'
        },
        { 
          id: 12, 
          nmTitulo: '3461/3', 
          valor: 6300, 
          vencimento: '28/02/2026', 
          cliente: 'Logística Beta LTDA',
          telefone: '(61) 98234-5678',
          email: 'financeiro@logisticabeta.com',
          doc: '67.890.123/0001-45',
          endereco: 'Rodovia BR-101, Km 45',
          bairro: 'Distrito Logístico',
          cep: '56789-012'
        },
      ]
    },
    {
      id: 1241,
      dataBoleto: '27/02/2026',
      documento: '78.901.234/0001-56',
      banco: 'Bradesco',
      valor: 14200,
      similarTitles: [
        { 
          id: 13, 
          nmTitulo: '3462/1', 
          valor: 7100, 
          vencimento: '27/02/2026', 
          cliente: 'Materiais Gamma S.A.',
          telefone: '(71) 99345-6789',
          email: 'cobranca@materiaisgamma.com.br',
          doc: '78.901.234/0001-56',
          endereco: 'Av. dos Materiais, 987',
          bairro: 'Polo Industrial',
          cep: '67890-123'
        },
        { 
          id: 14, 
          nmTitulo: '3462/2', 
          valor: 7100, 
          vencimento: '27/02/2026', 
          cliente: 'Materiais Gamma S.A.',
          telefone: '(71) 99345-6789',
          email: 'cobranca@materiaisgamma.com.br',
          doc: '78.901.234/0001-56',
          endereco: 'Av. dos Materiais, 987',
          bairro: 'Polo Industrial',
          cep: '67890-123'
        },
      ]
    },
    {
      id: 1242,
      dataBoleto: '26/02/2026',
      documento: '89.012.345/0001-67',
      banco: 'Santander',
      valor: 20500,
      similarTitles: [
        { 
          id: 15, 
          nmTitulo: '3463/1', 
          valor: 20500, 
          vencimento: '26/02/2026', 
          cliente: 'Equipamentos Theta LTDA',
          telefone: '(81) 98456-7890',
          email: 'financeiro@equipamentostheta.com',
          doc: '89.012.345/0001-67',
          endereco: 'Rua dos Equipamentos, 234',
          bairro: 'Setor Comercial',
          cep: '78901-234'
        },
      ]
    },
  ];

  const filteredResolved = resolvedTransactions.filter(trans => 
    trans.id.toString().includes(searchTerm) ||
    trans.documento.includes(searchTerm) ||
    trans.resolvidoPor.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      {/* Tela de Pendentes */}
      {showUnidentifiedPending && (
        <div className="bg-japhub-gray-light p-4 sm:p-6 lg:p-6">
          <div className="max-w-7xl mx-auto">
            <button
              onClick={() => setShowUnidentifiedPending(false)}
              className="flex items-center gap-2 text-japhub-gray-medium hover:text-japhub-black mb-4 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm font-medium">Voltar</span>
            </button>

            <div className="bg-white rounded-xl border border-japhub-gray-light overflow-hidden">
              {/* Header */}
              <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark px-6 py-5 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-semibold">Transações Pendentes</h2>
                  <p className="text-japhub-gray-medium mt-1">Aguardando identificação e vinculação</p>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-lg px-5 py-3">
                  <p className="text-sm text-japhub-gray-medium">Total Pendente</p>
                  <p className="text-xl font-bold">{pendingTransactions.length}</p>
                </div>
              </div>

              {/* Lista de Transações */}
              <div className="p-6 space-y-4">
                {pendingTransactions.map((transaction) => (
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
                        className="px-4 py-2 h-11 bg-error-600 hover:bg-error-700 text-white rounded-lg transition-colors"
                      >
                        Ver Títulos Semelhantes
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
                    className="px-6 py-3 h-11 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black font-semibold transition-colors flex items-center gap-2"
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
                          className="px-4 py-2 h-11 bg-success-600 hover:bg-success-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                        >
                          <Edit2 className="w-4 h-4" />
                          Editar
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={saveContactChanges}
                            className="px-4 py-2 h-11 bg-success-600 hover:bg-success-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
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
                            className="px-4 py-2 h-11 bg-japhub-gray-medium hover:bg-japhub-black text-white rounded-lg transition-colors text-sm font-medium"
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
                            className="w-full px-3 py-2 h-11 border border-success-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/15 text-sm"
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
                            className="w-full px-3 py-2 h-11 border border-success-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/15 text-sm"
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
                    className="px-6 py-3 h-11 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors font-medium"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tela de Resolvidos */}
      {showUnidentifiedResolved && (
        <>
          <div className="bg-japhub-gray-light p-4 sm:p-6 lg:p-6">
            <div className="max-w-7xl mx-auto">
              <button
                onClick={() => setShowUnidentifiedResolved(false)}
                className="flex items-center gap-2 text-japhub-gray-medium hover:text-japhub-black mb-4 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="text-sm font-medium">Voltar</span>
              </button>

              <div className="bg-white rounded-xl border border-japhub-gray-light overflow-hidden">
                {/* Header */}
                <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark px-6 py-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold">Transações Resolvidas</h2>
                      <p className="text-japhub-gray-medium mt-1">Relatórios e logs de auditoria completos</p>
                    </div>
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg px-6 py-3">
                      <p className="text-sm text-japhub-gray-medium">Total Resolvido</p>
                      <p className="text-xl font-bold">{resolvedTransactions.length}</p>
                    </div>
                  </div>

                  {/* Barra de Busca */}
                  <div className="mt-6 relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-japhub-gray-medium" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Buscar por ID, documento ou responsável..."
                      className="w-full pl-12 pr-4 py-3 h-11 rounded-lg border-2 border-white/30 bg-white/10 backdrop-blur-sm text-white placeholder-white/60 focus-visible:outline-none focus-visible:border-white/50 transition-all"
                    />
                  </div>
                </div>

                {/* Lista de Transações Resolvidas */}
                <div className="p-6">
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
                              className="px-4 py-2 h-11 bg-success-600 hover:bg-success-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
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
              </div>
            </div>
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
                    className="px-6 py-3 h-11 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors font-medium"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Tela principal com o card */}
      {!showUnidentifiedPending && !showUnidentifiedResolved && (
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
                      onClick={() => {
                        setShowUnidentifiedModal(false);
                        setShowUnidentifiedPending(true);
                      }}
                      className="bg-white border-2 border-warning-300 rounded-xl p-6 duration-200 transition-all group"
                    >
                      <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-warning-500 flex items-center justify-center group-hover:bg-warning-600 transition-colors">
                        <AlertTriangle className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-xl font-semibold text-japhub-black mb-2">Pendentes</h3>
                      <p className="text-japhub-gray-medium text-sm mb-4">Transações aguardando identificação</p>
                      <div className="text-xl font-bold text-warning-600">8</div>
                      <p className="text-sm text-japhub-gray-medium mt-1">transações</p>
                    </button>

                    {/* Botão Resolvidos */}
                    <button
                      onClick={() => {
                        setShowUnidentifiedModal(false);
                        setShowUnidentifiedResolved(true);
                      }}
                      className="bg-white border-2 border-success-300 rounded-xl p-6 duration-200 transition-all group"
                    >
                      <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-success-500 flex items-center justify-center group-hover:bg-success-600 transition-colors">
                        <CheckSquare className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-xl font-semibold text-japhub-black mb-2">Resolvidos</h3>
                      <p className="text-japhub-gray-medium text-sm mb-4">Transações já identificadas</p>
                      <div className="text-xl font-bold text-success-600">5</div>
                      <p className="text-sm text-japhub-gray-medium mt-1">transações</p>
                    </button>
                  </div>

                  {/* Botão Fechar */}
                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => setShowUnidentifiedModal(false)}
                      className="px-6 py-2 h-11 bg-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light font-medium transition-colors"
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
