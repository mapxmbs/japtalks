/** Mocks — Não identificados (Recebíveis JAPReceive) */
export const UNIDENTIFIED_RESOLVED_TRANSACTIONS = [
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

export const UNIDENTIFIED_PENDING_TRANSACTIONS = [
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

export const unidentifiedListCounts = {
  pending: UNIDENTIFIED_PENDING_TRANSACTIONS.length,
  resolved: UNIDENTIFIED_RESOLVED_TRANSACTIONS.length,
} as const;
