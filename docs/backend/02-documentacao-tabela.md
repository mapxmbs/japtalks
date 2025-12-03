# Documentação da Funcionalidade: Tabela dos Formulários

## 1. Visão Geral

A funcionalidade de **Tabela dos Formulários** é um sistema avançado de visualização e manipulação de dados que permite aos usuários visualizar, editar, filtrar e exportar submissões de formulários em formato tabular. O sistema oferece uma interface rica com recursos como edição inline, redimensionamento de colunas, filtros avançados, exportação em múltiplos formatos e gerenciamento de colunas customizadas.

Do ponto de vista do usuário, esta funcionalidade permite:
- Visualizar todas as submissões de um formulário em formato de tabela
- Editar dados diretamente na tabela (inline editing)
- Aprovar/rejeitar submissões através da interface
- Adicionar, remover e reordenar colunas
- Filtrar e buscar dados
- Exportar dados em Excel, CSV, PDF ou JSON

Do ponto de vista do sistema, esta funcionalidade integra frontend (React), backend (Node.js/Express) e sistema de persistência, oferecendo uma experiência completa de gerenciamento de dados com auditoria, validações e controle de permissões.

## 2. Fluxo de Execução (End-to-End)

### 2.1 Carregamento Inicial da Tabela
1. **Usuário acessa a página** `frontend/src/pages/SubmissionsTable.tsx` através da rota `/submissions/table/:formId`
2. **Página carrega dados** chamando `formService.getForm(formId)` e `submissionsService.getFormSubmissions(formId)`
3. **Serviços fazem requisições** via `sharedApiClient` → `ApiClient` → Backend
4. **Backend processa** rotas `/api/forms/:id` e `/api/submissions?formId=:id`
5. **Dados são transformados** em formato de tabela com colunas dinâmicas baseadas no schema do formulário
6. **AdvancedDataTable** (`shared/components/table/AdvancedDataTable.tsx`) renderiza a interface com dados, colunas e funcionalidades

### 2.2 Edição de Dados (Inline Editing)
1. **Usuário clica em uma célula** editável na tabela
2. **AdvancedDataTable** (`shared/components/table/AdvancedDataTable.tsx`) ativa modo de edição com validação em tempo real
3. **Usuário modifica o valor** e pressiona Enter ou clica fora
4. **AdvancedDataTable chama callback** `onDataChange(id, field, value)` com **await** para aguardar conclusão
5. **Página SubmissionsTable** (`frontend/src/pages/SubmissionsTable.tsx`) processa a mudança identificando se é campo do formulário ou coluna customizada
6. **Serviço faz requisição** `submissionsService.updateSubmissionData()` ou `updateSubmission()` (linha 269 ou 275)
7. **Backend atualiza** dados via `PUT /api/submissions/:id`
8. **Auditoria é criada** automaticamente para rastrear mudanças
9. **Interface é atualizada** somente após salvamento bem-sucedido
10. **Dropdown fecha automaticamente** após sucesso (apenas para campos SELECT/STATUS)

### 2.3 Aprovação/Rejeição de Submissões
1. **Usuário altera status** na coluna de status (pending → approved/rejected)
2. **AdvancedDataTable identifica mudança** de status e chama `onDataChange` com **await** (linha 2507)
3. **Página SubmissionsTable chama serviço específico** `submissionsService.approveSubmission()` ou `rejectSubmission()` (linhas 234 ou 237)
4. **Serviço faz requisição** via `dashboardApi.approveSubmission()` (backend identifica o aprovador pelo token JWT)
5. **Backend processa** via `POST /api/submissions/:id/approve` ou `/reject`
6. **Permissões são verificadas** através do middleware `authenticateToken` e lista de aprovadores do formulário
7. **IDs são mapeados** para formato correto (`admin_001` → `1`) antes de verificar permissões
8. **Dados são atualizados** no array `mockSubmissions`
9. **Flag `statusChanged`** controla se deve recarregar dados (linha 245)
10. **Dropdown fecha** apenas após salvamento bem-sucedido
11. **Log de auditoria** é criado com detalhes da aprovação/rejeição

### 2.4 Gerenciamento de Colunas Customizadas
1. **Usuário adiciona nova coluna** através do modal de configurações do AdvancedDataTable
2. **AdvancedDataTable** (`shared/components/table/AdvancedDataTable.tsx`) chama callback `onColumnAdd`
3. **Página SubmissionsTable** (`frontend/src/pages/SubmissionsTable.tsx`) cria nova coluna com ID único e configurações
4. **Dados são persistidos** via `fetch` direto para `/api/forms/:formId/columns`
5. **Backend salva** no array `customColumns` com validações
6. **Interface é atualizada** com a nova coluna disponível

### 2.5 Exportação de Dados
1. **Usuário clica em exportar** e seleciona formato (Excel, CSV, PDF, JSON)
2. **ExportModal é aberto** com opções de formato
3. **Função `exportData` é chamada** com dados filtrados e colunas visíveis
4. **Utilitários específicos** (`exportToExcel`, `exportToCSV`, etc.) processam os dados
5. **Arquivo é gerado** client-side e baixado automaticamente

### 2.6 Sistema de Undo/Redo
1. **Usuário faz alterações** na tabela (edição, adição, remoção de linhas)
2. **Sistema salva estado** anterior no array `history`
3. **Usuário pressiona Ctrl+Z** para desfazer última ação
4. **Sistema restaura estado** anterior e atualiza interface
5. **Usuário pressiona Ctrl+Shift+Z** para refazer ação desfeita
6. **Sistema navega** pelo histórico de mudanças

### 2.7 Sistema de Cores Customizadas
1. **Usuário adiciona coluna** do tipo 'select' com opções
2. **Sistema abre modal** de configuração de cores
3. **Usuário define cores** para cada opção (background, text, border)
4. **Cores são aplicadas** visualmente nas células da tabela
5. **Configurações são salvas** via API para persistência
6. **Cores são mantidas** entre sessões do usuário

### 2.8 Sistema de Atalhos de Teclado
1. **Usuário pressiona atalho** específico (ex: Ctrl+Z)
2. **Sistema detecta combinação** de teclas
3. **Ação correspondente** é executada automaticamente
4. **Feedback visual** é fornecido ao usuário
5. **Histórico de ações** é mantido para auditoria

### 2.9 Context Menu e Ações Rápidas
1. **Usuário clica botão direito** em linha da tabela
2. **Menu de contexto** é exibido com opções disponíveis
3. **Usuário seleciona ação** (duplicar, mover, deletar)
4. **Sistema executa ação** imediatamente
5. **Feedback de confirmação** é mostrado ao usuário

### 2.10 Sistema de Densidade da Tabela
1. **Usuário acessa menu** de configurações da tabela
2. **Seleciona densidade** desejada (compact, comfortable, spacious)
3. **Sistema aplica classes CSS** correspondentes
4. **Interface é redimensionada** automaticamente
5. **Preferência é salva** para próximas sessões

## 3. Detalhamento dos Componentes

### 3.0 Arquitetura dos Componentes

**⚠️ IMPORTANTE: Mapa de Componentes Ativos**

```
Sistema de Tabelas de Formulários
├── 📄 PÁGINA PRINCIPAL
│   └── frontend/src/pages/SubmissionsTable.tsx
│       ├── Rota: /submissions/table/:formId
│       ├── Função: Página completa com header, navegação e tabela
│       └── Usa: AdvancedDataTable do pacote @japhub/shared
│
├── 🧩 COMPONENTE PRINCIPAL
│   └── shared/components/table/AdvancedDataTable.tsx
│       ├── Função: Componente reutilizável de tabela empresarial
│       ├── Funcionalidades: Edição inline, colunas customizadas, undo/redo, etc.
│       └── Usado por: Página SubmissionsTable
│
├── 🔧 SERVIÇOS
│   ├── frontend/src/services/submissionsService.ts
│   ├── frontend/src/services/formService.ts
│   └── shared/services/ApiClient.ts
│
└── 🗑️ COMPONENTE LEGADO (NÃO UTILIZADO)
    └── frontend/src/components/submissions/SubmissionsTable.tsx
        ├── Status: ÓRFÃO - não é importado em lugar nenhum
        ├── Função: Componente básico de tabela (versão antiga)
        └── Ação: Pode ser removido
```

**🚨 ATENÇÃO: Evitando Confusão**

Para evitar confusão entre os componentes, observe:

1. **PÁGINA vs COMPONENTE:**
   - `frontend/src/pages/SubmissionsTable.tsx` = **PÁGINA** (usa AdvancedDataTable)
   - `shared/components/table/AdvancedDataTable.tsx` = **COMPONENTE** (funcionalidades avançadas)
   - `frontend/src/components/submissions/SubmissionsTable.tsx` = **LEGADO** (não usado)

2. **CAMINHOS CORRETOS:**
   - ✅ Página principal: `frontend/src/pages/SubmissionsTable.tsx`
   - ✅ Componente principal: `shared/components/table/AdvancedDataTable.tsx`
   - ❌ Componente legado: `frontend/src/components/submissions/SubmissionsTable.tsx` (ignorar)

3. **IMPORTS CORRETOS:**
   ```typescript
   // ✅ CORRETO - Página importa componente avançado
   import { AdvancedDataTable } from '@japhub/shared';
   
   // ❌ INCORRETO - Não usar componente legado
   // import { SubmissionsTable } from '../components/submissions/SubmissionsTable';
   ```

### 3.1 Frontend

#### 3.1.1 Componente Principal (`shared/components/table/AdvancedDataTable.tsx`)
**Estado Principal Gerenciado:**
- `searchTerm` - Termo de busca
- `sortColumn` - Coluna sendo ordenada
- `selectedRows` - Linhas selecionadas
- `localColumns` - Configuração das colunas
- `editingCell` - Célula em modo de edição
- `columnFilters` - Filtros aplicados por coluna
- `showExportModal` - Modal de exportação
- `showFilterPanel` - Painel de filtros
- `isExporting` - Estado de exportação
- `resizingColumn` - Coluna sendo redimensionada
- `tableDensity` - Densidade da tabela (compact, comfortable, spacious)
- `history` - Histórico de estados para undo/redo
- `historyIndex` - Índice atual no histórico
- `favorites` - Colunas marcadas como favoritas
- `validationErrors` - Erros de validação por célula
- `contextMenu` - Menu de contexto ativo
- `renamingColumn` - Coluna sendo renomeada
- `showEditColorsModal` - Modal de edição de cores
- `optionColors` - Cores customizadas para opções
- `selectedCells` - Células selecionadas
- `isSelecting` - Estado de seleção múltipla

**Props Principais:**
```typescript
interface AdvancedDataTableProps {
  data: TableData[]                    // Dados da tabela
  columns: Column[]                    // Configuração das colunas
  onDataChange?: (id: string, field: string, value: any) => void
  onColumnReorder?: (columns: Column[]) => void
  onColumnVisibilityChange?: (columnId: string, visible: boolean) => void
  onColumnPin?: (columnId: string, pinned: boolean) => void
  onColumnAdd?: (column: Omit<Column, 'id'>) => void
  onColumnDelete?: (columnId: string) => void
  onColumnUpdate?: (columnId: string, updates: Partial<Column>) => Promise<void>
  onRowInsert?: (position: 'above' | 'below', referenceRowId: string) => void
  onRowDelete?: (rowId: string) => void
  onRowDuplicate?: (rowId: string) => void
  onRowMove?: (rowId: string, direction: 'up' | 'down') => void
  customColumnIds?: string[]           // IDs das colunas customizadas
  formId?: string                      // ID do formulário
  onExport?: () => void                // Callback de exportação
  loading?: boolean                    // Estado de carregamento
  searchable?: boolean                 // Habilita busca
  filterable?: boolean                 // Habilita filtros
  selectable?: boolean                 // Habilita seleção
  onSelectionChange?: (selectedIds: string[]) => void
  pageSize?: number                    // Tamanho da página
  showPagination?: boolean            // Mostrar paginação
  exportFilename?: string              // Nome do arquivo de exportação
  exportTitle?: string                 // Título da exportação
  enableVirtualization?: boolean       // Virtualização para grandes datasets
  allowAddColumns?: boolean            // Permitir adicionar colunas
}
```

**Funções Principais:**
- `handleDataChange` - Processa mudanças em células (com **await** para aguardar salvamento)
- `handleSort` - Gerencia ordenação
- `handleResizeEnd` - Salva largura de colunas via API
- `handleSaveColors` - Salva configurações de cores via API
- `handleExport` - Gerencia exportação de dados
- `handleBulkDelete` - Ações em lote para deletar
- `handleBulkDuplicate` - Ações em lote para duplicar
- `handleSelectAll` - Selecionar todas as linhas
- `handleUndo` - Desfazer última ação
- `handleRedo` - Refazer ação desfeita
- `handleColumnFilter` - Filtros por coluna individual
- `handleRenameColumn` - Renomear coluna existente
- `handleDeleteColumn` - Excluir coluna customizada
- `handleDownloadColumn` - Exportar coluna específica
- `handleBulkMove` - Mover linhas em lote
- `handleBulkClear` - Limpar seleção em lote
- `handleApplyAdvancedFilters` - Aplicar filtros avançados
- `handleClearAdvancedFilters` - Limpar filtros avançados
- `handleColumnDropdown` - Menu dropdown de coluna
- `handleEdit` - Iniciar edição de célula
- `handleSaveEdit` - Salvar edição de célula (com **await** para aguardar backend)
- `handleCancelEdit` - Cancelar edição de célula

#### 3.1.2 Página de Implementação (`frontend/src/pages/SubmissionsTable.tsx`)
**Estado Principal:**
- `form` - Dados do formulário
- `submissions` - Array de submissões
- `columns` - Configuração das colunas
- `isLoading` - Estado de carregamento

**Função de Transformação de Dados:**
```typescript
const tableData: TableData[] = useMemo(() => {
  return submissions.map(submission => {
    const rowData: TableData = {
      id: submission.id,
      'submitter.name': submission.submittedBy || 'N/A',
      'submittedAt': submission.submittedAt || submission.createdAt,
      'status': submission.status
    };
    
    // Adicionar dados dos campos do formulário
    if (submission.submissionData) {
      Object.keys(submission.submissionData).forEach(key => {
        rowData[key] = submission.submissionData[key];
      });
    }
    
    return rowData;
  });
}, [submissions, columns]);
```

#### 3.1.3 Serviços de API (`frontend/src/services/submissionsService.ts`)
**Métodos Principais:**
- `getFormSubmissions(formId)` - Busca submissões de um formulário (o backend identifica o usuário autenticado automaticamente)
- `getSubmission(submissionId)` - Busca submissão específica
- `updateSubmission(submissionId, data)` - Atualiza submissão
- `updateSubmissionData(submissionId, submissionData)` - Atualiza dados do formulário
- `approveSubmission(submissionId, comments?)` - Aprova submissão (aprovador obtido via token JWT)
- `rejectSubmission(submissionId, comments)` - Rejeita submissão (aprovador obtido via token JWT)
- `markAsRead(submissionId)` - Marca como lida (o userId é inferido pelo middleware de autenticação)
- `deleteSubmission(submissionId)` - Exclui submissão
- `bulkApprove(submissionIds, comments?)` - Aprovação em lote (usa token do aprovador atual)
- `bulkReject(submissionIds, comments?)` - Rejeição em lote (usa token do aprovador atual)
- `bulkDelete(submissionIds)` - Exclusão em lote

**Cliente HTTP (`shared/services/ApiClient.ts`):**
- Sistema de retry automático (3 tentativas por padrão)
- Headers de autenticação automáticos (JWT)
- Tratamento de erros padronizado com ErrorHandler
- Timeout configurável (10 segundos por padrão)
- Métodos HTTP: `get`, `post`, `put`, `patch`, `delete`
- Upload de arquivos com `upload()`
- Verificação de saúde com `checkHealth()`

### 3.2 Backend

#### 3.2.1 Rotas de Submissões (`backend/src/index-simple.ts`)
**Endpoints Principais:**
```typescript
// GET /api/submissions - Lista todas as submissões (com filtros)
app.get('/api/submissions', (req, res) => {
  const { formId, status, submittedBy } = req.query;
  const userId = req.user.id; // ✅ obtido via authenticateToken
  // Filtra submissões por formId, status e submittedBy
  // Aplica regras de acesso com base no userId autenticado
  // Exclui submissões de inserção direta na tabela (isTableInsert)
  // Retorna dados enriquecidos com informações do formulário
});

// GET /api/forms/:id/submissions - Submissões de um formulário específico
app.get('/api/forms/:id/submissions', (req, res) => {
  const { id } = req.params;
  const { status } = req.query;
  const userId = req.user.id; // ✅ identificado automaticamente
  // Busca submissões específicas de um formulário
  // Aplica filtros de status e permissões considerando o userId autenticado
  // Retorna dados formatados para a tabela
});

// GET /api/submissions/:id - Busca submissão específica
app.get('/api/submissions/:id', (req, res) => {
  const { id } = req.params;
  // Busca submissão individual por ID
  // Retorna dados completos da submissão
});

// POST /api/submissions - Criar nova submissão
app.post('/api/submissions', (req, res) => {
  const { formId, submittedBy, submissionData, status, isTableInsert } = req.body;
  // Cria nova submissão
  // Suporta inserção direta na tabela (isTableInsert)
  // Valida dados obrigatórios
});

// PUT /api/submissions/:id - Atualizar submissão
app.put('/api/submissions/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  // Atualiza submissão no array mockSubmissions
  // Faz merge seletivo para não perder dados importantes
  // Cria logs de auditoria para cada campo alterado
});

// POST /api/submissions/:id/approve - Aprovar submissão
app.post('/api/submissions/:id/approve', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { comments } = req.body;
  // Verifica permissões do usuário (APPROVE_SUBMISSIONS)
  // Atualiza status para 'approved'
  // Cria log de auditoria com detalhes da aprovação
});

// POST /api/submissions/:id/reject - Rejeitar submissão
app.post('/api/submissions/:id/reject', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { comments } = req.body;
  // Verifica permissões do usuário (APPROVE_SUBMISSIONS)
  // Atualiza status para 'rejected'
  // Cria log de auditoria com detalhes da rejeição
});

// POST /api/submissions/:id/mark-read - Marcar como lida
app.post('/api/submissions/:id/mark-read', authenticateToken, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id; // ✅ nenhuma informação adicional no body
  // Marca submissão como visualizada pelo usuário autenticado
  // Atualiza array submissionViews
});

// GET /api/submissions/unread-count - Contador de não lidas
app.get('/api/submissions/unread-count', authenticateToken, (req, res) => {
  const userId = req.user.id;
  // Retorna contador de submissões não lidas para o usuário autenticado
});
```

#### 3.2.2 Rotas de Colunas Customizadas
**Endpoints:**
```typescript
// GET /api/forms/:formId/columns - Obter colunas
app.get('/api/forms/:formId/columns', (req, res) => {
  const { formId } = req.params;
  const formColumns = customColumns.filter(col => col.formId === formId);
  res.json({ success: true, data: formColumns });
});

// POST /api/forms/:formId/columns - Criar coluna
app.post('/api/forms/:formId/columns', (req, res) => {
  const { formId } = req.params;
  const columnData = req.body;
  // Valida dados da coluna
  // Cria nova coluna com ID único
  // Adiciona ao array customColumns
});

// PUT /api/forms/:formId/columns/:columnId - Atualizar coluna
app.put('/api/forms/:formId/columns/:columnId', (req, res) => {
  const { formId, columnId } = req.params;
  const updates = req.body;
  // Atualiza coluna existente
  // Valida mudanças
  // Cria log de auditoria
});

// PATCH /api/forms/:formId/columns/:columnId/width - Atualizar largura
app.patch('/api/forms/:formId/columns/:columnId/width', (req, res) => {
  const { formId, columnId } = req.params;
  const { width } = req.body;
  // Valida largura (50-1000 pixels)
  // Atualiza apenas a largura da coluna
});
```

#### 3.2.3 Sistema de Auditoria
**Função de Criação de Logs:**
```typescript
function createAuditEntry(data: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    ...data,
    timestamp: new Date().toISOString()
  };
}

// Uso em atualizações:
Object.keys(updates.submissionData).forEach(field => {
  const oldValue = currentSubmission.submissionData?.[field];
  const newValue = updates.submissionData[field];
  
  if (oldValue !== newValue) {
    createAuditEntry({
      submissionId: id,
      formId: currentSubmission.formId,
      userId: 'admin_001',
      userName: 'Administrador Sistema',
      action: 'update',
      entityType: 'submission',
      fieldChanged: field,
      oldValue: oldValue || null,
      newValue: newValue || null,
      metadata: { source: 'table_edit' }
    });
  }
});
```

## 4. Funcionalidades Avançadas

### 4.1 Sistema de Undo/Redo
**Implementação:**
```typescript
const [history, setHistory] = useState<TableData[][]>([])
const [historyIndex, setHistoryIndex] = useState(-1)

const handleUndo = useCallback(() => {
  if (historyIndex > 0) {
    setIsUndoRedo(true)
    setHistoryIndex(prev => prev - 1)
    // Restaura estado anterior
  }
}, [historyIndex])

const handleRedo = useCallback(() => {
  if (historyIndex < history.length - 1) {
    setIsUndoRedo(true)
    setHistoryIndex(prev => prev + 1)
    // Restaura estado seguinte
  }
}, [history, historyIndex])
```

**Atalhos de Teclado:**
- `Ctrl+Z` / `Cmd+Z` - Desfazer última ação
- `Ctrl+Shift+Z` / `Cmd+Shift+Z` - Refazer ação desfeita

### 4.2 Sistema de Cores Customizadas
**Implementação:**
```typescript
const [optionColors, setOptionColors] = useState<Record<string, { background: string; text: string; border: string }>>({})
const [showEditColorsModal, setShowEditColorsModal] = useState(false)

// Aplicar cores customizadas
const customColors = column.colorConfig?.[value as string]
if (customColors) {
  style.backgroundColor = customColors.background
  style.color = customColors.text
  style.borderColor = customColors.border
}
```

**Funcionalidades:**
- Configurar cores para opções de select
- Preview em tempo real
- Persistência via API
- Presets de cores predefinidos

### 4.3 Sistema de Atalhos de Teclado
**Atalhos Implementados:**
```typescript
// Navegação e Edição
Ctrl+Z / Cmd+Z - Undo
Ctrl+Shift+Z / Cmd+Shift+Z - Redo
Ctrl+D / Cmd+D - Duplicar linha
Ctrl+Delete / Cmd+Delete - Deletar linha
Ctrl+ArrowUp / Cmd+ArrowUp - Mover linha para cima
Ctrl+ArrowDown / Cmd+ArrowDown - Mover linha para baixo

// Ações em Lote
Ctrl+Shift+D / Cmd+Shift+D - Deletar em lote
Ctrl+Shift+Insert / Cmd+Shift+Insert - Duplicar em lote
Ctrl+Shift+Delete / Cmd+Shift+Delete - Limpar seleção
```

### 4.4 Sistema de Context Menu
**Implementação:**
```typescript
const [contextMenu, setContextMenu] = useState<{ rowId: string; x: number; y: number } | null>(null)

const handleContextMenu = (e: React.MouseEvent, rowId: string) => {
  e.preventDefault()
  setContextMenu({ rowId, x: e.clientX, y: e.clientY })
}
```

**Opções do Menu:**
- Duplicar linha
- Mover para cima/baixo
- Deletar linha
- Editar linha

### 4.5 Sistema de Densidade da Tabela
**Implementação:**
```typescript
const [tableDensity, setTableDensity] = useState<'compact' | 'comfortable' | 'spacious'>('comfortable')

const getDensityClasses = () => {
  switch (tableDensity) {
    case 'compact': return 'text-xs py-1 px-2'
    case 'comfortable': return 'text-sm py-2 px-3'
    case 'spacious': return 'text-base py-3 px-4'
  }
}
```

**Opções de Densidade:**
- **Compact:** Texto pequeno, espaçamento mínimo
- **Comfortable:** Texto médio, espaçamento padrão
- **Spacious:** Texto grande, espaçamento amplo

### 4.6 Sistema de Validação em Tempo Real
**Implementação:**
```typescript
const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

const validateCell = (value: any, column: Column) => {
  const errors: string[] = []
  
  if (column.type === 'email' && !isValidEmail(value)) {
    errors.push('Email inválido')
  }
  
  if (column.type === 'number' && isNaN(Number(value))) {
    errors.push('Deve ser um número')
  }
  
  return errors
}
```

**Tipos de Validação:**
- Email, CPF, CNPJ, CEP
- Números com limites min/max
- Datas com validações de período
- URLs e padrões customizados

### 4.7 Sistema de Filtros por Coluna
**Implementação:**
```typescript
const [columnFilters, setColumnFilters] = useState<Record<string, string>>({})
const [showColumnFilter, setShowColumnFilter] = useState<string | null>(null)

const handleColumnFilter = useCallback((columnKey: string, value: string) => {
  setColumnFilters(prev => {
    if (!value) {
      const { [columnKey]: _, ...rest } = prev
      return rest
    }
    return { ...prev, [columnKey]: value }
  })
}, [])
```

**Funcionalidades:**
- Filtros individuais por coluna
- Input de filtro em cada coluna
- Limpeza de filtros individuais
- Filtros combinados

### 4.8 Sistema de Favoritos
**Implementação:**
```typescript
const [favorites, setFavorites] = useState<Set<string>>(new Set())

const toggleFavorite = (columnId: string) => {
  setFavorites(prev => {
    const newFavorites = new Set(prev)
    if (newFavorites.has(columnId)) {
      newFavorites.delete(columnId)
    } else {
      newFavorites.add(columnId)
    }
    return newFavorites
  })
}
```

**Funcionalidades:**
- Marcar colunas como favoritas
- Ícone de estrela para favoritar/desfavoritar
- Persistência de favoritos
- Ordenação por favoritos

### 4.9 Sistema de Renomeação de Colunas
**Implementação:**
```typescript
const [renamingColumn, setRenamingColumn] = useState<string | null>(null)
const [newColumnName, setNewColumnName] = useState('')

const handleRenameColumn = useCallback((columnId: string) => {
  const column = localColumns.find(col => col.id === columnId)
  if (column) {
    setRenamingColumn(columnId)
    setNewColumnName(column.label)
  }
}, [localColumns])
```

**Funcionalidades:**
- Renomear colunas existentes
- Input inline para renomeação
- Validação de nomes únicos
- Persistência via API

### 4.10 Sistema de Download de Colunas
**Implementação:**
```typescript
const handleDownloadColumn = useCallback((columnId: string) => {
  const column = localColumns.find(col => col.id === columnId)
  if (column) {
    const columnData = filteredAndSortedData.map(row => ({
      id: row.id,
      [column.key]: row[column.key]
    }))
    
    const csv = convertToCSV(columnData)
    downloadFile(csv, `${column.label}.csv`)
  }
}, [localColumns, filteredAndSortedData])
```

**Funcionalidades:**
- Exportar apenas uma coluna específica
- Formato CSV da coluna selecionada
- Nome do arquivo baseado no label da coluna
- Download automático

## 5. Estruturas de Dados e Modelos

### 5.1 Interfaces Principais

#### 5.1.1 Coluna da Tabela
```typescript
interface Column {
  id: string
  label: string
  key: string
  type?: 'text' | 'date' | 'status' | 'number' | 'select' | 'image' | 'email' | 'textarea' | 'phone' | 'cpf' | 'cnpj' | 'cep' | 'url' | 'checkbox' | 'radio' | 'file' | 'signature' | 'table' | 'rating'
  width?: number
  pinned?: boolean
  visible?: boolean
  sortable?: boolean
  editable?: boolean
  options?: string[]                    // Para campos select
  colorConfig?: Record<string, { background: string; text: string; border: string }>
}
```

#### 5.1.2 Dados da Tabela
```typescript
interface TableData {
  id: string
  [key: string]: any                   // Dados dinâmicos baseados nas colunas
}
```

#### 5.1.3 Coluna Customizada (Backend)
```typescript
interface CustomColumn {
  id: string
  formId: string
  label: string
  key: string
  type: 'text' | 'number' | 'date' | 'boolean' | 'email' | 'url' | 'select' | 'status'
  width?: number
  visible?: boolean
  sortable?: boolean
  editable?: boolean
  pinned?: boolean
  options?: string[]
  colorConfig?: Record<string, { background: string; text: string; border: string }>
  createdAt: string
  updatedAt: string
}
```

#### 5.1.4 Log de Auditoria
```typescript
interface AuditLogEntry {
  id: string
  submissionId: string | null
  formId: string
  userId: string
  userName: string
  action: 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'insert_row'
  entityType: 'submission' | 'column' | 'row'
  fieldChanged?: string
  oldValue?: any
  newValue?: any
  timestamp: string
  metadata?: Record<string, any>
}
```

### 5.2 Payloads de API

#### 5.2.1 Atualização de Submissão
**Request:**
```json
{
  "submissionData": {
    "campo1": "novo valor",
    "campo2": "outro valor"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "sub_123",
    "formId": "form_456",
    "submissionData": {
      "campo1": "novo valor",
      "campo2": "outro valor"
    },
    "status": "pending",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

#### 5.2.2 Criação de Coluna Customizada
**Request:**
```json
{
  "label": "Nova Coluna",
  "key": "nova_coluna",
  "type": "text",
  "width": 200,
  "visible": true,
  "sortable": true,
  "editable": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "col_789",
    "formId": "form_456",
    "label": "Nova Coluna",
    "key": "nova_coluna",
    "type": "text",
    "width": 200,
    "visible": true,
    "sortable": true,
    "editable": true,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

## 6. Dependências Chave

### 6.1 Frontend
**Componentes Principais:**
- **`shared/components/table/AdvancedDataTable.tsx`** - Componente principal de tabela
- **`frontend/src/pages/SubmissionsTable.tsx`** - Página que usa o AdvancedDataTable

**Bibliotecas Externas:**
- **@tanstack/react-virtual** - Virtualização para performance com grandes datasets
- **lucide-react** - Ícones consistentes para a interface
- **xlsx** - Geração de arquivos Excel
- **jspdf** + **jspdf-autotable** - Geração de PDFs
- **react-hot-toast** - Sistema de notificações

### 6.2 Backend
- **Express.js** - Framework web para rotas e middleware
- **JWT** - Autenticação e autorização via tokens
- **CORS** - Cross-origin resource sharing para APIs

### 6.3 Validações
- **Sistema de validação customizado** (`validators.ts`) com suporte a:
  - Email, CPF, CNPJ, CEP, telefone
  - Datas com validações de período
  - Números com limites min/max
  - URLs e padrões customizados

### 6.4 Exportação
- **XLSX** - Para arquivos Excel com formatação
- **CSV** - Para dados separados por vírgula
- **jsPDF** - Para documentos PDF formatados
- **JSON** - Para dados estruturados

### 5.5 Sistema de Notificações
- **useToast hook** - Gerenciamento de estado de toasts
- **ToastContainer** - Renderização de notificações
- **Sistema de tipos** - TypeScript para type safety

Esta funcionalidade representa uma implementação completa e robusta de tabelas avançadas, oferecendo recursos empresariais como edição inline, auditoria, validações, exportação e gerenciamento de colunas customizadas, tudo integrado com um sistema de permissões e controle de acesso.

## 7. Resumo da Arquitetura

### 📁 Estrutura de Arquivos Correta

```
Sistema de Tabelas de Formulários
├── 📄 PÁGINA PRINCIPAL
│   └── frontend/src/pages/SubmissionsTable.tsx
│       ├── Rota: /submissions/table/:formId
│       ├── Função: Página completa com header, navegação e tabela
│       └── Usa: AdvancedDataTable do pacote @japhub/shared
│
├── 🧩 COMPONENTE PRINCIPAL
│   └── shared/components/table/AdvancedDataTable.tsx
│       ├── Função: Componente reutilizável de tabela empresarial
│       ├── Funcionalidades: Edição inline, colunas customizadas, undo/redo, etc.
│       └── Usado por: Página SubmissionsTable
│
├── 🔧 SERVIÇOS
│   ├── frontend/src/services/submissionsService.ts
│   ├── frontend/src/services/formService.ts
│   └── shared/services/ApiClient.ts
│
└── 🗑️ COMPONENTE LEGADO (NÃO UTILIZADO)
    └── frontend/src/components/submissions/SubmissionsTable.tsx
        ├── Status: ÓRFÃO - não é importado em lugar nenhum
        ├── Função: Componente básico de tabela (versão antiga)
        └── Ação: Pode ser removido
```

### 🎯 Pontos-Chave para Desenvolvedores

1. **Use sempre:** `shared/components/table/AdvancedDataTable.tsx` para funcionalidades de tabela
2. **Página principal:** `frontend/src/pages/SubmissionsTable.tsx` para a interface completa
3. **Ignore:** `frontend/src/components/submissions/SubmissionsTable.tsx` (componente legado)
4. **Rota correta:** `/submissions/table/:formId` para acessar a funcionalidade
5. **Import correto:** `import { AdvancedDataTable } from '@japhub/shared';`

### 🎨 Labels e Cores Padrão para Status (11/01/2025)

#### **📊 Labels em Português**
**Aplicados automaticamente** quando a coluna tem `type: 'status'`:
- `pending` → **Pendente**
- `approved` → **Aprovado**
- `rejected` → **Rejeitado**

#### **🎨 Cores Padrão**
**Aplicadas automaticamente** quando a coluna tem `type: 'status'`:
- 🟢 **Aprovado**: Verde (`bg-green-50 text-green-800 hover:bg-green-100`)
- 🔴 **Rejeitado**: Vermelho (`bg-red-50 text-red-800 hover:bg-red-100`)
- 🟡 **Pendente**: Amarelo (`bg-yellow-50 text-yellow-800 hover:bg-yellow-100`)

#### **📝 Implementação**
**Arquivo:** `dashboard-app/src/pages/FormTablePage.tsx` (linhas 174 e 264)
```typescript
dynamicColumns.push({
  id: 'status',
  label: 'Status de Aprovação',
  key: 'status',
  type: 'status', // ✅ Aplica cores e labels padrão automaticamente
  width: 160,
  pinned: false,
  visible: true,
  sortable: true,
  editable: true,
  options: ['pending', 'approved', 'rejected']
})
```

**Arquivo:** `shared/components/table/AdvancedDataTable.tsx` (linhas 2442-2451)
```typescript
// Labels em português
const statusLabels: Record<string, string> = {
  'pending': 'Pendente',
  'approved': 'Aprovado',
  'rejected': 'Rejeitado'
}

// Cores padrão
const statusConfig: Record<string, string> = {
  'pending': 'bg-yellow-50 text-yellow-800 hover:bg-yellow-100',
  'approved': 'bg-green-50 text-green-800 hover:bg-green-100',
  'rejected': 'bg-red-50 text-red-800 hover:bg-red-100'
}
```

**Status:** ✅ Funcionando perfeitamente

---

### 🔧 Correções Aplicadas (11/01/2025)

#### **Correção #1: Salvamento de SELECT/STATUS**
**Problema:** Opções de SELECT e STATUS não ficavam salvas ao alterar na tabela  
**Causa:** Handler `onClick` não era `async` e dropdown fechava antes da conclusão  
**Correção:**
- ✅ Handler `onClick` agora é **async** (linha 2480)
- ✅ Chamada `onDataChange` usa **await** (linha 2507)
- ✅ Dropdown só fecha **DEPOIS** do salvamento bem-sucedido (linhas 2508-2514)
- ✅ Tratamento de erro robusto com try/catch (linhas 2504-2531)
- ✅ Logs de debug extensivos para troubleshooting

**Linhas:** `AdvancedDataTable.tsx` 2470-2543

#### **Correção #2: Erro de Permissão ao Aprovar/Rejeitar**
**Problema:** Erro 403 Forbidden ao tentar mudar status  
**Causa:** IDs de aprovadores nos formulários não correspondiam aos IDs esperados pelo backend  
**Correção:**
- ✅ Corrigidos IDs de aprovadores no formulário ID '3' (`['admin_001', 'manager_002']` → `['1', '2']`)
- ✅ Corrigidos IDs de aprovadores no formulário ID '5' (`['admin_001', 'tech_lead_003']` → `['1', '3']`)  
- ✅ Sistema de mapeamento de IDs mantém compatibilidade (`admin_001` → `1`)

**Linhas:** `backend/src/index-simple.ts` 205, 316

#### **Correção #3: Prevenção de Fechamento Prematuro do Dropdown**
**Problema:** Dropdown fechava ao clicar dentro dele  
**Correção:**
- ✅ Adicionado `data-dropdown-content` ao container do dropdown (linha 2431)
- ✅ Adicionado `stopPropagation` em onClick e onMouseDown (linhas 2432-2433)
- ✅ Atualizado `handleClickOutside` para ignorar cliques no dropdown (linhas 1263-1266)

**Linhas:** `AdvancedDataTable.tsx` 2431-2433, 1263-1266

#### **Correção #4: Lógica de Status Mais Robusta**
**Correção:**
- ✅ Adicionada flag `statusChanged` para controlar reloads (linha 231)
- ✅ `loadFormAndSubmissions()` só é chamado se houver mudança real (linha 245)
- ✅ Não mostra toast de sucesso se não houve mudança

**Linhas:** `SubmissionsTable.tsx` 229-250

**Status:** ✅ SELECT funcionando | ✅ STATUS funcionando | ✅ LABELS E CORES PADRÃO APLICADOS

---

**Data:** 11/01/2025  
**Última Atualização:** Labels e cores padrão para status (Aprovado/Rejeitado/Pendente)
