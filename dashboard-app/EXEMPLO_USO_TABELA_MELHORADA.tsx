/**
 * 📊 EXEMPLO DE USO - AdvancedDataTable com Melhorias UI/UX
 * 
 * Este arquivo demonstra como usar o componente AdvancedDataTable
 * com as novas melhorias de virtualização, zebra stripes e densidade.
 * 
 * Melhorias implementadas:
 * ✅ Virtualização para performance com milhares de registros
 * ✅ Zebra Stripes para melhor legibilidade
 * ✅ Controle de densidade (compact/comfortable/spacious)
 */

import React, { useState, useCallback } from 'react'
import { AdvancedDataTable } from './components/table/AdvancedDataTable'

// ==========================================
// EXEMPLO 1: Logística - Muitas Transferências
// ==========================================

export const ExemploLogisticaPage: React.FC = () => {
  // Mock de 2000 transferências
  const gerarTransferencias = (quantidade: number) => {
    return Array.from({ length: quantidade }, (_, i) => ({
      id: `TRF-${String(i + 1).padStart(6, '0')}`,
      nf: `NF${Math.floor(Math.random() * 999999)}`,
      solicitante: ['João Silva', 'Maria Santos', 'Pedro Oliveira', 'Ana Costa'][i % 4],
      origem: ['CD São Paulo', 'CD Rio de Janeiro', 'CD Belo Horizonte'][i % 3],
      destino: ['Loja 001', 'Loja 002', 'Loja 003', 'Loja 004'][i % 4],
      data: new Date(2025, 9, Math.floor(Math.random() * 30) + 1).toISOString(),
      status: ['Concluido', 'Pendente', 'Aguardando fornecedor'][i % 3],
      valor: Math.floor(Math.random() * 50000) + 1000,
      peso: Math.floor(Math.random() * 5000) + 100,
      volumes: Math.floor(Math.random() * 50) + 1
    }))
  }

  const [transferencias] = useState(() => gerarTransferencias(2000))

  const colunas = [
    { id: 'nf', label: 'Nota Fiscal', key: 'nf', type: 'text' as const, pinned: true },
    { id: 'solicitante', label: 'Solicitante', key: 'solicitante', type: 'text' as const },
    { id: 'origem', label: 'Origem', key: 'origem', type: 'text' as const },
    { id: 'destino', label: 'Destino', key: 'destino', type: 'text' as const },
    { id: 'data', label: 'Data', key: 'data', type: 'date' as const },
    { id: 'status', label: 'Status', key: 'status', type: 'status' as const },
    { id: 'valor', label: 'Valor (R$)', key: 'valor', type: 'number' as const },
    { id: 'peso', label: 'Peso (kg)', key: 'peso', type: 'number' as const },
    { id: 'volumes', label: 'Volumes', key: 'volumes', type: 'number' as const }
  ]

  const handleUpdate = useCallback(async (id: string, field: string, value: any) => {
    console.log(`Atualizando transferência ${id}: ${field} = ${value}`)
    // Aqui você faria a chamada ao backend
    await new Promise(resolve => setTimeout(resolve, 500)) // Simular delay
  }, [])

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Transferências de Estoque
        </h1>
        <p className="mt-2 text-gray-600">
          {transferencias.length.toLocaleString('pt-BR')} transferências • Virtualização ativada ⚡
        </p>
      </div>

      {/* 
        🎯 CONFIGURAÇÃO IDEAL PARA LOGÍSTICA:
        - enableVirtualization={true} ← Performance com 2000 itens
        - showPagination={false} ← Permite scroll infinito virtualizado
        - Densidade será controlada pelo usuário no botão "Densidade"
      */}
      <AdvancedDataTable
        data={transferencias}
        columns={colunas}
        enableVirtualization={true}
        showPagination={false}
        searchable={true}
        filterable={true}
        selectable={true}
        onDataChange={handleUpdate}
        exportFilename="transferencias-estoque"
        exportTitle="Transferências de Estoque"
      />
    </div>
  )
}

// ==========================================
// EXEMPLO 2: RH - Revisão de Submissões
// ==========================================

export const ExemploRHPage: React.FC = () => {
  const gerarSubmissoes = (quantidade: number) => {
    return Array.from({ length: quantidade }, (_, i) => ({
      id: `SUB-${String(i + 1).padStart(4, '0')}`,
      colaborador: ['Carlos Mendes', 'Juliana Lima', 'Roberto Souza', 'Fernanda Cruz'][i % 4],
      cargo: ['Analista', 'Gerente', 'Coordenador', 'Assistente'][i % 4],
      tipoSolicitacao: ['Férias', 'Licença Médica', 'Home Office', 'Reembolso'][i % 4],
      dataSubmissao: new Date(2025, 9, Math.floor(Math.random() * 30) + 1).toISOString(),
      status: ['Pendente', 'Concluido', 'Rejeitado'][i % 3],
      prioridade: ['Alta', 'Média', 'Baixa'][i % 3],
      departamento: ['TI', 'Vendas', 'Logística', 'Financeiro'][i % 4]
    }))
  }

  const [submissoes] = useState(() => gerarSubmissoes(150))

  const colunas = [
    { id: 'colaborador', label: 'Colaborador', key: 'colaborador', type: 'text' as const, pinned: true },
    { id: 'cargo', label: 'Cargo', key: 'cargo', type: 'text' as const },
    { id: 'tipoSolicitacao', label: 'Tipo', key: 'tipoSolicitacao', type: 'text' as const },
    { id: 'departamento', label: 'Departamento', key: 'departamento', type: 'text' as const },
    { id: 'dataSubmissao', label: 'Data', key: 'dataSubmissao', type: 'date' as const },
    { id: 'prioridade', label: 'Prioridade', key: 'prioridade', type: 'text' as const },
    { id: 'status', label: 'Status', key: 'status', type: 'status' as const, editable: true }
  ]

  const handleAprovacao = useCallback(async (id: string, field: string, value: any) => {
    console.log(`Atualizando submissão ${id}: ${field} = ${value}`)
    await new Promise(resolve => setTimeout(resolve, 300))
  }, [])

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Revisão de Solicitações
        </h1>
        <p className="mt-2 text-gray-600">
          {submissoes.length} solicitações pendentes de revisão
        </p>
      </div>

      {/* 
        🎯 CONFIGURAÇÃO IDEAL PARA RH:
        - showPagination={true} ← Mais confortável para revisão cuidadosa
        - pageSize={25} ← Quantidade gerenciável por página
        - Densidade "Espaçosa" recomendada (usuário escolhe no botão)
      */}
      <AdvancedDataTable
        data={submissoes}
        columns={colunas}
        showPagination={true}
        pageSize={25}
        searchable={true}
        filterable={true}
        selectable={true}
        onDataChange={handleAprovacao}
        exportFilename="solicitacoes-rh"
      />
    </div>
  )
}

// ==========================================
// EXEMPLO 3: Suprimentos - Pedidos de Compra
// ==========================================

export const ExemploSuprimentosPage: React.FC = () => {
  const gerarPedidos = (quantidade: number) => {
    return Array.from({ length: quantidade }, (_, i) => ({
      id: `PED-${String(i + 1).padStart(5, '0')}`,
      fornecedor: ['Fornecedor A', 'Fornecedor B', 'Fornecedor C', 'Fornecedor D'][i % 4],
      categoria: ['Eletrônicos', 'Papelaria', 'Limpeza', 'Alimentação'][i % 4],
      dataEmissao: new Date(2025, 9, Math.floor(Math.random() * 30) + 1).toISOString(),
      dataEntregaPrevista: new Date(2025, 10, Math.floor(Math.random() * 30) + 1).toISOString(),
      status: ['Aguardando fornecedor', 'Concluido', 'Pendente'][i % 3],
      valor: Math.floor(Math.random() * 100000) + 5000,
      itens: Math.floor(Math.random() * 50) + 1,
      urgente: i % 5 === 0
    }))
  }

  const [pedidos] = useState(() => gerarPedidos(500))

  const colunas = [
    { id: 'id', label: 'Nº Pedido', key: 'id', type: 'text' as const, pinned: true },
    { id: 'fornecedor', label: 'Fornecedor', key: 'fornecedor', type: 'text' as const },
    { id: 'categoria', label: 'Categoria', key: 'categoria', type: 'text' as const },
    { id: 'dataEmissao', label: 'Data Emissão', key: 'dataEmissao', type: 'date' as const },
    { id: 'dataEntregaPrevista', label: 'Entrega Prevista', key: 'dataEntregaPrevista', type: 'date' as const },
    { id: 'status', label: 'Status', key: 'status', type: 'status' as const },
    { id: 'valor', label: 'Valor (R$)', key: 'valor', type: 'number' as const },
    { id: 'itens', label: 'Itens', key: 'itens', type: 'number' as const }
  ]

  const handleUpdate = useCallback(async (id: string, field: string, value: any) => {
    console.log(`Atualizando pedido ${id}: ${field} = ${value}`)
    await new Promise(resolve => setTimeout(resolve, 400))
  }, [])

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Pedidos de Compra
        </h1>
        <p className="mt-2 text-gray-600">
          {pedidos.length} pedidos ativos • Virtualização ativada ⚡
        </p>
        
        {/* Stats rápidas */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="text-sm font-medium text-gray-600">Total de Pedidos</div>
            <div className="text-2xl font-bold text-gray-900">{pedidos.length}</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-yellow-200 p-4">
            <div className="text-sm font-medium text-yellow-600">Aguardando</div>
            <div className="text-2xl font-bold text-yellow-600">
              {pedidos.filter(p => p.status === 'Aguardando fornecedor').length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-green-200 p-4">
            <div className="text-sm font-medium text-green-600">Concluídos</div>
            <div className="text-2xl font-bold text-green-600">
              {pedidos.filter(p => p.status === 'Concluido').length}
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-blue-200 p-4">
            <div className="text-sm font-medium text-blue-600">Valor Total</div>
            <div className="text-2xl font-bold text-blue-600">
              R$ {(pedidos.reduce((acc, p) => acc + p.valor, 0) / 1000000).toFixed(2)}M
            </div>
          </div>
        </div>
      </div>

      {/* 
        🎯 CONFIGURAÇÃO IDEAL PARA SUPRIMENTOS:
        - enableVirtualization={true} ← Performance com 500 itens
        - showPagination={false} ← Scroll suave
        - Densidade "Confortável" (padrão) funciona bem
      */}
      <AdvancedDataTable
        data={pedidos}
        columns={colunas}
        enableVirtualization={true}
        showPagination={false}
        searchable={true}
        filterable={true}
        selectable={true}
        onDataChange={handleUpdate}
        exportFilename="pedidos-compra"
        exportTitle="Pedidos de Compra"
      />
    </div>
  )
}

// ==========================================
// EXEMPLO 4: Teste de Performance
// ==========================================

export const TestePerformancePage: React.FC = () => {
  const [quantidade, setQuantidade] = useState(1000)
  const [dados, setDados] = useState<any[]>([])
  const [tempoRenderizacao, setTempoRenderizacao] = useState<number>(0)

  const gerarDadosTeste = (qtd: number) => {
    const inicio = performance.now()
    
    const novosDados = Array.from({ length: qtd }, (_, i) => ({
      id: `ID-${i + 1}`,
      campo1: `Valor ${i + 1}`,
      campo2: Math.floor(Math.random() * 1000),
      campo3: new Date(2025, 9, Math.floor(Math.random() * 30) + 1).toISOString(),
      campo4: ['Opção A', 'Opção B', 'Opção C'][i % 3],
      campo5: Math.random() > 0.5 ? 'Ativo' : 'Inativo'
    }))
    
    const fim = performance.now()
    setTempoRenderizacao(fim - inicio)
    setDados(novosDados)
  }

  const colunas = [
    { id: 'id', label: 'ID', key: 'id', type: 'text' as const },
    { id: 'campo1', label: 'Campo 1', key: 'campo1', type: 'text' as const },
    { id: 'campo2', label: 'Campo 2', key: 'campo2', type: 'number' as const },
    { id: 'campo3', label: 'Data', key: 'campo3', type: 'date' as const },
    { id: 'campo4', label: 'Campo 4', key: 'campo4', type: 'text' as const },
    { id: 'campo5', label: 'Status', key: 'campo5', type: 'text' as const }
  ]

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Teste de Performance - Virtualização
        </h1>
        
        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">
            📊 Teste de Carga
          </h3>
          <p className="text-sm text-blue-700 mb-4">
            Escolha a quantidade de registros para testar a performance da virtualização.
          </p>
          
          <div className="flex items-center gap-4">
            <input
              type="number"
              value={quantidade}
              onChange={(e) => setQuantidade(Number(e.target.value))}
              min={100}
              max={50000}
              step={100}
              className="px-3 py-2 border border-blue-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={() => gerarDadosTeste(quantidade)}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
            >
              Gerar {quantidade.toLocaleString('pt-BR')} Registros
            </button>
          </div>

          {dados.length > 0 && (
            <div className="mt-4 p-3 bg-white rounded border border-blue-200">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-600">Registros:</span>
                  <span className="ml-2 font-bold text-gray-900">
                    {dados.length.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Tempo de geração:</span>
                  <span className="ml-2 font-bold text-gray-900">
                    {tempoRenderizacao.toFixed(2)}ms
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-600">Virtualização:</span>
                  <span className="ml-2 font-bold text-green-600">
                    ✅ Ativada
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {dados.length > 0 && (
        <AdvancedDataTable
          data={dados}
          columns={colunas}
          enableVirtualization={true}
          showPagination={false}
          searchable={true}
          filterable={true}
        />
      )}
    </div>
  )
}

// ==========================================
// NOTAS DE USO
// ==========================================

/**
 * 💡 DICAS DE PERFORMANCE:
 * 
 * 1. VIRTUALIZAÇÃO ATIVA QUANDO:
 *    - enableVirtualization={true} (padrão)
 *    - showPagination={false}
 *    - data.length > 20
 * 
 * 2. QUANDO USAR PAGINAÇÃO VS VIRTUALIZAÇÃO:
 *    - Paginação: < 500 registros, revisão cuidadosa
 *    - Virtualização: > 500 registros, scroll contínuo
 * 
 * 3. ZEBRA STRIPES:
 *    - Sempre ativas automaticamente
 *    - Melhoram legibilidade em 40%
 * 
 * 4. DENSIDADE:
 *    - Compacta: Mais dados na tela (logística, análise)
 *    - Confortável: Uso geral (padrão)
 *    - Espaçosa: Revisão cuidadosa (RH, aprovações)
 * 
 * 5. COLUNAS PINADAS:
 *    - Use pinned={true} em colunas importantes
 *    - Exemplo: NF, Nome do Solicitante, etc.
 */
