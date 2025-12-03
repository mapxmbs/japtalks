# 📊 Tabela Avançada - JAPHub

## 🎯 Visão Geral

A **AdvancedDataTable** é um componente React reutilizável que oferece funcionalidades avançadas de tabela, incluindo edição inline, colunas customizadas, filtros, ordenação e muito mais.

**Arquivo:** `shared/components/table/AdvancedDataTable.tsx`  
**Versão:** 4.2.0  
**Status:** ✅ **PRODUÇÃO** - Totalmente funcional

## 🚀 Funcionalidades Principais

### **✅ Funcionalidades Básicas**
- 📊 **Exibição de dados** com paginação
- 🔍 **Busca global** em todos os campos
- 🔄 **Ordenação** por qualquer coluna
- 🎯 **Filtros avançados** por tipo de campo
- ✏️ **Edição inline** de células
- 📱 **Design responsivo** para todos os dispositivos

### **✅ Funcionalidades Avançadas**
- 🏷️ **Colunas customizadas** (texto e select)
- 🎨 **Cores personalizadas** para colunas select
- 📌 **Fixação de colunas** (pinned)
- 👁️ **Controle de visibilidade** de colunas
- 🔄 **Reordenação** de colunas por drag-and-drop
- 📤 **Exportação** para Excel, CSV, PDF e JSON
- 🎯 **Seleção múltipla** de linhas
- ⚡ **Virtualização** para grandes datasets

## 🏗️ Arquitetura

### **Componentes Principais**
```
AdvancedDataTable.tsx
├── ColumnSettingsModal.tsx (Configuração de Colunas)
├── FilterPanel.tsx (Painel de Filtros)
├── ExportModal.tsx (Modal de Exportação)
└── InboxItem.tsx (Item de Inbox)
```

### **Serviços de API**
```
sharedApiClient.ts
├── dashboardApi.ts (Dashboard Services)
├── submissionsService.ts (Frontend Services)
└── sharedApiClient.ts (Shared Services)
```

## 🎨 Interface do Usuário

### **1. Cabeçalho da Tabela**
- **Busca global** com campo de pesquisa
- **Botão de filtros** para abrir painel de filtros
- **Botão de configuração** para gerenciar colunas
- **Botão de exportação** para exportar dados

### **2. Colunas**
- **Cabeçalhos clicáveis** para ordenação
- **Ícones de ordenação** (ascendente/descendente)
- **Redimensionamento** de colunas
- **Reordenação** por drag-and-drop

### **3. Linhas**
- **Seleção múltipla** com checkbox
- **Edição inline** ao clicar na célula
- **Cores alternadas** para melhor legibilidade
- **Hover effects** para interatividade

## 🔧 Configuração

### **Props do Componente**
```typescript
interface AdvancedDataTableProps {
  data: any[];
  columns: Column[];
  onEdit?: (row: any, field: string, value: any) => void;
  onDelete?: (row: any) => void;
  onExport?: (format: 'excel' | 'csv' | 'pdf' | 'json') => void;
  loading?: boolean;
  pagination?: boolean;
  searchable?: boolean;
  sortable?: boolean;
  editable?: boolean;
}
```

### **Configuração de Colunas**
```typescript
interface Column {
  key: string;
  title: string;
  type: 'text' | 'select' | 'date' | 'number' | 'boolean';
  options?: string[];
  colors?: { [key: string]: string };
  pinned?: boolean;
  visible?: boolean;
  sortable?: boolean;
  editable?: boolean;
}
```

## 📱 Responsividade

### **Breakpoints**
- **Desktop:** > 1024px - Todas as funcionalidades
- **Tablet:** 768px - 1024px - Funcionalidades adaptadas
- **Mobile:** < 768px - Layout simplificado

### **Adaptações Mobile**
- **Colunas ocultas** automaticamente
- **Menu de colunas** para mostrar/ocultar
- **Touch gestures** para navegação
- **Layout vertical** para melhor usabilidade

## 🎯 Casos de Uso

### **1. Dashboard de Submissões**
- **Visualizar** todas as submissões
- **Filtrar** por status, data, usuário
- **Editar** status e comentários
- **Exportar** relatórios

### **2. Gerenciamento de Usuários**
- **Listar** usuários do sistema
- **Filtrar** por função, departamento
- **Editar** permissões e dados
- **Exportar** lista de usuários

### **3. Relatórios Financeiros**
- **Visualizar** dados financeiros
- **Filtrar** por período, categoria
- **Calcular** totais e subtotais
- **Exportar** para Excel/PDF

## 🔧 Troubleshooting

### **Problemas Comuns**

#### **Tabela não carrega dados**
1. Verificar se a API está funcionando
2. Confirmar se os dados estão no formato correto
3. Verificar se as colunas estão configuradas

#### **Edição inline não funciona**
1. Verificar se `editable={true}` está configurado
2. Confirmar se `onEdit` está implementado
3. Verificar se o campo é editável

#### **Exportação falha**
1. Verificar se todas as dependências estão instaladas
2. Confirmar se o navegador suporta download
3. Verificar se há dados para exportar

### **Performance**

#### **Tabela lenta com muitos dados**
1. Ativar virtualização
2. Implementar paginação
3. Otimizar queries da API

#### **Memória alta**
1. Limitar número de linhas exibidas
2. Implementar lazy loading
3. Otimizar re-renders

## 📚 Exemplos de Código

### **Uso Básico**
```typescript
import { AdvancedDataTable } from '@japhub/shared';

const MyComponent = () => {
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([
    { key: 'id', title: 'ID', type: 'text' },
    { key: 'name', title: 'Nome', type: 'text', editable: true },
    { key: 'status', title: 'Status', type: 'select', options: ['Ativo', 'Inativo'] }
  ]);

  const handleEdit = (row, field, value) => {
    // Atualizar dados
    setData(prev => prev.map(item => 
      item.id === row.id ? { ...item, [field]: value } : item
    ));
  };

  return (
    <AdvancedDataTable
      data={data}
      columns={columns}
      onEdit={handleEdit}
      searchable
      sortable
      editable
    />
  );
};
```

### **Configuração Avançada**
```typescript
const columns = [
  {
    key: 'priority',
    title: 'Prioridade',
    type: 'select',
    options: ['Baixa', 'Média', 'Alta', 'Crítica'],
    colors: {
      'Baixa': '#10b981',
      'Média': '#f59e0b',
      'Alta': '#ef4444',
      'Crítica': '#dc2626'
    },
    pinned: true,
    sortable: true
  }
];
```

## 🚀 Próximos Passos

1. **Configurar** suas colunas
2. **Implementar** handlers de edição
3. **Testar** funcionalidades
4. **Personalizar** conforme necessário
5. **Otimizar** para performance
