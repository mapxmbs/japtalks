import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useVirtualizer } from '@tanstack/react-virtual'
import { 
  Search, 
  Filter, 
  Eye, 
  EyeOff, 
  Download, 
  MoreVertical,
  Pin,
  PinOff,
  GripVertical,
  Edit2,
  Edit,
  X,
  Plus,
  Star,
  StarOff,
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  LayoutGrid,
  Settings,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  XCircle,
  Info,
  Lock,
  Trash2
} from 'lucide-react'
import { ExportModal } from './ExportModal'
import { exportData } from '../../utils/exportUtils'
import { ToastContainer } from '../ui/Toast'
import { useToast } from '../../hooks/useToast'
import { EmptyState } from './EmptyState'
import { FilterPanel, ColumnFilter } from './FilterPanel'
import { ColumnSettingsModal } from './ColumnSettingsModal'
import { validateEmail, validateNumber, validateDate } from '../../utils/validators'
import { apiUrl } from '../../utils/config'

// ============================================================================
// 🎨 DESIGN SYSTEM - Constantes de estilo padronizadas
// ============================================================================

const DESIGN_SYSTEM = {
  // Cores
  colors: {
    primary: {
      base: 'bg-blue-600 hover:bg-blue-700',
      text: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-500',
      ring: 'ring-blue-500'
    },
    success: {
      base: 'bg-green-600 hover:bg-green-700',
      text: 'text-green-600',
      bg: 'bg-green-50',
      border: 'border-green-500',
      ring: 'ring-green-500'
    },
    danger: {
      base: 'bg-red-600 hover:bg-red-700',
      text: 'text-red-600',
      bg: 'bg-red-50',
      border: 'border-red-500',
      ring: 'ring-red-500'
    },
    warning: {
      base: 'bg-yellow-600 hover:bg-yellow-700',
      text: 'text-yellow-600',
      bg: 'bg-yellow-50',
      border: 'border-yellow-500',
      ring: 'ring-yellow-500'
    },
    neutral: {
      base: 'bg-gray-600 hover:bg-gray-700',
      text: 'text-gray-600',
      bg: 'bg-gray-50',
      border: 'border-gray-300',
      ring: 'ring-gray-500'
    }
  },
  
  // Tipografia
  typography: {
    h1: 'text-2xl font-bold text-gray-900',
    h2: 'text-xl font-semibold text-gray-900',
    h3: 'text-lg font-semibold text-gray-900',
    h4: 'text-base font-semibold text-gray-700',
    body: 'text-sm text-gray-700',
    caption: 'text-xs text-gray-500',
    label: 'text-sm font-medium text-gray-700'
  },
  
  // Espaçamento
  spacing: {
    xs: 'space-y-2',
    sm: 'space-y-3',
    md: 'space-y-4',
    lg: 'space-y-6',
    xl: 'space-y-8'
  },
  
  // Botões
  button: {
    base: 'px-4 py-2.5 rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1',
    sizes: {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2.5 text-sm',
      lg: 'px-6 py-3 text-base'
    },
    variants: {
      primary: 'text-white bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
      success: 'text-white bg-green-600 hover:bg-green-700 focus:ring-green-500',
      danger: 'text-white bg-red-600 hover:bg-red-700 focus:ring-red-500',
      secondary: 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 focus:ring-gray-500',
      ghost: 'text-gray-700 hover:bg-gray-100 focus:ring-gray-500'
    },
    disabled: 'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-300'
  },
  
  // Inputs
  input: {
    base: 'w-full px-4 py-3 border rounded-lg transition-all duration-200 focus:outline-none focus:ring-2',
    default: 'border-gray-300 focus:border-blue-500 focus:ring-blue-500',
    error: 'border-red-500 focus:border-red-500 focus:ring-red-500',
    success: 'border-green-500 focus:border-green-500 focus:ring-green-500'
  },
  
  // Cards e Containers
  card: {
    base: 'bg-white rounded-xl shadow-lg border border-gray-100',
    hover: 'hover:shadow-xl transition-shadow duration-200',
    padding: 'p-6'
  },
  
  // Badges/Tags
  badge: {
    base: 'inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium',
    variants: {
      primary: 'bg-blue-100 text-blue-800',
      success: 'bg-green-100 text-green-800',
      danger: 'bg-red-100 text-red-800',
      warning: 'bg-yellow-100 text-yellow-800',
      neutral: 'bg-gray-100 text-gray-800'
    }
  },
  
  // Transições e Animações
  animation: {
    fadeIn: 'animate-in fade-in-0 duration-200',
    slideIn: 'animate-in slide-in-from-bottom-4 duration-300',
    scaleIn: 'animate-in zoom-in-95 duration-200'
  }
}

// Mapeamento de labels de operadores para exibição
const OPERATOR_LABELS: Record<string, string> = {
  contains: 'contém',
  equals: 'é igual a',
  startsWith: 'começa com',
  endsWith: 'termina com',
  greaterThan: 'maior que',
  lessThan: 'menor que',
  between: 'entre',
  isEmpty: 'está vazio',
  isNotEmpty: 'não está vazio'
}

// Paleta de cores predefinidas (estilo Jotform) - 24 cores
const COLOR_PRESETS = [
  // Azuis
  { name: 'Azul Claro', background: '#DBEAFE', text: '#1E40AF', border: '#93C5FD', icon: '🔵' },
  { name: 'Azul', background: '#BFDBFE', text: '#1E3A8A', border: '#60A5FA', icon: '🔵' },
  { name: 'Azul Escuro', background: '#93C5FD', text: '#1E3A8A', border: '#3B82F6', icon: '🔵' },
  
  // Verdes
  { name: 'Verde Claro', background: '#D1FAE5', text: '#065F46', border: '#6EE7B7', icon: '🟢' },
  { name: 'Verde', background: '#A7F3D0', text: '#065F46', border: '#34D399', icon: '🟢' },
  { name: 'Verde Escuro', background: '#6EE7B7', text: '#064E3B', border: '#10B981', icon: '🟢' },
  
  // Amarelos
  { name: 'Amarelo Claro', background: '#FEF3C7', text: '#92400E', border: '#FCD34D', icon: '🟡' },
  { name: 'Amarelo', background: '#FDE68A', text: '#78350F', border: '#FBBF24', icon: '🟡' },
  { name: 'Amarelo Escuro', background: '#FCD34D', text: '#78350F', border: '#F59E0B', icon: '🟡' },
  
  // Laranjas
  { name: 'Laranja Claro', background: '#FFEDD5', text: '#9A3412', border: '#FDBA74', icon: '🟠' },
  { name: 'Laranja', background: '#FED7AA', text: '#9A3412', border: '#FB923C', icon: '🟠' },
  { name: 'Laranja Escuro', background: '#FDBA74', text: '#7C2D12', border: '#F97316', icon: '🟠' },
  
  // Vermelhos
  { name: 'Vermelho Claro', background: '#FEE2E2', text: '#991B1B', border: '#FCA5A5', icon: '🔴' },
  { name: 'Vermelho', background: '#FECACA', text: '#991B1B', border: '#F87171', icon: '🔴' },
  { name: 'Vermelho Escuro', background: '#FCA5A5', text: '#7F1D1D', border: '#EF4444', icon: '🔴' },
  
  // Roxos
  { name: 'Roxo Claro', background: '#E9D5FF', text: '#6B21A8', border: '#C084FC', icon: '🟣' },
  { name: 'Roxo', background: '#D8B4FE', text: '#6B21A8', border: '#A855F7', icon: '🟣' },
  { name: 'Roxo Escuro', background: '#C084FC', text: '#581C87', border: '#9333EA', icon: '🟣' },
  
  // Rosas
  { name: 'Rosa Claro', background: '#FCE7F3', text: '#9F1239', border: '#F9A8D4', icon: '🟣' },
  { name: 'Rosa', background: '#FBCFE8', text: '#9F1239', border: '#F472B6', icon: '🟣' },
  { name: 'Rosa Escuro', background: '#F9A8D4', text: '#831843', border: '#EC4899', icon: '🟣' },
  
  // Cinzas
  { name: 'Cinza Claro', background: '#F3F4F6', text: '#1F2937', border: '#D1D5DB', icon: '⚪' },
  { name: 'Cinza', background: '#E5E7EB', text: '#1F2937', border: '#9CA3AF', icon: '⚪' },
  { name: 'Cinza Escuro', background: '#D1D5DB', text: '#111827', border: '#6B7280', icon: '⚪' }
]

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
  options?: string[] // Para campos select
  colorConfig?: Record<string, { background: string; text: string; border: string }> // Cores customizadas para cada opção
}

interface TableData {
  id: string
  [key: string]: any
}

interface AdvancedDataTableProps {
  data: TableData[]
  columns: Column[]
  onDataChange?: (id: string, field: string, value: any) => void
  onColumnReorder?: (columns: Column[]) => void
  onColumnVisibilityChange?: (columnId: string, visible: boolean) => void
  onColumnPin?: (columnId: string, pinned: boolean) => void
  onColumnAdd?: (column: Omit<Column, 'id'>) => void
  onColumnDelete?: (columnId: string) => void // Callback para excluir coluna
  onColumnUpdate?: (columnId: string, updates: Partial<Column>) => Promise<void> // Callback para atualizar coluna (incluindo colorConfig)
  onRowInsert?: (position: 'above' | 'below', referenceRowId: string) => void // Callback para inserir linha
  onRowDelete?: (rowId: string) => void // Callback para deletar linha
  onRowDuplicate?: (rowId: string) => void // Callback para duplicar linha
  onRowMove?: (rowId: string, direction: 'up' | 'down') => void // Callback para mover linha
  customColumnIds?: string[] // IDs das colunas customizadas (criadas pelo usuário)
  formId?: string // ID do formulário (necessário para salvar configurações de colunas)
  onExport?: () => void
  loading?: boolean
  searchable?: boolean
  filterable?: boolean
  selectable?: boolean
  onSelectionChange?: (selectedIds: string[]) => void
  pageSize?: number
  showPagination?: boolean
  exportFilename?: string
  exportTitle?: string
  enableVirtualization?: boolean // Habilitar virtual scrolling para grandes datasets
  allowAddColumns?: boolean // Permitir adicionar novas colunas
}

export const AdvancedDataTable: React.FC<AdvancedDataTableProps> = ({
  data,
  columns,
  onDataChange,
  onColumnReorder,
  onColumnVisibilityChange,
  onColumnPin,
  onColumnAdd,
  onColumnDelete,
  onColumnUpdate,
  onRowInsert,
  onRowDelete,
  onRowDuplicate,
  onRowMove,
  customColumnIds = [],
  formId,
  onExport,
  loading = false,
  searchable = true,
  filterable = true,
  selectable = true,
  onSelectionChange,
  pageSize = 10,
  showPagination = true,
  exportFilename = 'export',
  exportTitle,
  enableVirtualization = true,
  allowAddColumns = false
}) => {

  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [sortColumn, setSortColumn] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set()) // Formato: "rowId-columnId"
  const [lastSelectedCell, setLastSelectedCell] = useState<{ rowId: string; columnId: string } | null>(null)
  const [editingCell, setEditingCell] = useState<{ rowId: string; columnId: string } | null>(null)
  const [editValue, setEditValue] = useState('')
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())
  const [showColumnMenu, setShowColumnMenu] = useState<false | 'columns' | 'density' | 'settings' | 'bulk'>(false)
  const [draggedColumn, setDraggedColumn] = useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null)
  const [localColumns, setLocalColumns] = useState<Column[]>(columns)
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({})
  const [showColumnFilter, setShowColumnFilter] = useState<string | null>(null)
  const [showColumnSettings, setShowColumnSettings] = useState(false)

  // 🔍 DEBUG: Log das colunas recebidas
  console.log('🔍 [AdvancedDataTable] Colunas recebidas:', {
    columns: columns?.length || 0,
    columnsData: columns
  })
  
  const [savingCell, setSavingCell] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [isScrolled, setIsScrolled] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(pageSize)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showFilterPanel, setShowFilterPanel] = useState(false)
  const [advancedFilters, setAdvancedFilters] = useState<ColumnFilter[]>([])
  const [isExporting, setIsExporting] = useState(false)
  const [resizingColumn, setResizingColumn] = useState<string | null>(null)
  const [resizeStartX, setResizeStartX] = useState(0)
  const [resizeStartWidth, setResizeStartWidth] = useState(0)
  const [resizePreviewWidth, setResizePreviewWidth] = useState<number | null>(null)
  const [resizePreviewX, setResizePreviewX] = useState<number | null>(null)
  const [isResizing, setIsResizing] = useState(false)
  const [tableDensity, setTableDensity] = useState<'compact' | 'comfortable' | 'spacious'>('comfortable')
  
  // ✅ SOLUÇÃO DEFINITIVA: Ref para controlar quando atualizar
  const isResizingRef = useRef(false)
  const [isResizingActive, setIsResizingActive] = useState(false)
  
  // 🔍 DEBUG: Log do estado de redimensionamento (após declaração das variáveis)
  console.log('🔍 [AdvancedDataTable] Estado de redimensionamento:', {
    resizingColumn,
    isResizing,
    localColumns: localColumns.length
  })
  const [horizontalScrollOffset, setHorizontalScrollOffset] = useState(0)
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionStart, setSelectionStart] = useState<{ rowId: string; columnId: string } | null>(null)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null) // Formato: "rowId-columnId"
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number } | null>(null)
  const [columnDropdownOpen, setColumnDropdownOpen] = useState<string | null>(null) // ID da coluna com dropdown aberto
  const [columnDropdownPosition, setColumnDropdownPosition] = useState<{ top: number; left: number } | null>(null)
  const [contextMenu, setContextMenu] = useState<{ rowId: string; x: number; y: number } | null>(null)
  const [renamingColumn, setRenamingColumn] = useState<string | null>(null) // ID da coluna sendo renomeada
  const [newColumnName, setNewColumnName] = useState('')
  
  // 🔄 SISTEMA DE UNDO/REDO
  const [history, setHistory] = useState<TableData[][]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [isUndoRedo, setIsUndoRedo] = useState(false)
  const [showAddColumnModal, setShowAddColumnModal] = useState(false)
  const [showEditColorsModal, setShowEditColorsModal] = useState(false)
  const [editingColorsColumnId, setEditingColorsColumnId] = useState<string | null>(null)
  const [addColumnStep, setAddColumnStep] = useState(1)
  const [newColumn, setNewColumn] = useState<Omit<Column, 'id'>>({
    label: '',
    key: '',
    type: 'text',
    width: 150,
    visible: true,
    sortable: true,
    editable: true
  })
  const [selectOptions, setSelectOptions] = useState<string[]>([])
  const [newOption, setNewOption] = useState('')
  const [optionColors, setOptionColors] = useState<Record<string, { background: string; text: string; border: string }>>({})
  
  const tableRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<HTMLDivElement>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const tbodyRef = useRef<HTMLTableSectionElement>(null)
  const dropdownTriggerRef = useRef<HTMLSpanElement>(null)
  
  // Toast notifications
  const { toasts, removeToast, success, error: showErrorToast } = useToast()

  // Funções para dropdown de colunas
  const handleColumnDropdown = useCallback((columnId: string, event: React.MouseEvent) => {
    event.stopPropagation()
    
    const rect = event.currentTarget.getBoundingClientRect()
    setColumnDropdownPosition({
      top: rect.bottom + window.scrollY + 4,
      left: rect.left + window.scrollX
    })
    setColumnDropdownOpen(columnId)
  }, [])

  const handleCloseColumnDropdown = useCallback(() => {
    setColumnDropdownOpen(null)
    setColumnDropdownPosition(null)
  }, [])

  const handleSortAscending = useCallback((columnId: string) => {
    const column = localColumns.find(col => col.id === columnId)
    if (column) {
      setSortColumn(column.key)
      setSortDirection('asc')
    }
    handleCloseColumnDropdown()
  }, [localColumns])

  const handleSortDescending = useCallback((columnId: string) => {
    const column = localColumns.find(col => col.id === columnId)
    if (column) {
      setSortColumn(column.key)
      setSortDirection('desc')
    }
    handleCloseColumnDropdown()
  }, [localColumns])


  const handleRenameColumn = useCallback((columnId: string) => {
    const column = localColumns.find(col => col.id === columnId)
    if (column) {
      setRenamingColumn(columnId)
      setNewColumnName(column.label)
    }
    handleCloseColumnDropdown()
  }, [localColumns])

  const handleSaveRename = useCallback(() => {
    if (renamingColumn && newColumnName.trim()) {
      const updatedColumns = localColumns.map(col =>
        col.id === renamingColumn ? { ...col, label: newColumnName.trim() } : col
      )
      setLocalColumns(updatedColumns)
      onColumnReorder?.(updatedColumns)
      success('Coluna renomeada!', `Coluna renomeada para "${newColumnName.trim()}"`)
    }
    setRenamingColumn(null)
    setNewColumnName('')
  }, [renamingColumn, newColumnName, localColumns, onColumnReorder, success])

  const handleCancelRename = useCallback(() => {
    setRenamingColumn(null)
    setNewColumnName('')
  }, [])

  const handleUnpinColumn = useCallback((columnId: string) => {
    const updatedColumns = localColumns.map(col =>
      col.id === columnId ? { ...col, pinned: false } : col
    )
    setLocalColumns(updatedColumns)
    onColumnPin?.(columnId, false)
    success('Coluna desafixada!', 'A coluna foi removida da posição fixa')
    handleCloseColumnDropdown()
  }, [localColumns, onColumnPin, success])

  // Função para excluir coluna customizada
  const handleDeleteColumn = useCallback((columnId: string) => {
    const column = localColumns.find(col => col.id === columnId)
    if (!column) return
    
    // Verificar se é uma coluna customizada (criada pelo usuário)
    if (!customColumnIds.includes(columnId)) {
      showErrorToast('Apenas colunas customizadas podem ser excluídas')
      handleCloseColumnDropdown()
      return
    }
    
    // Confirmar exclusão
    if (!window.confirm(`Tem certeza que deseja excluir a coluna "${column.label}"?\n\nEsta ação não pode ser desfeita.`)) {
      handleCloseColumnDropdown()
      return
    }
    
    // Remover do estado local
    const updatedColumns = localColumns.filter(col => col.id !== columnId)
    setLocalColumns(updatedColumns)
    
    // Chamar callback do pai (se existir)
    onColumnDelete?.(columnId)
    
    success('Coluna excluída!', `A coluna "${column.label}" foi removida com sucesso`)
    handleCloseColumnDropdown()
  }, [localColumns, customColumnIds, onColumnDelete, success, showErrorToast, handleCloseColumnDropdown])

  // Função para gerar chave automaticamente baseada no nome
  const generateKeyFromLabel = useCallback((label: string) => {
    return label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove acentos
      .replace(/[^a-z0-9\s]/g, '') // Remove caracteres especiais
      .replace(/\s+/g, '_') // Substitui espaços por underscore
      .replace(/_+/g, '_') // Remove underscores duplicados
      .replace(/^_|_$/g, '') // Remove underscores do início e fim
  }, [])

  // Função para validar se a chave é única
  const isKeyUnique = useCallback((key: string) => {
    return !localColumns.some(col => col.key === key)
  }, [localColumns])

  // Função para gerar chave única
  const generateUniqueKey = useCallback((baseKey: string) => {
    let key = baseKey
    let counter = 1
    
    while (!isKeyUnique(key)) {
      key = `${baseKey}_${counter}`
      counter++
    }
    
    return key
  }, [isKeyUnique])

  const handleAddColumn = useCallback(() => {
    if (newColumn.label.trim() && newColumn.key.trim()) {
      // Verificar se a chave é única
      if (!isKeyUnique(newColumn.key)) {
        showErrorToast('Chave duplicada!', 'Esta chave já existe. Escolha uma chave diferente.')
        return
      }

      const columnToAdd = {
        ...newColumn,
        id: `col_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...(newColumn.type === 'select' && selectOptions.length > 0 ? { options: selectOptions } : {}),
        ...(Object.keys(optionColors).length > 0 ? { colorConfig: optionColors } : {})
      }
      
      const updatedColumns = [...localColumns, columnToAdd]
      setLocalColumns(updatedColumns)
      
      // Incluir opções e cores no callback
      const columnData = {
        ...newColumn,
        ...(newColumn.type === 'select' && selectOptions.length > 0 ? { options: selectOptions } : {}),
        ...(Object.keys(optionColors).length > 0 ? { colorConfig: optionColors } : {})
      }
      
      
      onColumnAdd?.(columnData)
      success('Coluna adicionada!', `Coluna "${newColumn.label}" foi adicionada com sucesso`)
      
      // Reset form
      setNewColumn({
        label: '',
        key: '',
        type: 'text',
        width: 150,
        visible: true,
        sortable: true,
        editable: true
      })
      setSelectOptions([])
      setNewOption('')
      setOptionColors({})
      setAddColumnStep(1)
      setShowAddColumnModal(false)
    }
  }, [newColumn, localColumns, selectOptions, optionColors, onColumnAdd, success, isKeyUnique, showErrorToast])

  const handleCancelAddColumn = useCallback(() => {
    setNewColumn({
      label: '',
      key: '',
      type: 'text',
      width: 150,
      visible: true,
      sortable: true,
      editable: true
    })
    setSelectOptions([])
    setNewOption('')
    setOptionColors({})
    setAddColumnStep(1)
    setShowAddColumnModal(false)
  }, [])

  // Funções para navegar entre os steps
  const handleNextStep = useCallback(() => {
    if (addColumnStep < 3) {
      setAddColumnStep(prev => prev + 1)
    }
  }, [addColumnStep])

  const handlePrevStep = useCallback(() => {
    if (addColumnStep > 1) {
      setAddColumnStep(prev => prev - 1)
    }
  }, [addColumnStep])

  // Funções para gerenciar opções de seleção
  const [openColorDropdownIndex, setOpenColorDropdownIndex] = useState<number | null>(null)

  const handleAddOption = useCallback(() => {
    if (newOption.trim() && !selectOptions.includes(newOption.trim())) {
      const trimmedOption = newOption.trim()
      setSelectOptions(prev => [...prev, trimmedOption])
      
      // Atribuir cor automaticamente da paleta (próxima cor disponível)
      const colorIndex = selectOptions.length % COLOR_PRESETS.length
      const defaultColor = COLOR_PRESETS[colorIndex]
      setOptionColors(prev => ({
        ...prev,
        [trimmedOption]: {
          background: defaultColor.background,
          text: defaultColor.text,
          border: defaultColor.border
        }
      }))
      
      setNewOption('')
    }
  }, [newOption, selectOptions])

  const handleRemoveOption = useCallback((index: number) => {
    setSelectOptions(prev => prev.filter((_, i) => i !== index))
  }, [])

  const handleAddOptionOnEnter = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddOption()
    }
  }, [handleAddOption])

  // Handler para mudança do nome da coluna (auto-gera chave)
  const handleLabelChange = useCallback((label: string) => {
    const generatedKey = generateKeyFromLabel(label)
    const uniqueKey = generateUniqueKey(generatedKey)
    
    setNewColumn(prev => ({
      ...prev,
      label,
      key: uniqueKey
    }))
  }, [generateKeyFromLabel, generateUniqueKey])

  // Fechar/impedir dropdowns se um modal global estiver aberto
  useEffect(() => {
    if (showAddColumnModal || showEditColorsModal) {
      setOpenDropdown(null)
    }
  }, [showAddColumnModal, showEditColorsModal])

  // Handler para mudança manual da chave
  const handleKeyChange = useCallback((key: string) => {
    setNewColumn(prev => ({
      ...prev,
      key
    }))
  }, [])

  // Atualizar colunas locais quando props mudarem
  useEffect(() => {
    console.log('🔄 [AdvancedDataTable] Atualizando colunas locais:', {
      columns: columns?.length || 0,
      columnsData: columns
    })
    console.log('🔄 [AdvancedDataTable] Estado atual localColumns:', localColumns)
    console.log('🔄 [AdvancedDataTable] isResizingActive:', isResizingActive)
    console.log('🔄 [AdvancedDataTable] resizingColumn:', resizingColumn)
    console.log('🔄 [AdvancedDataTable] isResizing:', isResizing)
    
    // ✅ SOLUÇÃO RADICAL: Desabilitar completamente durante redimensionamento
    if (!isResizingActive && !resizingColumn && !isResizing) {
      console.log('🔄 [AdvancedDataTable] Atualizando colunas (não redimensionando)')
      
      // ✅ NOVO: Restaurar larguras do localStorage
      if (formId && columns) {
        try {
          const storageKey = `columnWidths_${formId}`
          const savedWidths = JSON.parse(localStorage.getItem(storageKey) || '{}')
          
          if (Object.keys(savedWidths).length > 0) {
            console.log('💾 [AdvancedDataTable] Restaurando larguras do localStorage:', {
              formId,
              storageKey,
              savedWidths
            })
            
            const columnsWithWidths = columns.map(col => ({
              ...col,
              width: savedWidths[col.id] || col.width
            }))
            
            setLocalColumns(columnsWithWidths)
            return
          }
        } catch (error) {
          console.error('❌ [AdvancedDataTable] Erro ao restaurar larguras do localStorage:', error)
        }
      }
      
      setLocalColumns(columns)
    } else {
      console.log('🔄 [AdvancedDataTable] Ignorando atualização (redimensionando)')
    }
    
    console.log('🔄 [AdvancedDataTable] Colunas atualizadas para:', columns)
  }, [columns, isResizingActive, resizingColumn, isResizing])

  // Debounce na busca (500ms)
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchTerm])

  // Filtrar e ordenar dados (com debounce)
  const filteredAndSortedData = useMemo(() => {
    let filtered = data

    // Filtro por busca (usando termo com debounce)
    if (debouncedSearchTerm) {
      filtered = filtered.filter(row =>
        Object.values(row).some(value =>
          String(value).toLowerCase().includes(debouncedSearchTerm.toLowerCase())
        )
      )
    }

    // Filtros por coluna (filtros rápidos inline)
    Object.entries(columnFilters).forEach(([columnKey, filterValue]) => {
      if (filterValue) {
        filtered = filtered.filter(row =>
          String(row[columnKey] || '').toLowerCase().includes(filterValue.toLowerCase())
        )
      }
    })

    // Filtros avançados
    advancedFilters.forEach(filter => {
      const { columnKey, operator, value, value2 } = filter
      
      filtered = filtered.filter(row => {
        const cellValue = row[columnKey]
        const cellStr = String(cellValue || '').toLowerCase()
        const filterValueLower = String(value || '').toLowerCase()
        
        switch (operator) {
          case 'contains':
            return cellStr.includes(filterValueLower)
          case 'equals':
            return cellStr === filterValueLower
          case 'startsWith':
            return cellStr.startsWith(filterValueLower)
          case 'endsWith':
            return cellStr.endsWith(filterValueLower)
          case 'greaterThan':
            return Number(cellValue) > Number(value)
          case 'lessThan':
            return Number(cellValue) < Number(value)
          case 'between':
            return Number(cellValue) >= Number(value) && Number(cellValue) <= Number(value2)
          case 'isEmpty':
            return !cellValue || cellStr === ''
          case 'isNotEmpty':
            return cellValue && cellStr !== ''
          default:
            return true
        }
      })
    })

    // Ordenação
    if (sortColumn) {
      filtered = [...filtered].sort((a, b) => {
        const aVal = a[sortColumn]
        const bVal = b[sortColumn]
        
        if (aVal === bVal) return 0
        
        const comparison = aVal < bVal ? -1 : 1
        return sortDirection === 'asc' ? comparison : -comparison
      })
    }

    return filtered
  }, [data, debouncedSearchTerm, columnFilters, advancedFilters, sortColumn, sortDirection])

  const handleDownloadColumn = useCallback((columnId: string) => {
    const column = localColumns.find(col => col.id === columnId)
    if (column) {
      // Exportar apenas a coluna específica
      const columnData = filteredAndSortedData.map(row => ({
        id: row.id,
        [column.label]: row[column.key]
      }))
      
      exportData(
        columnData,
        [{ id: column.id, label: column.label, key: column.key, type: column.type }],
        'csv',
        `${column.label}_dados`,
        `Dados da coluna ${column.label}`
      )
    }
    handleCloseColumnDropdown()
  }, [localColumns, filteredAndSortedData, handleCloseColumnDropdown])

  // Colunas visíveis ordenadas (pinned primeiro)
  const visibleColumns = useMemo(() => {
    return localColumns
      .filter(col => col.visible !== false)
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1
        if (!a.pinned && b.pinned) return 1
        return 0
      })
  }, [localColumns])

  // Virtual scrolling horizontal - renderizar apenas colunas visíveis no viewport
  const visibleColumnsInViewport = useMemo(() => {
    // Se houver poucas colunas (< 15), renderizar todas
    if (visibleColumns.length < 15) {
      return visibleColumns
    }

    // Calcular quais colunas estão visíveis no viewport horizontal
    const viewportWidth = tableRef.current?.clientWidth || 1000
    let accumulatedWidth = 0
    const columnsToRender: typeof visibleColumns = []
    
    // Sempre incluir colunas fixadas
    const pinnedColumns = visibleColumns.filter(col => col.pinned)
    const unpinnedColumns = visibleColumns.filter(col => !col.pinned)
    
    // Adicionar colunas fixadas
    pinnedColumns.forEach(col => {
      columnsToRender.push(col)
      accumulatedWidth += col.width || 200
    })
    
    // Calcular índice de início baseado no scroll
    let startColumnIndex = 0
    let offsetWidth = 0
    
    for (let i = 0; i < unpinnedColumns.length; i++) {
      const colWidth = unpinnedColumns[i].width || 200
      if (offsetWidth + colWidth > horizontalScrollOffset) {
        startColumnIndex = Math.max(0, i - 2) // Buffer de 2 colunas antes
        break
      }
      offsetWidth += colWidth
    }
    
    // Renderizar colunas visíveis + buffer
    for (let i = startColumnIndex; i < unpinnedColumns.length; i++) {
      const col = unpinnedColumns[i]
      columnsToRender.push(col)
      accumulatedWidth += col.width || 200
      
      // Parar quando ultrapassar o viewport + buffer
      if (accumulatedWidth > horizontalScrollOffset + viewportWidth + 400) {
        break
      }
    }
    
    return columnsToRender
  }, [visibleColumns, horizontalScrollOffset])

  // Altura estimada da linha baseada na densidade
  const getRowHeight = useCallback(() => {
    switch (tableDensity) {
      case 'compact':
        return 48  // py-2 = 0.5rem top + 0.5rem bottom + conteúdo
      case 'spacious':
        return 72  // py-4 = 1rem top + 1rem bottom + conteúdo
      case 'comfortable':
      default:
        return 60  // py-3 = 0.75rem top + 0.75rem bottom + conteúdo
    }
  }, [tableDensity])

  // Dados para renderização (com ou sem paginação)
  const dataToRender = useMemo(() => {
    if (!showPagination) return filteredAndSortedData
    
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredAndSortedData.slice(startIndex, endIndex)
  }, [filteredAndSortedData, currentPage, itemsPerPage, showPagination])

  // Paginação (mantendo compatibilidade com código existente)
  const paginatedData = dataToRender

  const totalPages = useMemo(() => {
    if (!showPagination) return 1
    return Math.ceil(filteredAndSortedData.length / itemsPerPage)
  }, [filteredAndSortedData.length, itemsPerPage, showPagination])

  // Configurar virtualização
  const rowVirtualizer = useVirtualizer({
    count: enableVirtualization ? dataToRender.length : 0,
    getScrollElement: () => tableRef.current,
    estimateSize: getRowHeight,
    overscan: 5, // Renderizar 5 linhas extras acima e abaixo para scroll suave
    enabled: enableVirtualization && !showPagination && dataToRender.length > 20
  })

  const pageRange = useMemo(() => {
    const range = []
    const maxPages = 7 // Mostrar no máximo 7 botões de página
    
    if (totalPages <= maxPages) {
      for (let i = 1; i <= totalPages; i++) {
        range.push(i)
      }
    } else {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) range.push(i)
        range.push('...')
        range.push(totalPages)
      } else if (currentPage >= totalPages - 3) {
        range.push(1)
        range.push('...')
        for (let i = totalPages - 4; i <= totalPages; i++) range.push(i)
      } else {
        range.push(1)
        range.push('...')
        for (let i = currentPage - 1; i <= currentPage + 1; i++) range.push(i)
        range.push('...')
        range.push(totalPages)
      }
    }
    
    return range
  }, [currentPage, totalPages])

  const handleSort = (columnId: string) => {
    if (sortColumn === columnId) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortColumn(columnId)
      setSortDirection('asc')
    }
  }

  const validateField = useCallback((columnId: string, value: any): string | null => {
    const column = localColumns.find(col => col.id === columnId)
    
    if (!column) {
      console.log('❌ [AdvancedDataTable] Coluna não encontrada:', columnId)
      return null
    }

    // Só validar se o valor não estiver vazio (permitir campos vazios)
    if (value === null || value === undefined || value === '' || (typeof value === 'string' && value.trim() === '')) {
      console.log('✅ [AdvancedDataTable] Campo vazio - permitindo')
      return null // Permitir valores vazios
    }
    
    // Mapear tipos do FormBuilder para validação
    let result
    switch (column.type) {
      case 'email':
        result = validateEmail(value)
        if (!result.isValid) return result.error || 'Email inválido'
        break
      
      case 'number':
        if (isNaN(Number(value))) {
          return 'Deve ser um número válido'
        }
        break
      
      case 'date':
        result = validateDate(value)
        if (!result.isValid) return result.error || 'Data inválida'
        break
      
      case 'phone':
        const phoneDigits = value.replace(/\D/g, '')
        if (phoneDigits.length < 10 || phoneDigits.length > 11) {
          return 'Telefone deve ter 10 ou 11 dígitos'
        }
        break
      
      case 'cpf':
        const cpfDigits = value.replace(/\D/g, '')
        if (cpfDigits.length !== 11) {
          return 'CPF deve ter 11 dígitos'
        }
        break
      
      case 'cnpj':
        const cnpjDigits = value.replace(/\D/g, '')
        if (cnpjDigits.length !== 14) {
          return 'CNPJ deve ter 14 dígitos'
        }
        break
      
      case 'cep':
        const cepDigits = value.replace(/\D/g, '')
        if (cepDigits.length !== 8) {
          return 'CEP deve ter 8 dígitos'
        }
        break
      
      case 'url':
        if (!value.startsWith('http://') && !value.startsWith('https://')) {
          return 'URL deve começar com http:// ou https://'
        }
        break
      
      case 'select':
      case 'status':
      case 'radio':
      case 'checkbox':
        // Validar apenas se houver opções definidas
        if (column.options && column.options.length > 0) {
          const optionsAsString = column.options.map(String)
          if (!optionsAsString.includes(String(value))) {
          return `Valor deve ser uma das opções: ${column.options.join(', ')}`
          }
        }
        break
      
      // Tipos que não precisam validação específica
      case 'text':
      case 'textarea':
      case 'file':
      case 'signature':
      case 'table':
      case 'rating':
      case 'image':
      default:
        return null
    }

    return null
  }, [localColumns])

  const handleCellMouseDown = useCallback((
    e: React.MouseEvent, 
    rowId: string, 
    columnId: string, 
    isEditable: boolean
  ) => {
    if (!isEditable) return
    
    const cellKey = `${rowId}-${columnId}`
    
    // Se estiver em modo de edição na mesma célula, não fazer nada (deixar o dropdown funcionar)
    if (editingCell && editingCell.rowId === rowId && editingCell.columnId === columnId) {
      return
    }
    
    // Desabilitar seleção de texto quando usar Shift ou arrastar
    if (e.shiftKey || isSelecting) {
      e.preventDefault()
    }
    
    // Prevenir propagação
    e.stopPropagation()
    
    // Ctrl/Cmd + Click: adicionar/remover célula da seleção
    if (e.ctrlKey || e.metaKey) {
      const newSelected = new Set(selectedCells)
      if (newSelected.has(cellKey)) {
        newSelected.delete(cellKey)
      } else {
        newSelected.add(cellKey)
      }
      setSelectedCells(newSelected)
      setLastSelectedCell({ rowId, columnId })
      setEditingCell(null)
      return
    }
    
    // Shift + Click: selecionar range de células
    if (e.shiftKey && lastSelectedCell) {
      const newSelected = new Set<string>()
      
      // Encontrar índices das linhas e colunas
      const rows = paginatedData.map(r => r.id)
      const cols = visibleColumns.map(c => c.id)
      
      const startRowIdx = rows.indexOf(lastSelectedCell.rowId)
      const endRowIdx = rows.indexOf(rowId)
      const startColIdx = cols.indexOf(lastSelectedCell.columnId)
      const endColIdx = cols.indexOf(columnId)
      
      const minRow = Math.min(startRowIdx, endRowIdx)
      const maxRow = Math.max(startRowIdx, endRowIdx)
      const minCol = Math.min(startColIdx, endColIdx)
      const maxCol = Math.max(startColIdx, endColIdx)
      
      // Selecionar todas as células no range
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          if (rows[r] && cols[c]) {
            newSelected.add(`${rows[r]}-${cols[c]}`)
          }
        }
      }
      
      setSelectedCells(newSelected)
      setEditingCell(null)
      return
    }
    
    // Iniciar seleção com drag (arrastar mouse)
    setIsSelecting(true)
    setSelectionStart({ rowId, columnId })
    setSelectedCells(new Set([cellKey]))
    setLastSelectedCell({ rowId, columnId })
    setEditingCell(null)
  }, [selectedCells, lastSelectedCell, paginatedData, visibleColumns, editingCell])
  
  const handleCellMouseEnter = useCallback((
    rowId: string, 
    columnId: string
  ) => {
    // Se está arrastando, atualizar seleção
    if (isSelecting && selectionStart) {
      const rows = paginatedData.map(r => r.id)
      const cols = visibleColumns.map(c => c.id)
      
      const startRowIdx = rows.indexOf(selectionStart.rowId)
      const endRowIdx = rows.indexOf(rowId)
      const startColIdx = cols.indexOf(selectionStart.columnId)
      const endColIdx = cols.indexOf(columnId)
      
      const minRow = Math.min(startRowIdx, endRowIdx)
      const maxRow = Math.max(startRowIdx, endRowIdx)
      const minCol = Math.min(startColIdx, endColIdx)
      const maxCol = Math.max(startColIdx, endColIdx)
      
      const newSelected = new Set<string>()
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          if (rows[r] && cols[c]) {
            newSelected.add(`${rows[r]}-${cols[c]}`)
          }
        }
      }
      
      setSelectedCells(newSelected)
      setLastSelectedCell({ rowId, columnId })
    }
  }, [isSelecting, selectionStart, paginatedData, visibleColumns])
  
  const handleCellMouseUp = useCallback(() => {
    setIsSelecting(false)
    setSelectionStart(null)
  }, [])
  
  // Mouse up global para finalizar seleção
  useEffect(() => {
    const handleMouseUp = () => {
      if (isSelecting) {
        setIsSelecting(false)
        setSelectionStart(null)
      }
    }
    
    document.addEventListener('mouseup', handleMouseUp)
    return () => document.removeEventListener('mouseup', handleMouseUp)
  }, [isSelecting])
  
  // Função para entrar em modo de edição (duplo clique)
  const handleCellDoubleClick = useCallback((
    rowId: string, 
    columnId: string, 
    currentValue: any
  ) => {
    // Verificar se a coluna é editável
    const column = localColumns.find(col => col.id === columnId)
    if (!column || column.editable === false) {
      showErrorToast('Esta coluna não pode ser editada')
      return
    }
    
    setEditingCell({ rowId, columnId })
    setEditValue(String(currentValue || ''))
    setSelectedCells(new Set())
    setLastSelectedCell(null)
  }, [localColumns, showErrorToast])

  const handleEdit = useCallback((rowId: string, columnId: string, currentValue: any) => {
    // Verificar se a coluna é editável
    const column = localColumns.find(col => col.id === columnId)
    if (!column || column.editable === false) {
      showErrorToast('Esta coluna não pode ser editada')
      return
    }
    
    setEditingCell({ rowId, columnId })
    setEditValue(String(currentValue || ''))
    setSelectedCells(new Set())
    setLastSelectedCell(null)
    setValidationErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[`${rowId}-${columnId}`]
      return newErrors
    })
  }, [localColumns, showErrorToast])

  const handleSaveEdit = useCallback(async () => {
    if (!editingCell || !onDataChange) return

    const errorKey = `${editingCell.rowId}-${editingCell.columnId}`
    console.log('🔍 [AdvancedDataTable] Validando campo:', { 
      columnId: editingCell.columnId, 
      value: editValue,
      localColumns: localColumns.map(col => ({ id: col.id, type: col.type, label: col.label }))
    })
    
    const validationError = validateField(editingCell.columnId, editValue)
    if (validationError) {
      setValidationErrors(prev => ({ ...prev, [errorKey]: validationError }))
      showErrorToast('Erro de validação', validationError)
      return
    }

    setSavingCell(errorKey)
    
    try {
      await onDataChange(editingCell.rowId, editingCell.columnId, editValue)
      setEditingCell(null)
      setEditValue('')
      setValidationErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[errorKey]
        return newErrors
      })
      success('Salvo!', 'Alteração salva com sucesso.')
    } catch (error) {
      setValidationErrors(prev => ({ 
        ...prev, 
        [errorKey]: 'Erro ao salvar. Tente novamente.' 
      }))
      showErrorToast('Erro ao salvar', 'Não foi possível salvar as alterações.')
    } finally {
      setSavingCell(null)
    }
  }, [editingCell, editValue, onDataChange, validateField, success, showErrorToast])

  const handleCancelEdit = useCallback(() => {
    if (editingCell) {
      const errorKey = `${editingCell.rowId}-${editingCell.columnId}`
      setValidationErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[errorKey]
        return newErrors
      })
    }
    setEditingCell(null)
    setEditValue('')
    setSelectedCells(new Set())
    setLastSelectedCell(null)
  }, [editingCell])
  
  // Fechar seleção e dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      
      // ✅ CORREÇÃO: Não fechar dropdown se clicar dentro dele
      if (target.closest('[data-dropdown-content]')) {
        return
      }
      
      // Fechar dropdown de status se clicar fora
      if (openDropdown && !target.closest('.status-dropdown') && !target.closest('[data-dropdown-trigger]')) {
        setOpenDropdown(null)
        setDropdownPosition(null)
      }
      
      // Fechar dropdown de coluna se clicar fora
      if (columnDropdownOpen && !target.closest('.column-dropdown') && !target.closest('[data-column-dropdown-trigger]')) {
        handleCloseColumnDropdown()
      }
      
      // Fechar context menu se clicar fora
      if (contextMenu && !target.closest('.row-context-menu')) {
        setContextMenu(null)
      }
      
      // Fechar seleção se clicar fora da tabela
      if (!target.closest('td') && !editingCell) {
        setSelectedCells(new Set())
        setLastSelectedCell(null)
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [editingCell, openDropdown, columnDropdownOpen, contextMenu, handleCloseColumnDropdown])
  
  // 🔄 FUNÇÕES DE UNDO/REDO
  const saveToHistory = useCallback((newData: TableData[]) => {
    if (isUndoRedo) return // Não salvar durante undo/redo
    
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1) // Remove histórico futuro
      newHistory.push([...newData]) // Adiciona novo estado
      
      // Limitar histórico a 50 estados
      if (newHistory.length > 50) {
        return newHistory.slice(-50)
      }
      return newHistory
    })
    setHistoryIndex(prev => Math.min(prev + 1, 49))
  }, [historyIndex, isUndoRedo])

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      setIsUndoRedo(true)
      const previousData = history[historyIndex - 1]
      setHistoryIndex(prev => prev - 1)
      
      // Aplicar dados anteriores
      if (onDataChange) {
        // Simular mudanças para cada célula diferente
        const currentData = filteredAndSortedData
        previousData.forEach((prevRow, index) => {
          const currentRow = currentData[index]
          if (currentRow && prevRow) {
            Object.keys(prevRow).forEach(key => {
              if (prevRow[key] !== currentRow[key]) {
                onDataChange(prevRow.id, key, prevRow[key])
              }
            })
          }
        })
      }
      
      success('Desfeito!', 'Alteração desfeita com sucesso')
      setTimeout(() => setIsUndoRedo(false), 100)
    }
  }, [history, historyIndex, filteredAndSortedData, onDataChange, success])

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setIsUndoRedo(true)
      const nextData = history[historyIndex + 1]
      setHistoryIndex(prev => prev + 1)
      
      // Aplicar dados futuros
      if (onDataChange) {
        const currentData = filteredAndSortedData
        nextData.forEach((nextRow, index) => {
          const currentRow = currentData[index]
          if (currentRow && nextRow) {
            Object.keys(nextRow).forEach(key => {
              if (nextRow[key] !== currentRow[key]) {
                onDataChange(nextRow.id, key, nextRow[key])
              }
            })
          }
        })
      }
      
      success('Refeito!', 'Alteração refeita com sucesso')
      setTimeout(() => setIsUndoRedo(false), 100)
    }
  }, [history, historyIndex, filteredAndSortedData, onDataChange, success])

  // 🔄 FUNÇÕES DE AÇÕES EM LINHAS
  const handleDeleteRow = useCallback((rowId: string) => {
    if (onRowDelete) {
      onRowDelete(rowId)
      success('Linha deletada!', 'Linha removida com sucesso')
    }
  }, [onRowDelete, success])

  const handleDuplicateRow = useCallback((rowId: string) => {
    if (onRowDuplicate) {
      onRowDuplicate(rowId)
      success('Linha duplicada!', 'Linha duplicada com sucesso')
    }
  }, [onRowDuplicate, success])

  const handleMoveRow = useCallback((rowId: string, direction: 'up' | 'down') => {
    if (onRowMove) {
      onRowMove(rowId, direction)
      success(`Linha movida ${direction === 'up' ? 'para cima' : 'para baixo'}!`, 'Posição da linha atualizada')
    }
  }, [onRowMove, success])

  // 🔄 FUNÇÕES DE AÇÕES EM LOTE
  const handleBulkDelete = useCallback(() => {
    if (selectedRows.size === 0) return
    
    const confirmMessage = `Tem certeza que deseja deletar ${selectedRows.size} linha(s) selecionada(s)?`
    if (window.confirm(confirmMessage)) {
      Array.from(selectedRows).forEach(rowId => {
        handleDeleteRow(rowId)
      })
      setSelectedRows(new Set())
      onSelectionChange?.([])
      success('Ação em lote concluída!', `${selectedRows.size} linha(s) deletada(s)`)
    }
  }, [selectedRows, handleDeleteRow, onSelectionChange, success])

  const handleBulkDuplicate = useCallback(() => {
    if (selectedRows.size === 0) return
    
    Array.from(selectedRows).forEach(rowId => {
      handleDuplicateRow(rowId)
    })
    success('Ação em lote concluída!', `${selectedRows.size} linha(s) duplicada(s)`)
  }, [selectedRows, handleDuplicateRow, success])

  const handleBulkMove = useCallback((direction: 'up' | 'down') => {
    if (selectedRows.size === 0) return
    
    Array.from(selectedRows).forEach(rowId => {
      handleMoveRow(rowId, direction)
    })
    success('Ação em lote concluída!', `${selectedRows.size} linha(s) movida(s) ${direction === 'up' ? 'para cima' : 'para baixo'}`)
  }, [selectedRows, handleMoveRow, success])

  const handleBulkClear = useCallback(() => {
    if (selectedRows.size === 0) return
    
    const confirmMessage = `Tem certeza que deseja limpar todas as células das ${selectedRows.size} linha(s) selecionada(s)?`
    if (window.confirm(confirmMessage)) {
      Array.from(selectedRows).forEach(rowId => {
        visibleColumns.forEach(column => {
          if (column.editable !== false && onDataChange) {
            onDataChange(rowId, column.key, '')
          }
        })
      })
      success('Ação em lote concluída!', `${selectedRows.size} linha(s) limpa(s)`)
    }
  }, [selectedRows, visibleColumns, onDataChange, success])
  
  // Copy/Paste e navegação com teclado estilo Excel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo: Ctrl+Z
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey && !editingCell) {
        e.preventDefault()
        handleUndo()
        return
      }
      
      // Redo: Ctrl+Y ou Ctrl+Shift+Z
      if (((e.ctrlKey || e.metaKey) && e.key === 'y') || 
          ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) && !editingCell) {
        e.preventDefault()
        handleRedo()
        return
      }
      
      // Copy: Ctrl+C
      if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !editingCell && selectedCells.size > 0) {
        e.preventDefault()
        
        // Coletar dados das células selecionadas
        const rows = paginatedData.map(r => r.id)
        const cols = visibleColumns.map(c => c.id)
        
        const cellData = Array.from(selectedCells).map(cellKey => {
          const [rowId, columnId] = cellKey.split('-')
          const row = paginatedData.find(r => r.id === rowId)
          const column = visibleColumns.find(c => c.id === columnId)
          return { rowId, columnId, value: row?.[column?.key || ''] || '', rowIdx: rows.indexOf(rowId), colIdx: cols.indexOf(columnId) }
        })
        
        // Organizar em formato de tabela (TSV - Tab Separated Values)
        const minRow = Math.min(...cellData.map(c => c.rowIdx))
        const maxRow = Math.max(...cellData.map(c => c.rowIdx))
        const minCol = Math.min(...cellData.map(c => c.colIdx))
        const maxCol = Math.max(...cellData.map(c => c.colIdx))
        
        const tableText: string[][] = []
        for (let r = minRow; r <= maxRow; r++) {
          const rowData: string[] = []
          for (let c = minCol; c <= maxCol; c++) {
            const cell = cellData.find(cd => cd.rowIdx === r && cd.colIdx === c)
            rowData.push(cell ? String(cell.value) : '')
          }
          tableText.push(rowData)
        }
        
        const tsvText = tableText.map(row => row.join('\t')).join('\n')
        
        // Copiar para clipboard
        navigator.clipboard.writeText(tsvText).then(() => {
          success('Copiado!', `${selectedCells.size} célula(s) copiada(s)`)
        }).catch(err => {
          console.error('Erro ao copiar:', err)
          showErrorToast('Erro ao copiar para área de transferência')
        })
        
        return
      }
      
      // Paste: Ctrl+V
      if ((e.ctrlKey || e.metaKey) && e.key === 'v' && !editingCell && selectedCells.size > 0) {
        e.preventDefault()
        
        navigator.clipboard.readText().then(text => {
          // Pegar primeira célula selecionada como ponto de início
          const firstCellKey = Array.from(selectedCells)[0]
          const [startRowId, startColId] = firstCellKey.split('-')
          
          const rows = paginatedData.map(r => r.id)
          const cols = visibleColumns.map(c => c.id)
          
          const startRowIdx = rows.indexOf(startRowId)
          const startColIdx = cols.indexOf(startColId)
          
          // Parse TSV
          const pasteData = text.split('\n').map(line => line.split('\t'))
          
          // Aplicar dados
          let pastedCount = 0
          pasteData.forEach((rowData, rOffset) => {
            rowData.forEach((cellValue, cOffset) => {
              const targetRowIdx = startRowIdx + rOffset
              const targetColIdx = startColIdx + cOffset
              
              if (targetRowIdx < rows.length && targetColIdx < cols.length) {
                const targetRowId = rows[targetRowIdx]
                const targetColId = cols[targetColIdx]
                const targetColumn = visibleColumns.find(c => c.id === targetColId)
                
                if (targetColumn && targetColumn.editable !== false && onDataChange) {
                  onDataChange(targetRowId, targetColumn.key, cellValue)
                  pastedCount++
                }
              }
            })
          })
          
          success('Colado!', `${pastedCount} célula(s) atualizada(s)`)
        }).catch(err => {
          console.error('Erro ao colar:', err)
          showErrorToast('Erro ao ler da área de transferência')
        })
        
        return
      }
      
      // Move row up: Ctrl+Up
      if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowUp' && lastSelectedCell) {
        e.preventDefault()
        handleMoveRow(lastSelectedCell.rowId, 'up')
        return
      }
      
      // Move row down: Ctrl+Down
      if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowDown' && lastSelectedCell) {
        e.preventDefault()
        handleMoveRow(lastSelectedCell.rowId, 'down')
        return
      }
      
      // Select all: Ctrl+A
      if ((e.ctrlKey || e.metaKey) && e.key === 'a' && !editingCell) {
        e.preventDefault()
        const allCells = new Set<string>()
        paginatedData.forEach(row => {
          visibleColumns.forEach(column => {
            allCells.add(`${row.id}-${column.id}`)
          })
        })
        setSelectedCells(allCells)
        success('Tudo selecionado!', `${allCells.size} célula(s) selecionada(s)`)
        return
      }
      
      // Bulk delete: Ctrl+Shift+D
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'd' && !editingCell && selectedRows.size > 0) {
        e.preventDefault()
        handleBulkDelete()
        return
      }
      
      // Bulk duplicate: Ctrl+Shift+Insert
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Insert' && !editingCell && selectedRows.size > 0) {
        e.preventDefault()
        handleBulkDuplicate()
        return
      }
      
      // Bulk clear: Ctrl+Shift+Delete
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Delete' && !editingCell && selectedRows.size > 0) {
        e.preventDefault()
        handleBulkClear()
        return
      }
      
      // Navegação e outras teclas
      if (editingCell || selectedCells.size === 0) return
      if (!lastSelectedCell) return
      
      const rows = paginatedData.map(r => r.id)
      const cols = visibleColumns.map(c => c.id)
      
      const currentRowIdx = rows.indexOf(lastSelectedCell.rowId)
      const currentColIdx = cols.indexOf(lastSelectedCell.columnId)
      
      let newRowIdx = currentRowIdx
      let newColIdx = currentColIdx
      
      // Navegação com setas
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault()
          newRowIdx = Math.max(0, currentRowIdx - 1)
          
          // Se Shift pressionado, expandir seleção
          if (e.shiftKey && selectedCells.size > 0) {
            const firstCell = Array.from(selectedCells)[0]
            const [firstRowId, firstColId] = firstCell.split('-')
            const firstRowIdx = rows.indexOf(firstRowId)
            const firstColIdx = cols.indexOf(firstColId)
            
            const minRow = Math.min(firstRowIdx, newRowIdx)
            const maxRow = Math.max(firstRowIdx, newRowIdx)
            const minCol = Math.min(firstColIdx, currentColIdx)
            const maxCol = Math.max(firstColIdx, currentColIdx)
            
            const rangeSelected = new Set<string>()
            for (let r = minRow; r <= maxRow; r++) {
              for (let c = minCol; c <= maxCol; c++) {
                if (rows[r] && cols[c]) {
                  rangeSelected.add(`${rows[r]}-${cols[c]}`)
                }
              }
            }
            setSelectedCells(rangeSelected)
            setLastSelectedCell({ rowId: rows[newRowIdx], columnId: cols[currentColIdx] })
            return
          }
          break
        case 'ArrowDown':
          e.preventDefault()
          newRowIdx = Math.min(rows.length - 1, currentRowIdx + 1)
          
          // Se Shift pressionado, expandir seleção
          if (e.shiftKey && selectedCells.size > 0) {
            const firstCell = Array.from(selectedCells)[0]
            const [firstRowId, firstColId] = firstCell.split('-')
            const firstRowIdx = rows.indexOf(firstRowId)
            const firstColIdx = cols.indexOf(firstColId)
            
            const minRow = Math.min(firstRowIdx, newRowIdx)
            const maxRow = Math.max(firstRowIdx, newRowIdx)
            const minCol = Math.min(firstColIdx, currentColIdx)
            const maxCol = Math.max(firstColIdx, currentColIdx)
            
            const rangeSelected = new Set<string>()
            for (let r = minRow; r <= maxRow; r++) {
              for (let c = minCol; c <= maxCol; c++) {
                if (rows[r] && cols[c]) {
                  rangeSelected.add(`${rows[r]}-${cols[c]}`)
                }
              }
            }
            setSelectedCells(rangeSelected)
            setLastSelectedCell({ rowId: rows[newRowIdx], columnId: cols[currentColIdx] })
            return
          }
          break
        case 'ArrowLeft':
          e.preventDefault()
          newColIdx = Math.max(0, currentColIdx - 1)
          
          // Se Shift pressionado, expandir seleção
          if (e.shiftKey && selectedCells.size > 0) {
            const firstCell = Array.from(selectedCells)[0]
            const [firstRowId, firstColId] = firstCell.split('-')
            const firstRowIdx = rows.indexOf(firstRowId)
            const firstColIdx = cols.indexOf(firstColId)
            
            const minRow = Math.min(firstRowIdx, currentRowIdx)
            const maxRow = Math.max(firstRowIdx, currentRowIdx)
            const minCol = Math.min(firstColIdx, newColIdx)
            const maxCol = Math.max(firstColIdx, newColIdx)
            
            const rangeSelected = new Set<string>()
            for (let r = minRow; r <= maxRow; r++) {
              for (let c = minCol; c <= maxCol; c++) {
                if (rows[r] && cols[c]) {
                  rangeSelected.add(`${rows[r]}-${cols[c]}`)
                }
              }
            }
            setSelectedCells(rangeSelected)
            setLastSelectedCell({ rowId: rows[currentRowIdx], columnId: cols[newColIdx] })
            return
          }
          break
        case 'ArrowRight':
          e.preventDefault()
          newColIdx = Math.min(cols.length - 1, currentColIdx + 1)
          
          // Se Shift pressionado, expandir seleção
          if (e.shiftKey && selectedCells.size > 0) {
            const firstCell = Array.from(selectedCells)[0]
            const [firstRowId, firstColId] = firstCell.split('-')
            const firstRowIdx = rows.indexOf(firstRowId)
            const firstColIdx = cols.indexOf(firstColId)
            
            const minRow = Math.min(firstRowIdx, currentRowIdx)
            const maxRow = Math.max(firstRowIdx, currentRowIdx)
            const minCol = Math.min(firstColIdx, newColIdx)
            const maxCol = Math.max(firstColIdx, newColIdx)
            
            const rangeSelected = new Set<string>()
            for (let r = minRow; r <= maxRow; r++) {
              for (let c = minCol; c <= maxCol; c++) {
                if (rows[r] && cols[c]) {
                  rangeSelected.add(`${rows[r]}-${cols[c]}`)
                }
              }
            }
            setSelectedCells(rangeSelected)
            setLastSelectedCell({ rowId: rows[currentRowIdx], columnId: cols[newColIdx] })
            return
          }
          break
        case 'Enter':
          // Enter: editar célula selecionada (unificado)
          e.preventDefault()
          if (selectedCells.size === 1) {
            const cellKey = Array.from(selectedCells)[0]
            const [rowId, columnId] = cellKey.split('-')
            const row = paginatedData.find(r => r.id === rowId)
            const column = visibleColumns.find(c => c.id === columnId)
            if (row && column && column.editable !== false) {
              setEditingCell({ rowId, columnId })
              setEditValue(String(row[column.key] || ''))
              setSelectedCells(new Set())
              return
            }
          }
          if (lastSelectedCell) {
            const row = paginatedData.find(r => r.id === lastSelectedCell.rowId)
            const column = visibleColumns.find(c => c.id === lastSelectedCell.columnId)
            if (row && column && column.editable !== false) {
              handleCellDoubleClick(lastSelectedCell.rowId, lastSelectedCell.columnId, row[column.key])
            }
          }
          return
        case 'Escape':
          // Escape: limpar seleção
          e.preventDefault()
          setSelectedCells(new Set())
          setLastSelectedCell(null)
          return
        case 'Delete':
        case 'Backspace':
          // Delete/Backspace: limpar células selecionadas ou deletar linha
          e.preventDefault()
          if (selectedRows.size > 0 && !selectedCells.size) {
            // Se há linhas selecionadas mas não células, deletar linhas
            Array.from(selectedRows).forEach(rowId => {
              handleDeleteRow(rowId)
            })
            setSelectedRows(new Set())
            onSelectionChange?.([])
          } else if (onDataChange) {
            // Caso contrário, limpar células selecionadas
            Array.from(selectedCells).forEach(cellKey => {
              const [rowId, columnId] = cellKey.split('-')
              const column = visibleColumns.find(c => c.id === columnId)
              if (column && column.editable !== false) {
                onDataChange(rowId, column.key, '')
              }
            })
            success('Limpeza concluída', `${selectedCells.size} célula(s) limpa(s)`)
          }
          return
        case 'Insert':
          // Insert: duplicar linha selecionada
          e.preventDefault()
          if (lastSelectedCell) {
            handleDuplicateRow(lastSelectedCell.rowId)
          }
          return
        case 'Tab':
          // Tab: navegar para próxima célula
          e.preventDefault()
          const tabCurrentRowIdx = rows.indexOf(lastSelectedCell.rowId)
          const tabCurrentColIdx = cols.indexOf(lastSelectedCell.columnId)
          
          let tabNewRowIdx = tabCurrentRowIdx
          let tabNewColIdx = tabCurrentColIdx + (e.shiftKey ? -1 : 1)
          
          // Se passou da última coluna, ir para próxima linha
          if (tabNewColIdx >= cols.length) {
            tabNewRowIdx = Math.min(rows.length - 1, tabCurrentRowIdx + 1)
            tabNewColIdx = 0
          }
          // Se passou da primeira coluna, ir para linha anterior
          else if (tabNewColIdx < 0) {
            tabNewRowIdx = Math.max(0, tabCurrentRowIdx - 1)
            tabNewColIdx = cols.length - 1
          }
          
          if (rows[tabNewRowIdx] && cols[tabNewColIdx]) {
            const newCellKey = `${rows[tabNewRowIdx]}-${cols[tabNewColIdx]}`
            setSelectedCells(new Set([newCellKey]))
            setLastSelectedCell({ rowId: rows[tabNewRowIdx], columnId: cols[tabNewColIdx] })
          }
          return
        // (removido: case 'Enter' duplicado)
          
        default:
          return
      }
      
      // Atualizar seleção
      if (rows[newRowIdx] && cols[newColIdx]) {
        const newCellKey = `${rows[newRowIdx]}-${cols[newColIdx]}`
        setSelectedCells(new Set([newCellKey]))
        setLastSelectedCell({ rowId: rows[newRowIdx], columnId: cols[newColIdx] })
      }
    }
    
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [editingCell, selectedCells, lastSelectedCell, paginatedData, visibleColumns, onDataChange, success, showErrorToast, handleUndo, handleRedo, handleDeleteRow, handleDuplicateRow, handleMoveRow, selectedRows, onSelectionChange, handleBulkDelete, handleBulkDuplicate, handleBulkClear])

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveEdit()
    } else if (e.key === 'Escape') {
      handleCancelEdit()
    }
  }

  const handleSelectRow = (rowId: string) => {
    const newSelected = new Set(selectedRows)
    if (newSelected.has(rowId)) {
      newSelected.delete(rowId)
    } else {
      newSelected.add(rowId)
    }
    setSelectedRows(newSelected)
    onSelectionChange?.(Array.from(newSelected))
  }



  const handleSelectAll = () => {
    // Selecionar todos da página atual ou todos os dados
    const dataToSelect = showPagination ? paginatedData : filteredAndSortedData
    
    if (selectedRows.size === dataToSelect.length) {
      setSelectedRows(new Set())
      onSelectionChange?.([])
    } else {
      const allIds = new Set(dataToSelect.map(row => row.id))
      setSelectedRows(allIds)
      onSelectionChange?.(Array.from(allIds))
    }
  }

  const handleColumnVisibility = (columnId: string, visible: boolean) => {
    const updatedColumns = localColumns.map(col =>
      col.id === columnId ? { ...col, visible } : col
    )
    setLocalColumns(updatedColumns)
    onColumnVisibilityChange?.(columnId, visible)
  }

  const handleColumnPin = (columnId: string, pinned: boolean) => {
    const updatedColumns = localColumns.map(col =>
      col.id === columnId ? { ...col, pinned } : col
    )
    setLocalColumns(updatedColumns)
    onColumnPin?.(columnId, pinned)
  }

  const handleDragStart = (e: React.DragEvent, columnId: string) => {
    setDraggedColumn(columnId)
    e.dataTransfer.effectAllowed = 'move'
    
    // Criar preview visual do drag
    const dragImage = document.createElement('div')
    dragImage.className = 'px-4 py-2 bg-blue-100 border-2 border-blue-500 rounded-lg shadow-lg text-sm font-semibold text-blue-900'
    dragImage.textContent = localColumns.find(col => col.id === columnId)?.label || 'Coluna'
    dragImage.style.position = 'absolute'
    dragImage.style.top = '-1000px'
    document.body.appendChild(dragImage)
    e.dataTransfer.setDragImage(dragImage, 0, 0)
    setTimeout(() => document.body.removeChild(dragImage), 0)
  }

  const handleDragOver = (e: React.DragEvent, columnId?: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    
    if (columnId && draggedColumn && columnId !== draggedColumn) {
      setDragOverColumn(columnId)
    }
  }

  const handleDragLeave = () => {
    setDragOverColumn(null)
  }

  const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault()
    
    if (draggedColumn && draggedColumn !== targetColumnId) {
      const draggedIndex = localColumns.findIndex(col => col.id === draggedColumn)
      const targetIndex = localColumns.findIndex(col => col.id === targetColumnId)
      
      const newColumns = [...localColumns]
      const draggedColumnData = newColumns[draggedIndex]
      
      newColumns.splice(draggedIndex, 1)
      newColumns.splice(targetIndex, 0, draggedColumnData)
      
      setLocalColumns(newColumns)
      onColumnReorder?.(newColumns)
      
      success('Colunas reordenadas!', `"${draggedColumnData.label}" movida com sucesso`)
    }
    
    setDraggedColumn(null)
    setDragOverColumn(null)
  }

  const toggleFavorite = useCallback((rowId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev)
      if (newFavorites.has(rowId)) {
        newFavorites.delete(rowId)
      } else {
        newFavorites.add(rowId)
      }
      return newFavorites
    })
  }, [])

  const handleColumnFilter = useCallback((columnKey: string, value: string) => {
    setColumnFilters(prev => {
      if (!value) {
        const newFilters = { ...prev }
        delete newFilters[columnKey]
        return newFilters
      }
      return { ...prev, [columnKey]: value }
    })
  }, [])

  const clearAllFilters = useCallback(() => {
    setColumnFilters({})
    setAdvancedFilters([])
    setSearchTerm('')
    setDebouncedSearchTerm('')
    setCurrentPage(1)
  }, [])

  const handleApplyAdvancedFilters = useCallback((filters: ColumnFilter[]) => {
    setAdvancedFilters(filters)
    setCurrentPage(1)
  }, [])

  const handleClearAdvancedFilters = useCallback(() => {
    setAdvancedFilters([])
    setCurrentPage(1)
  }, [])

  // Auto-ajustar largura da coluna baseado no conteúdo
  const handleAutoWidth = useCallback((columnId: string) => {
    const column = localColumns.find(col => col.id === columnId)
    if (!column) return

    // Calcular largura baseado no conteúdo
    const cells = document.querySelectorAll(`[data-column-id="${columnId}"]`)
    let maxWidth = 150 // Mínimo padrão
    
    // Medir o label da coluna
    const headerText = column.label
    maxWidth = Math.max(maxWidth, headerText.length * 8 + 60) // ~8px por char + padding
    
    // Medir células (amostra dos primeiros 50 para performance)
    const sampleSize = Math.min(cells.length, 50)
    for (let i = 0; i < sampleSize; i++) {
      const cell = cells[i]
      const content = cell.textContent || ''
      const estimatedWidth = Math.min(content.length * 7 + 40, 400) // Max 400px
      maxWidth = Math.max(maxWidth, estimatedWidth)
    }
    
    // Aplicar largura calculada (com limites)
    const finalWidth = Math.max(80, Math.min(maxWidth, 500))
    
    setLocalColumns(prev => 
      prev.map(col => 
        col.id === columnId ? { ...col, width: finalWidth } : col
      )
    )
    
    success('Largura ajustada!', `Coluna "${column.label}" ajustada para ${finalWidth}px`)
  }, [localColumns, success])

  // Resize de colunas
  const handleResizeStart = useCallback((e: React.MouseEvent, columnId: string) => {
    e.preventDefault()
    e.stopPropagation()
    
    const column = localColumns.find(col => col.id === columnId)
    
    if (column) {
      isResizingRef.current = true
      setIsResizingActive(true)
      setResizingColumn(columnId)
      setIsResizing(true)
      setResizeStartX(e.clientX)
      setResizeStartWidth(column.width || 200)
    }
  }, [localColumns])

  const handleResizeMove = useCallback((e: MouseEvent) => {
    if (resizingColumn) {
      const diff = e.clientX - resizeStartX
      const newWidth = Math.max(80, resizeStartWidth + diff) // Mínimo de 80px
      
      // Atualizar preview
      setResizePreviewWidth(newWidth)
      setResizePreviewX(e.clientX)
      
      // Atualizar colunas em tempo real para preview
      setLocalColumns(prev => 
        prev.map(col => 
          col.id === resizingColumn ? { ...col, width: newWidth } : col
        )
      )
    }
  }, [resizingColumn, resizeStartX, resizeStartWidth])

  const handleResizeEnd = useCallback(async () => {
    if (resizingColumn) {
      console.log('🔍 [AdvancedDataTable] Finalizando redimensionamento:', resizingColumn)
      console.log('🔍 [AdvancedDataTable] Largura final:', resizePreviewWidth || resizeStartWidth)
      console.log('🔍 [AdvancedDataTable] Estado antes:', localColumns)
      
      // Salvar largura final
      const finalWidth = resizePreviewWidth || resizeStartWidth
      const updated = localColumns.map(col => 
        col.id === resizingColumn ? { ...col, width: finalWidth } : col
      )
      
      console.log('🔍 [AdvancedDataTable] Colunas atualizadas:', updated)
      console.log('🔍 [AdvancedDataTable] onColumnReorder callback:', !!onColumnReorder)
      
      // ✅ CORREÇÃO: Atualizar estado e callback ANTES de limpar
      setLocalColumns(updated)
      onColumnReorder?.(updated)
      
      // ✅ NOVO: Salvar largura no backend se for coluna customizada
      if (formId && customColumnIds?.includes(resizingColumn)) {
        try {
          console.log('💾 [AdvancedDataTable] Salvando largura no backend:', {
            formId,
            columnId: resizingColumn,
            width: finalWidth
          })
          
          const response = await fetch(apiUrl.forms.columns.updateWidth(formId, resizingColumn), {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ width: finalWidth })
          })
          
          if (response.ok) {
            console.log('✅ [AdvancedDataTable] Largura salva no backend com sucesso')
          } else {
            console.error('❌ [AdvancedDataTable] Erro ao salvar largura no backend:', response.status)
          }
        } catch (error) {
          console.error('❌ [AdvancedDataTable] Erro ao salvar largura no backend:', error)
        }
      }
      
      // ✅ NOVO: Salvar largura no localStorage para TODAS as colunas
      if (formId) {
        try {
          const storageKey = `columnWidths_${formId}`
          const existingWidths = JSON.parse(localStorage.getItem(storageKey) || '{}')
          existingWidths[resizingColumn] = finalWidth
          localStorage.setItem(storageKey, JSON.stringify(existingWidths))
          
          console.log('💾 [AdvancedDataTable] Largura salva no localStorage:', {
            formId,
            columnId: resizingColumn,
            width: finalWidth,
            storageKey
          })
        } catch (error) {
          console.error('❌ [AdvancedDataTable] Erro ao salvar largura no localStorage:', error)
        }
      }
      
      console.log('🔍 [AdvancedDataTable] Estado depois da atualização')
      
      // ✅ SOLUÇÃO DEFINITIVA: Limpar estado e ref
      setResizingColumn(null)
      setIsResizing(false)
      setResizePreviewWidth(null)
      setResizePreviewX(null)
      isResizingRef.current = false // ✅ SOLUÇÃO DEFINITIVA: Limpar ref
      
      // ✅ SOLUÇÃO DEFINITIVA: Limpar estado com delay para evitar conflito com useEffect
      setTimeout(() => {
        setIsResizingActive(false)
      }, 200)
    }
  }, [resizingColumn, resizePreviewWidth, resizeStartWidth, localColumns, onColumnReorder, formId, customColumnIds])

  useEffect(() => {
    if (resizingColumn) {
      document.addEventListener('mousemove', handleResizeMove)
      document.addEventListener('mouseup', handleResizeEnd)
      
      return () => {
        document.removeEventListener('mousemove', handleResizeMove)
        document.removeEventListener('mouseup', handleResizeEnd)
      }
    }
  }, [resizingColumn, handleResizeMove, handleResizeEnd])

  // Fechar dropdowns quando clicar fora - removido para evitar duplicação

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page)
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const handleItemsPerPageChange = useCallback((items: number) => {
    setItemsPerPage(items)
    setCurrentPage(1)
  }, [])

  const goToFirstPage = useCallback(() => {
    handlePageChange(1)
  }, [handlePageChange])

  const goToLastPage = useCallback(() => {
    handlePageChange(totalPages)
  }, [handlePageChange, totalPages])

  const goToNextPage = useCallback(() => {
    if (currentPage < totalPages) {
      handlePageChange(currentPage + 1)
    }
  }, [currentPage, totalPages, handlePageChange])

  const goToPreviousPage = useCallback(() => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1)
    }
  }, [currentPage, handlePageChange])

  // Reset para primeira página quando filtros mudam
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearchTerm, columnFilters])

  // Detectar scroll para adicionar sombra no header e atualizar scroll horizontal
  useEffect(() => {
    const handleScroll = () => {
      if (tableRef.current) {
        const scrollTop = tableRef.current.scrollTop
        const scrollLeft = tableRef.current.scrollLeft
        setIsScrolled(scrollTop > 10)
        setHorizontalScrollOffset(scrollLeft)
      }
    }

    const tableElement = tableRef.current
    if (tableElement) {
      tableElement.addEventListener('scroll', handleScroll)
      return () => tableElement.removeEventListener('scroll', handleScroll)
    }
  }, [])

  // Salvar no histórico quando dados mudarem
  useEffect(() => {
    if (data && data.length > 0 && !isUndoRedo) {
      saveToHistory(data)
    }
  }, [data, saveToHistory, isUndoRedo])

  // Handler de exportação
  // Obter classes de padding baseado na densidade
  const getDensityClasses = useCallback(() => {
    switch (tableDensity) {
      case 'compact':
        return {
          cell: 'px-4 py-2',
          header: 'px-4 py-2'
        }
      case 'spacious':
        return {
          cell: 'px-6 py-4',
          header: 'px-6 py-3.5'
        }
      case 'comfortable':
      default:
        return {
          cell: 'px-4 py-3',
          header: 'px-4 py-2.5'
        }
    }
  }, [tableDensity])

  const densityClasses = getDensityClasses()

  const handleExport = useCallback(async (format: 'excel' | 'csv' | 'pdf' | 'json') => {
    try {
      setIsExporting(true)
      
      // Se houver callback customizado, usá-lo
      if (onExport) {
        onExport()
        setShowExportModal(false)
        return
      }
      
      // Usar dados filtrados para exportação
      const dataToExport = filteredAndSortedData.map(row => {
        const cleanRow: any = { id: row.id }
        visibleColumns.forEach(col => {
          // ✅ CORREÇÃO: Usar mesma lógica do renderCell para colunas customizadas
          let value = row[col.key]
          
          // Para colunas customizadas (que começam com 'col_'), tentar diferentes estratégias
          if (col.id.startsWith('col_')) {
            // Tentar columnId primeiro
            if (row[col.id] !== undefined && row[col.id] !== '') {
              value = row[col.id]
            }
            // Se não encontrou, tentar columnKey
            else if (row[col.key] !== undefined && row[col.key] !== '') {
              value = row[col.key]
            }
            // Se ainda não encontrou e value é undefined, tentar fallback original
            else if (value === undefined) {
              value = row[col.id]
            }
          } else {
            // Para colunas normais, buscar valor aninhado
            const keys = col.key.split('.')
            let nestedValue = row
            for (const key of keys) {
              nestedValue = nestedValue?.[key]
            }
            value = nestedValue
          }
          
          cleanRow[col.key] = value
        })
        return cleanRow
      })
      
      // Exportar usando a biblioteca
      await exportData(
        dataToExport,
        visibleColumns.map(col => ({
          id: col.id,
          label: col.label,
          key: col.key,
          type: col.type,
          visible: col.visible
        })),
        format,
        exportFilename,
        exportTitle
      )
      
      setShowExportModal(false)
    } catch (error) {
      console.error('Erro ao exportar:', error)
      alert('Erro ao exportar dados. Por favor, tente novamente.')
    } finally {
      setIsExporting(false)
    }
  }, [filteredAndSortedData, visibleColumns, exportFilename, exportTitle, onExport])

  const renderCell = useCallback((row: TableData, column: Column) => {
    // ✅ CORREÇÃO: Tentar acessar o valor de diferentes formas para colunas customizadas
    let value = row[column.key]
    
    // ✅ CORREÇÃO: PRIMEIRO - Fallback mais robusto para colunas customizadas (ANTES da validação select)
    if (column.id.startsWith('col_')) {
      // Tentar columnId primeiro
      if (row[column.id] !== undefined && row[column.id] !== '') {
        value = row[column.id]
      }
      // Se não encontrou, tentar columnKey
      else if (row[column.key] !== undefined && row[column.key] !== '') {
        value = row[column.key]
      }
      // Se ainda não encontrou e value é undefined, tentar fallback original
      else if (value === undefined) {
        value = row[column.id]
      }
    }
    
    // ✅ CORREÇÃO: SEGUNDO - Para colunas select, verificar se o valor está nas opções (DEPOIS do fallback)
    if (column.type === 'select' && column.options && column.options.length > 0) {
      // Se o valor não está nas opções E não é string vazia, usar undefined
      if (value && !column.options.includes(value)) {
        value = undefined
      }
      // Se é string vazia, manter como está (vai mostrar "Selecione...")
      else if (value === '') {
      }
    }
    
    const cellKey = `${row.id}-${column.id}`
    const isEditing = editingCell?.rowId === row.id && editingCell?.columnId === column.id
    const isSelected = selectedCells.has(cellKey)
    const isDropdownOpen = openDropdown === cellKey
    const errorKey = `${row.id}-${column.id}`
    const hasError = validationErrors[errorKey]
    const isSaving = savingCell === errorKey


    if (isEditing) {
      return (
        <div className="relative w-full">
          {column.type === 'select' || column.type === 'status' ? (
            // Dropdown customizado para select e status
            <>
              {/* Badge com valor atual e seta dentro */}
              {(() => {
                // Status de aprovação - sempre com cores fixas
                const approvalStatuses = ['pending', 'approved', 'rejected']
                const isApprovalStatus = approvalStatuses.includes(editValue as string)
                
                // Verificar se tem cores customizadas para status (apenas para não-aprovação)
                const customColors = !isApprovalStatus ? column.colorConfig?.[editValue] : null
                
                // Cores específicas para STATUS
                const statusConfig: Record<string, string> = {
                  'pending': 'bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800 border-yellow-200',
                  'approved': 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border-green-200',
                  'rejected': 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border-red-200'
                }
                const statusLabels: Record<string, string> = {
                  'pending': 'Pendente',
                  'approved': 'Aprovado',
                  'rejected': 'Rejeitado'
                }
                
                // Para SELECT genérico, usar cor azul ou customizada
                // Para STATUS, usar cores específicas
                let badgeClass: string
                let displayLabel: string
                let customStyle: React.CSSProperties = {}
                
                if (customColors) {
                  // Usar cores customizadas (apenas para status não-aprovação)
                  badgeClass = 'border shadow-sm' // Classes base
                  customStyle = {
                    background: customColors.background,
                    color: customColors.text,
                    borderColor: customColors.border
                  }
                  displayLabel = editValue || 'Selecione...'
                } else if (column.type === 'status') {
                  // Para status de aprovação: sempre usar cores fixas
                  // Para outros status: usar cores padrão
                  badgeClass = statusConfig[editValue] || 'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-800 border-gray-200'
                  displayLabel = statusLabels[editValue] || editValue
                } else {
                  // SELECT genérico - sempre azul
                  badgeClass = 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 border-blue-200'
                  displayLabel = editValue || 'Selecione...'
                }
                
                return (
                  <span 
                    ref={dropdownTriggerRef}
                    data-dropdown-trigger
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${badgeClass}`}
                    style={customColors ? customStyle : undefined}
                  >
                    {displayLabel}
                    {/* Botão da seta DENTRO do badge */}
                    <button
                      aria-haspopup="listbox"
                      aria-expanded={isDropdownOpen}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!isDropdownOpen && dropdownTriggerRef.current) {
                          const rect = dropdownTriggerRef.current.getBoundingClientRect()
                          const estimatedHeight = 260
                          const desiredTop = rect.bottom + window.scrollY + 4
                          const flipsUp = desiredTop + estimatedHeight > window.innerHeight + window.scrollY
                          const top = flipsUp 
                            ? (rect.top + window.scrollY - estimatedHeight - 4)
                            : desiredTop
                          setDropdownPosition({ top, left: rect.left + window.scrollX })
                        }
                        setOpenDropdown(isDropdownOpen ? null : cellKey)
                      }}
                      className="p-0.5 hover:bg-black/10 rounded transition-colors"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </span>
                )
              })()}
              
              {/* Dropdown de opções - Renderizado no body via Portal */}
              {isDropdownOpen && dropdownPosition && !showAddColumnModal && !showEditColorsModal && createPortal(
                <div 
                  className="status-dropdown fixed w-48 bg-white rounded-lg shadow-2xl border-2 border-gray-300 py-1 z-[99999]"
                  data-dropdown-content
                  role="listbox"
                  tabIndex={-1}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setOpenDropdown(null)
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  style={{
                    top: `${dropdownPosition.top}px`,
                    left: `${dropdownPosition.left}px`,
                    zIndex: 99999
                  }}
                >
                  {(!column.options || column.options.length === 0) && (
                    <div className="px-3 py-2 text-sm text-gray-500 italic">
                      Nenhuma opção configurada
                    </div>
                  )}
                  {column.options?.map(option => {
                    // Status de aprovação - sempre com cores fixas
                    const approvalStatuses = ['pending', 'approved', 'rejected']
                    const isApprovalStatus = approvalStatuses.includes(option)
                    
                    // Verificar se tem cores customizadas para esta opção (apenas para não-aprovação)
                    const customColors = !isApprovalStatus ? column.colorConfig?.[option] : null
                    
                    // Para tipo select, usa opção como está
                    // Para tipo status, usa labels customizados
                    const statusLabels: Record<string, string> = {
                      'pending': 'Pendente',
                      'approved': 'Aprovado',
                      'rejected': 'Rejeitado'
                    }
                    const statusConfig: Record<string, string> = {
                      'pending': 'bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800',
                      'approved': 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800',
                      'rejected': 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800'
                    }
                    
                    const label = column.type === 'status' ? (statusLabels[option] || option) : option
                    const colorClass = customColors 
                      ? 'hover:opacity-80'
                      : column.type === 'status' 
                        ? (statusConfig[option] || 'hover:bg-gray-100') 
                        : 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800'
                    
                    const optionStyle: React.CSSProperties = customColors ? {
                      background: customColors.background,
                      color: customColors.text,
                      borderLeft: `3px solid ${
                      customColors.border}`
                    } : {}
                    
                    return (
                      <button
                        key={option}
                        role="option"
                        aria-selected={editValue === option}
                        onClick={async (e) => {
                          e.stopPropagation()
                          setEditValue(option)
                          
                          // Salvar imediatamente e AGUARDAR conclusão
                          console.log('🔄 [AdvancedDataTable] Click na opção:', {
                            option,
                            label,
                            editingCell,
                            hasOnDataChange: !!onDataChange
                          })
                          
                          if (editingCell && onDataChange) {
                            const column = localColumns.find(col => col.id === editingCell.columnId)
                            console.log('🔄 [AdvancedDataTable] Coluna encontrada:', {
                              columnId: editingCell.columnId,
                              columnFound: !!column,
                              column: column ? { id: column.id, label: column.label, type: column.type } : null,
                              allColumns: localColumns.map(col => ({ id: col.id, label: col.label }))
                            })
                            
                            if (column) {
                              const errorKey = `${editingCell.rowId}-${editingCell.columnId}`
                              setSavingCell(errorKey)
                              
                              console.log('🔄 [AdvancedDataTable] Salvando opção SELECT/STATUS:', {
                                rowId: editingCell.rowId,
                                columnId: editingCell.columnId,
                                columnKey: column.key,
                                option,
                                columnLabel: column.label,
                                columnType: column.type
                              })
                              
                              try {
                                // ✅ CORREÇÃO: Aguardar a conclusão do salvamento
                                console.log('⏳ [AdvancedDataTable] Chamando onDataChange...')
                                await onDataChange(editingCell.rowId, editingCell.columnId, option)
                                console.log('✅ [AdvancedDataTable] onDataChange concluído com sucesso')
                                
                                // Só fecha o editor após sucesso
                                setEditingCell(null)
                                setEditValue('')
                                setOpenDropdown(null)
                                setDropdownPosition(null)
                                setValidationErrors(prev => {
                                  const newErrors = { ...prev }
                                  delete newErrors[errorKey]
                                  return newErrors
                                })
                                success('Salvo!', `Alterado para: ${label}`)
                                console.log('✅ [AdvancedDataTable] Dropdown fechado e UI atualizada')
                              } catch (error) {
                                console.error('❌ [AdvancedDataTable] Erro ao salvar opção:', error)
                                setValidationErrors(prev => ({ 
                                  ...prev, 
                                  [errorKey]: 'Erro ao salvar. Tente novamente.' 
                                }))
                                showErrorToast('Erro ao salvar', 'Não foi possível salvar a alteração.')
                              } finally {
                                setSavingCell(null)
                              }
                            } else {
                              console.error('❌ [AdvancedDataTable] Coluna não encontrada para columnId:', editingCell.columnId)
                              showErrorToast('Erro', 'Coluna não encontrada')
                            }
                          } else {
                            console.warn('⚠️ [AdvancedDataTable] Condições não atendidas:', {
                              editingCell,
                              hasOnDataChange: !!onDataChange
                            })
                            if (!editingCell) showErrorToast('Erro', 'Modo de edição não ativo')
                            if (!onDataChange) showErrorToast('Erro', 'Callback onDataChange não disponível')
                          }
                        }}
                        className={`w-full text-left px-3 ${densityClasses.cell?.includes('py-2') ? 'py-2' : 'py-2'} text-sm transition-colors ${colorClass} ${
                          editValue === option ? 'font-semibold' : ''
                        }`}
                        style={optionStyle}
                      >
                        <div className="flex items-center justify-between">
                          <span>{label}</span>
                          {editValue === option && (
                            <span className="text-xs">✓</span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>,
                document.body
              )}
            </>
          ) : (
            <input
              type={column.type === 'number' ? 'number' : column.type === 'date' ? 'date' : 'text'}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={handleKeyPress}
              onBlur={handleCancelEdit}
              className={`w-full px-0 py-0 border-0 bg-transparent text-sm text-gray-900 focus:outline-none focus:ring-0 ${
                hasError ? 'border-red-500 border rounded px-1' : ''
              }`}
              autoFocus
              disabled={isSaving}
              style={{ 
                color: 'inherit',
                fontSize: 'inherit',
                fontFamily: 'inherit'
              }}
            />
          )}
          {hasError && (
            <div className="absolute left-0 top-full mt-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded shadow-sm z-10 whitespace-nowrap">
              <AlertCircle className="w-3 h-3 inline mr-1" />
              {hasError}
            </div>
          )}
          {isSaving && (
            <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
              <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
            </div>
          )}
        </div>
      )
    }

    // Renderização baseada no tipo da coluna
    const renderContent = () => {
      switch (column.type) {
        case 'select':
          // Para campos de seleção customizados - Com cores customizadas
          const selectCustomColors = column.colorConfig?.[value as string]
          
          
          const selectBadgeClass = selectCustomColors 
            ? 'border shadow-sm'
            : 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 border-blue-200'
          const selectBadgeStyle: React.CSSProperties = selectCustomColors ? {
            background: selectCustomColors.background,
            color: selectCustomColors.text,
            borderColor: selectCustomColors.border
          } : {}
          
          return (
            <span 
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${selectBadgeClass}`}
              style={selectBadgeStyle}
            >
              {value || 'Selecione...'}
              {/* Seta aparece quando célula está selecionada e é editável */}
              {isSelected && column.editable !== false && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    const target = e.currentTarget.parentElement as HTMLElement
                    if (target) {
                      const rect = target.getBoundingClientRect()
                      setDropdownPosition({
                        top: rect.bottom + window.scrollY + 4,
                        left: rect.left + window.scrollX
                      })
                    }
                    // Entrar em modo de edição
                    setEditingCell({ rowId: row.id, columnId: column.id })
                    setEditValue(String(value || ''))
                    setOpenDropdown(cellKey)
                  }}
                  className="p-0.5 hover:bg-black/10 rounded transition-colors"
                  title="Clique para selecionar"
                >
                  <ChevronDown className="w-3.5 h-3.5 animate-pulse" />
                </button>
              )}
            </span>
          )
          
        case 'status':
          // Status de aprovação - sempre com cores fixas (amarelo, verde, vermelho)
          const approvalStatuses = ['pending', 'approved', 'rejected']
          const isApprovalStatus = approvalStatuses.includes(value as string)
          
          // Verificar se tem cores customizadas para status (apenas para não-aprovação)
          const statusCustomColors = !isApprovalStatus ? column.colorConfig?.[value as string] : null
          
          // Configuração de cores padrão para status
          const statusConfig: Record<string, string> = {
            // Status de aprovação - cores fixas
            'pending': 'bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800 border-yellow-200',
            'approved': 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border-green-200',
            'rejected': 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border-red-200',
            // Outros status - podem ter cores customizadas
            'Concluido': 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border-green-200',
            'Aguardando fornecedor': 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-800 border-blue-200',
            'Pendente': 'bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800 border-yellow-200',
            'Rejeitado': 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border-red-200'
          }
          
          // Labels em português
          const statusLabels: Record<string, string> = {
            'pending': 'Pendente',
            'approved': 'Aprovado',
            'rejected': 'Rejeitado',
            'Concluido': 'Concluído',
            'Aguardando fornecedor': 'Aguardando Fornecedor',
            'Pendente': 'Pendente',
            'Rejeitado': 'Rejeitado'
          }
          
          // Para status de aprovação: sempre usar cores fixas
          // Para outros status: usar cores customizadas se disponíveis, senão usar cores padrão
          const statusClass = isApprovalStatus 
            ? statusConfig[value as string] || 'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-800 border-gray-200'
            : (statusCustomColors 
              ? 'border shadow-sm'
              : (statusConfig[value as string] || 'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-800 border-gray-200'))
          const displayLabel = statusLabels[value as string] || value
          
          // Estilo customizado apenas para status não-aprovação com cores personalizadas
          const customStyle: React.CSSProperties = (!isApprovalStatus && statusCustomColors) ? {
            background: statusCustomColors.background,
            color: statusCustomColors.text,
            borderColor: statusCustomColors.border
          } : {}
          
          return (
            <span 
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border shadow-sm ${statusClass}`}
              style={customStyle}
            >
              {displayLabel}
              {/* Seta aparece quando célula está selecionada e é editável */}
              {isSelected && column.editable !== false && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    const target = e.currentTarget.parentElement as HTMLElement
                    if (target) {
                      const rect = target.getBoundingClientRect()
                      setDropdownPosition({
                        top: rect.bottom + window.scrollY + 4,
                        left: rect.left + window.scrollX
                      })
                    }
                    // Entrar em modo de edição
                    setEditingCell({ rowId: row.id, columnId: column.id })
                    setEditValue(String(value || ''))
                    setOpenDropdown(cellKey)
                  }}
                  className="p-0.5 hover:bg-black/10 rounded transition-colors"
                  title="Clique para alterar status"
                >
                  <ChevronDown className="w-3.5 h-3.5 animate-pulse" />
                </button>
              )}
            </span>
          )
        
        case 'date':
          return (
            <span className="text-sm text-gray-900">
              {(() => {
                try {
                  const date = new Date(value)
                  return !isNaN(date.getTime()) ? date.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  }) : '-'
                } catch {
                  return '-'
                }
              })()}
            </span>
          )
        
        case 'image':
          return value ? (
            <img 
              src={value} 
              alt="Imagem" 
              className="w-8 h-8 object-cover rounded"
            />
          ) : (
            <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center">
              <span className="text-xs text-gray-500">IMG</span>
            </div>
          )
        
        default:
          // Inclui email, phone, cpf, cnpj, cep, url, textarea, etc
          const textValue = String(value || '')
          const isLongText = textValue.length > 50
          
          return (
            <div 
              className="text-sm text-gray-900 truncate max-w-full select-none"
              title={isLongText ? textValue : undefined}
              style={{ userSelect: 'none' }}
            >
              {textValue}
            </div>
          )
      }
    }
    
    // Conteúdo da célula
    return (
      <div 
        className="w-full h-full select-none"
        style={{ userSelect: 'none' }}
      >
        {renderContent()}
      </div>
    )
  }, [editingCell, selectedCells, validationErrors, savingCell, editValue, handleKeyPress, handleCancelEdit])

  // Skeleton Loading
  const renderSkeletonRow = useCallback(() => (
    <tr className="animate-pulse">
      <td className="px-6 py-4">
        <div className="h-4 w-4 bg-gray-200 rounded"></div>
      </td>
      <td className="px-6 py-4">
        <div className="h-4 w-4 bg-gray-200 rounded"></div>
      </td>
      {visibleColumns.map(col => (
        <td key={col.id} className="px-6 py-4">
          <div className="h-4 bg-gray-200 rounded"></div>
        </td>
      ))}
      <td className="px-6 py-4">
        <div className="h-4 w-20 bg-gray-200 rounded"></div>
      </td>
    </tr>
  ), [visibleColumns, densityClasses])

  if (loading && data.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200/60 overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <div className="animate-pulse flex items-center space-x-4">
            <div className="h-10 w-64 bg-gray-200 rounded"></div>
            <div className="h-10 w-32 bg-gray-200 rounded"></div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50">
              <tr>
                <th className="px-6 py-3"><div className="h-4 bg-gray-200 rounded"></div></th>
                <th className="px-6 py-3"><div className="h-4 bg-gray-200 rounded"></div></th>
                {[1, 2, 3, 4].map(i => (
                  <th key={i} className="px-6 py-3">
                    <div className="h-4 bg-gray-200 rounded"></div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {[1, 2, 3, 4, 5].map(i => (
                <React.Fragment key={i}>{renderSkeletonRow()}</React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div 
      className={`h-full flex flex-col bg-white rounded-xl shadow-lg border border-gray-200/60 ${
        isSelecting ? 'select-none' : ''
      }`}
      style={{ overflow: 'hidden' }}
    >
      {/* Barra de Controles */}
<div className="flex-shrink-0 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
        {/* Linha 1: Controles principais */}
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {/* Busca Global */}
            {searchable && (
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Buscar em toda a tabela..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-72 pl-10 pr-10 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                {searchTerm && searchTerm !== debouncedSearchTerm && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />
                  </div>
                )}
                {searchTerm && searchTerm === debouncedSearchTerm && (
                  <button
                    onClick={() => {
                      setSearchTerm('')
                      setDebouncedSearchTerm('')
                    }}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center hover:bg-gray-50 rounded"
                  >
                    <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                  </button>
                )}
              </div>
            )}
            
            {/* Botão de Filtros */}
            {filterable && (
              <button 
                onClick={() => setShowFilterPanel(true)}
                className={`inline-flex items-center px-4 py-2 border rounded-lg text-sm font-medium transition-all ${
                  advancedFilters.length > 0
                    ? 'border-blue-500 bg-blue-50 text-blue-700 hover:bg-blue-100 shadow-sm'
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filtros
                {advancedFilters.length > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center px-2 py-0.5 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
                    {advancedFilters.length}
                  </span>
                )}
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {/* Botão de Configurar Colunas */}
            <button
              onClick={() => {
                console.log('🔍 [AdvancedDataTable] Abrindo configuração de colunas:', {
                  localColumns: localColumns.length,
                  localColumnsData: localColumns
                })
                setShowColumnSettings(true)
              }}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <Settings className="h-4 w-4 mr-2" />
              Configurar Colunas
            </button>

            {/* Botão de Densidade */}
            <div className="relative">
              <button
                onClick={() => setShowColumnMenu(showColumnMenu === 'density' ? false : 'density' as any)}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                title="Densidade da tabela"
              >
                <LayoutGrid className="h-4 w-4 mr-2" />
                Densidade
              </button>
              
              {showColumnMenu === 'density' && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg z-40 border border-gray-200">
                  <div className="p-3">
                    <h3 className="text-sm font-medium text-gray-900 mb-3">Densidade das Linhas</h3>
                    <div className="space-y-1">
                      {[
                        { value: 'compact' as const, label: 'Compacta', desc: 'Mais dados visíveis' },
                        { value: 'comfortable' as const, label: 'Confortável', desc: 'Espaçamento balanceado' },
                        { value: 'spacious' as const, label: 'Espaçosa', desc: 'Mais espaço respirável' }
                      ].map(option => (
                        <button
                          key={option.value}
                          onClick={() => {
                            setTableDensity(option.value)
                            setShowColumnMenu(false)
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-md transition-colors ${
                            tableDensity === option.value
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'hover:bg-gray-50 border border-transparent'
                          }`}
                        >
                          <div className="font-medium text-sm">{option.label}</div>
                          <div className="text-xs text-gray-500 mt-0.5">{option.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Menu de Ações em Lote */}
            {selectedRows.size > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowColumnMenu(showColumnMenu === 'bulk' ? false : 'bulk')}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 shadow-sm"
                >
                  <MoreVertical className="h-4 w-4 mr-2" />
                  Ações ({selectedRows.size})
                </button>
                
                {showColumnMenu === 'bulk' && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                    <button
                      onClick={() => {
                        handleBulkDelete()
                        setShowColumnMenu(false)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-red-700 hover:bg-red-50 flex items-center space-x-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Deletar Selecionadas</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        handleBulkDuplicate()
                        setShowColumnMenu(false)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-green-700 hover:bg-green-50 flex items-center space-x-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Duplicar Selecionadas</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        handleBulkMove('up')
                        setShowColumnMenu(false)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-yellow-700 hover:bg-yellow-50 flex items-center space-x-2"
                    >
                      <ArrowUp className="w-4 h-4" />
                      <span>Mover para Cima</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        handleBulkMove('down')
                        setShowColumnMenu(false)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-yellow-700 hover:bg-yellow-50 flex items-center space-x-2"
                    >
                      <ArrowDown className="w-4 h-4" />
                      <span>Mover para Baixo</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        handleBulkClear()
                        setShowColumnMenu(false)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                    >
                      <X className="w-4 h-4" />
                      <span>Limpar Selecionadas</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Botão de Exportar */}
            <button
              onClick={() => setShowExportModal(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700 shadow-sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </button>
          </div>
        </div>

        {/* Linha 2: Filtros Ativos (se houver) */}
        {(advancedFilters.length > 0 || debouncedSearchTerm || Object.keys(columnFilters).length > 0) && (
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-gray-600">Filtros ativos:</span>
                
                {/* Busca ativa */}
                {debouncedSearchTerm && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-gray-300 text-gray-700">
                    Busca: "{debouncedSearchTerm}"
                    <button
                      onClick={() => {
                        setSearchTerm('')
                        setDebouncedSearchTerm('')
                      }}
                      className="ml-1.5 hover:bg-gray-100 rounded p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                
                {/* Filtros avançados */}
                {advancedFilters.map((filter) => (
                  <span
                    key={filter.id}
                    className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-blue-100 border border-blue-300 text-blue-800"
                  >
                    {filter.columnLabel} {OPERATOR_LABELS[filter.operator]} {filter.value}
                    <button
                      onClick={() => {
                        const newFilters = advancedFilters.filter(f => f.id !== filter.id)
                        setAdvancedFilters(newFilters)
                      }}
                      className="ml-1.5 hover:bg-blue-200 rounded p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                
                {/* Filtros de coluna */}
                {Object.entries(columnFilters).map(([key, value]) => {
                  const col = localColumns.find(c => c.key === key)
                  return (
                    <span
                      key={key}
                      className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-purple-100 border border-purple-300 text-purple-800"
                    >
                      {col?.label || key}: "{value}"
                      <button
                        onClick={() => handleColumnFilter(key, '')}
                        className="ml-1.5 hover:bg-purple-200 rounded p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  )
                })}
              </div>
              
              {/* Limpar todos os filtros */}
              <button
                onClick={clearAllFilters}
                className="text-xs font-medium text-red-600 hover:text-red-700 hover:underline"
              >
                Limpar todos
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabela - Ocupa espaço restante com scroll */}
      <div className="flex-1 relative" ref={tableRef} style={{ 
        overflowX: 'auto', 
        overflowY: 'auto',
        position: 'relative'
      }}>
        {/* Indicador de scroll horizontal */}
        {horizontalScrollOffset > 0 && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-200/50 z-20">
            <div 
              className="h-full bg-blue-500 transition-all duration-200"
              style={{ 
                width: `${Math.min(100, (horizontalScrollOffset / (tableRef.current?.scrollWidth || 1)) * 100)}%` 
              }}
            />
          </div>
        )}
        <table className="min-w-full divide-y divide-gray-200" style={{ tableLayout: 'auto', width: 'max-content' }}>
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {/* Coluna combinada: Seleção e Favoritos */}
              <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 w-20">
                <div className="flex items-center justify-between">
                  {selectable && (
                    <input
                      type="checkbox"
                      checked={selectedRows.size === filteredAndSortedData.length && filteredAndSortedData.length > 0}
                      onChange={handleSelectAll}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      title="Selecionar todos"
                    />
                  )}
                  <span className="text-yellow-500" title="Favoritos">
                    <Star className="w-4 h-4" />
                  </span>
                </div>
              </th>

              {/* Colunas de dados - VERSÃO LIMPA E FUNCIONAL */}
              {visibleColumns.map((column) => (
                <th
                  key={column.id}
                  className={`relative px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200 ${
                    column.pinned ? 'bg-blue-50' : 'hover:bg-gray-100'
                  }`}
                  style={{
                    width: column.width ? `${column.width}px` : 'auto',
                    minWidth: column.width ? `${column.width}px` : '150px',
                    maxWidth: column.width ? `${column.width}px` : '400px'
                  }}
                >
                  {/* Conteúdo da coluna */}
                  <div className="flex items-center justify-between group">
                    <span className="truncate">{column.label}</span>
                    
                    {/* Botões do cabeçalho */}
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {/* Botão de ordenação */}
                      {column.sortable !== false && (
                        <button
                          onClick={() => handleSort(column.key)}
                          className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                          title={`Ordenar por ${column.label}`}
                        >
                          {sortColumn === column.key ? (
                            sortDirection === 'asc' ? (
                              <ChevronUp className="w-4 h-4 text-blue-600" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-blue-600" />
                            )
                          ) : (
                            <div className="w-4 h-4 flex items-center justify-center text-xs text-gray-400">⇅</div>
                          )}
                        </button>
                      )}
                      
                      {/* Botão de 3 pontos */}
                      <button
                        onClick={(e) => handleColumnDropdown(column.id, e)}
                        data-column-dropdown-trigger
                        className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                        title="Opções da coluna"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Handle de redimensionamento - CAMUFLADO NA DIVISÓRIA */}
                  <div
                    style={{
                      position: 'absolute',
                      right: '-1px',
                      top: '0px',
                      bottom: '0px',
                      width: '3px',
                      height: '100%',
                      backgroundColor: 'transparent',
                      opacity: 0,
                      zIndex: 10,
                      cursor: 'col-resize',
                      transition: 'opacity 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.opacity = '1'
                      e.currentTarget.style.backgroundColor = '#3B82F6'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.opacity = '0'
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                    onMouseDown={(e) => handleResizeStart(e, column.id)}
                    title="Arrastar para redimensionar"
                  />
                </th>
              ))}

              {/* Coluna para adicionar nova coluna */}
              {onColumnAdd && (
                <th className="px-3 py-2 text-center border-l-2 border-dashed border-blue-300 bg-blue-50/30 hover:bg-blue-100/50 w-20">
                  <button
                    onClick={() => setShowAddColumnModal(true)}
                    className="flex flex-col items-center justify-center w-full h-full text-blue-600 hover:text-blue-700"
                    title="Adicionar Nova Coluna"
                  >
                    <Plus className="w-4 h-4 mb-1" />
                    <span className="text-xs">Adicionar</span>
                  </button>
                </th>
              )}
            </tr>
          </thead>
          
          
          <tbody 
            ref={tbodyRef}
            className="bg-white divide-y divide-gray-100"
            style={enableVirtualization && !showPagination && dataToRender.length > 20 ? {
              height: `${rowVirtualizer.getTotalSize()}px`,
              position: 'relative'
            } : undefined}
          >
            {paginatedData.length === 0 && !loading ? (
              <tr>
                <td colSpan={visibleColumns.length + 3} className="px-4 py-4">
                  <EmptyState
                    type={debouncedSearchTerm || Object.keys(columnFilters).length > 0 ? 'no-results' : 'no-data'}
                    action={debouncedSearchTerm || Object.keys(columnFilters).length > 0 ? {
                      label: 'Limpar Filtros',
                      onClick: clearAllFilters
                    } : undefined}
                  />
                </td>
              </tr>
            ) : enableVirtualization && !showPagination && dataToRender.length > 20 ? (
              // Renderização virtualizada
              rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const row = dataToRender[virtualRow.index]
                const rowIndex = virtualRow.index
                
                return (
                  <tr 
                    key={row.id}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      setContextMenu({
                        rowId: row.id,
                        x: e.clientX,
                        y: e.clientY
                      })
                    }}
                    className={`group transition-all duration-200 border-b border-gray-100 ${
                      selectedRows.has(row.id) 
                        ? 'bg-blue-50/80 hover:bg-blue-100/90 shadow-sm' 
                        : rowIndex % 2 === 0 
                          ? 'bg-white hover:bg-gradient-to-r hover:from-blue-50/30 hover:to-transparent hover:shadow-sm' 
                          : 'bg-gray-50/30 hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-transparent hover:shadow-sm'
                    }`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`
                    }}
                  >
                    {/* Coluna combinada: Seleção e Favoritos */}
                    <td className={`${densityClasses.cell}`}>
                      <div className="flex items-center justify-between">
                        {selectable && (
                          <input
                            type="checkbox"
                            checked={selectedRows.has(row.id)}
                            onChange={() => handleSelectRow(row.id)}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            title="Selecionar linha"
                          />
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavorite(row.id)
                          }}
                          className={`p-0.5 rounded transition-colors ${
                            favorites.has(row.id) 
                              ? 'text-yellow-500 hover:text-yellow-600' 
                              : 'text-gray-400 hover:text-yellow-500'
                          }`}
                          title={favorites.has(row.id) ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                        >
                          {favorites.has(row.id) ? (
                            <Star className="w-4 h-4 fill-current" />
                          ) : (
                            <StarOff className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Células de dados - Virtualização horizontal */}
                    {(visibleColumns.length > 15 ? visibleColumnsInViewport : visibleColumns).map((column) => (
                      <td
                        key={column.id}
                        data-column-id={column.id}
                        onMouseDown={(e) => handleCellMouseDown(e, row.id, column.id, column.editable !== false)}
                        onMouseEnter={() => handleCellMouseEnter(row.id, column.id)}
                        onMouseUp={handleCellMouseUp}
                        onDoubleClick={() => handleCellDoubleClick(row.id, column.id, row[column.key])}
                        className={`${densityClasses.cell} ${
                          column.pinned ? 'bg-blue-50/70' : ''
                        } ${
                          column.editable === false ? 'bg-gray-50/30' : ''
                        } ${
                          selectedCells.has(`${row.id}-${column.id}`) 
                            ? 'ring-2 ring-inset ring-blue-600 bg-blue-50 z-[1] shadow-[inset_0_0_0_2px_#2563eb]' 
                            : column.editable === false ? 'hover:bg-gray-100/50' : 'hover:bg-blue-50/20'
                        } ${
                          editingCell?.rowId === row.id && editingCell?.columnId === column.id
                            ? 'z-[100] ring-2 ring-blue-600 shadow-[0_0_0_2px_#2563eb,0_2px_8px_rgba(37,99,235,0.15)]'
                            : ''
                        } ${
                          isSelecting ? 'select-none' : ''
                        } ${
                          column.editable !== false ? 'cursor-cell' : 'cursor-not-allowed'
                        } relative transition-all duration-150`}
                        title={column.editable === false ? '🔒 Coluna não editável' : undefined}
                        style={{ 
                          minWidth: column.width ? `${column.width}px` : '150px',
                          maxWidth: column.width ? `${column.width}px` : '400px',
                          overflow: editingCell?.rowId === row.id && editingCell?.columnId === column.id ? 'visible' : 'hidden',
                          userSelect: isSelecting ? 'none' : 'auto',
                          position: 'relative',
                          ...(showAddColumnModal || showEditColorsModal
                            ? { zIndex: 'auto', boxShadow: 'none' }
                            : {
                                zIndex: 10,
                                ...(selectedCells.has(`${row.id}-${column.id}`) ? {
                                  boxShadow: 'inset 0 0 0 2px #2563eb',
                                  backgroundColor: '#eff6ff',
                                } : {}),
                                ...(editingCell?.rowId === row.id && editingCell?.columnId === column.id ? {
                                  boxShadow: '0 0 0 2px #2563eb, 0 2px 8px rgba(37, 99, 235, 0.15)',
                                  backgroundColor: '#ffffff',
                                  zIndex: 100
                                } : {})
                            }
                          )
                        }}
                      >
                        {renderCell(row, column)}
                      </td>
                    ))}


                  </tr>
                )
              })
            ) : (
              // Renderização normal (sem virtualização)
              paginatedData.map((row, rowIndex) => (
              <tr 
                key={row.id}
                onContextMenu={(e) => {
                  e.preventDefault()
                  setContextMenu({
                    rowId: row.id,
                    x: e.clientX,
                    y: e.clientY
                  })
                }}
                className={`group transition-all duration-200 border-b border-gray-100 ${
                  selectedRows.has(row.id) 
                    ? 'bg-blue-50/80 hover:bg-blue-100/90 shadow-sm' 
                    : rowIndex % 2 === 0 
                      ? 'bg-white hover:bg-gradient-to-r hover:from-blue-50/30 hover:to-transparent hover:shadow-sm' 
                      : 'bg-gray-50/30 hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-transparent hover:shadow-sm'
                } hover:scale-[1.001] hover:-translate-y-[1px]`}
              >
                {/* Coluna combinada: Seleção e Favoritos */}
                <td className={`${densityClasses.cell}`}>
                  <div className="flex items-center justify-between">
                    {selectable && (
                      <input
                        type="checkbox"
                        checked={selectedRows.has(row.id)}
                        onChange={() => handleSelectRow(row.id)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        title="Selecionar linha"
                      />
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleFavorite(row.id)
                      }}
                      className={`p-0.5 rounded transition-colors ${
                        favorites.has(row.id) 
                          ? 'text-yellow-500 hover:text-yellow-600' 
                          : 'text-gray-400 hover:text-yellow-500'
                      }`}
                      title={favorites.has(row.id) ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                    >
                      {favorites.has(row.id) ? (
                        <Star className="w-4 h-4 fill-current" />
                      ) : (
                        <StarOff className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </td>

                {/* Células de dados - Virtualização horizontal */}
                {(visibleColumns.length > 15 ? visibleColumnsInViewport : visibleColumns).map((column) => (
                  <td
                    key={column.id}
                    data-column-id={column.id}
                    onMouseDown={(e) => handleCellMouseDown(e, row.id, column.id, column.editable !== false)}
                    onMouseEnter={() => handleCellMouseEnter(row.id, column.id)}
                    onMouseUp={handleCellMouseUp}
                    onDoubleClick={() => handleCellDoubleClick(row.id, column.id, row[column.key])}
                    className={`${densityClasses.cell} ${
                      column.pinned ? 'bg-blue-50/70' : ''
                    } ${
                      selectedCells.has(`${row.id}-${column.id}`) 
                        ? 'ring-2 ring-inset ring-blue-600 bg-blue-50 z-[1] shadow-[inset_0_0_0_2px_#2563eb]' 
                        : 'hover:bg-blue-50/20'
                    } ${
                      editingCell?.rowId === row.id && editingCell?.columnId === column.id
                        ? 'z-[100] ring-2 ring-blue-600 shadow-[0_0_0_2px_#2563eb,0_2px_8px_rgba(37,99,235,0.15)]'
                        : ''
                    } ${
                      isSelecting ? 'select-none' : ''
                    } ${
                      column.editable !== false ? 'cursor-cell' : 'cursor-default'
                    } relative transition-all duration-150`}
                    style={{ 
                      minWidth: column.width ? `${column.width}px` : '150px',
                      maxWidth: column.width ? `${column.width}px` : '400px',
                      overflow: editingCell?.rowId === row.id && editingCell?.columnId === column.id ? 'visible' : 'hidden',
                      userSelect: isSelecting ? 'none' : 'auto',
                      position: 'relative',
                      ...(showAddColumnModal || showEditColorsModal
                        ? { zIndex: 'auto', boxShadow: 'none' }
                        : {
                            zIndex: 10,
                            ...(selectedCells.has(`${row.id}-${column.id}`) ? {
                              boxShadow: 'inset 0 0 0 2px #2563eb',
                              backgroundColor: '#eff6ff',
                            } : {}),
                            ...(editingCell?.rowId === row.id && editingCell?.columnId === column.id ? {
                              boxShadow: '0 0 0 2px #2563eb, 0 2px 8px rgba(37, 99, 235, 0.15)',
                              backgroundColor: '#ffffff',
                              zIndex: 100
                            } : {})
                        }
                      )
                    }}
                  >
                    {renderCell(row, column)}
                  </td>
                ))}


              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer com informações e paginação */}
      <div className="flex-shrink-0 px-4 py-2.5 bg-gray-50 border-t border-gray-200">
        {showPagination ? (
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            {/* Informações e controles de itens por página */}
            <div className="flex items-center space-x-3 text-sm text-gray-700">
              <div>
                Exibindo {Math.min((currentPage - 1) * itemsPerPage + 1, filteredAndSortedData.length)} - {Math.min(currentPage * itemsPerPage, filteredAndSortedData.length)} de {filteredAndSortedData.length} registro(s)
                {selectedRows.size > 0 && (
                  <span className="ml-2 text-blue-600 font-medium">
                    • {selectedRows.size} selecionado(s)
                  </span>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                <label className="text-xs text-gray-600">Por pág:</label>
                <select
                  value={itemsPerPage}
                  onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
                  className="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {/* Controles de paginação */}
            {totalPages > 1 && (
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={goToFirstPage}
                  disabled={currentPage === 1}
                  className="px-2 py-1 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                  title="Primeira página"
                >
                  ««
                </button>
                
                <button
                  onClick={goToPreviousPage}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                  title="Página anterior"
                >
                  ‹ Ant
                </button>

                <div className="flex items-center space-x-1">
                  {pageRange.map((page, index) => (
                    page === '...' ? (
                      <span key={`ellipsis-${index}`} className="px-2 py-1 text-gray-500 text-xs">
                        ...
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page as number)}
                        className={`px-2.5 py-1 border rounded text-xs font-medium transition-colors ${
                          currentPage === page
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  ))}
                </div>

                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                  title="Próxima página"
                >
                  Prox ›
                </button>
                
                <button
                  onClick={goToLastPage}
                  disabled={currentPage === totalPages}
                  className="px-2 py-1 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                  title="Última página"
                >
                  »»
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-sm text-gray-700">
            <div>
              Exibindo {filteredAndSortedData.length} de {data.length} registro(s)
              {selectedRows.size > 0 && (
                <span className="ml-2 text-blue-600 font-medium">
                  • {selectedRows.size} selecionado(s)
                </span>
              )}
            </div>
            
            <div className="flex items-center space-x-4">
              <span>Total de colunas: {visibleColumns.length}</span>
              {localColumns.filter(col => col.pinned).length > 0 && (
                <span className="text-blue-600">
                  {localColumns.filter(col => col.pinned).length} pinada(s)
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal de Exportação */}
      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        onExport={handleExport}
        recordCount={filteredAndSortedData.length}
        isExporting={isExporting}
      />
      
      {/* Painel de Filtros Avançados */}
      <FilterPanel
        isOpen={showFilterPanel}
        onClose={() => setShowFilterPanel(false)}
        columns={localColumns}
        activeFilters={advancedFilters}
        onApplyFilters={handleApplyAdvancedFilters}
        onClearAll={handleClearAdvancedFilters}
      />
      
      {/* Modal de Configuração de Colunas */}
      <ColumnSettingsModal
        isOpen={showColumnSettings}
        onClose={() => setShowColumnSettings(false)}
        columns={localColumns}
        onColumnChange={(newColumns) => {
          console.log('🔄 [AdvancedDataTable] Colunas alteradas:', newColumns)
          setLocalColumns(newColumns)
          onColumnReorder?.(newColumns)
        }}
        onReset={() => {
          console.log('🔄 [AdvancedDataTable] Resetando colunas:', columns)
          setLocalColumns(columns)
          onColumnReorder?.(columns)
        }}
      />
      
      {/* Dropdown de opções da coluna */}
      {columnDropdownOpen && columnDropdownPosition && createPortal(
        <div 
          className="column-dropdown fixed w-56 bg-white rounded-lg shadow-2xl border-2 border-gray-300 py-1"
          style={{
            top: `${columnDropdownPosition.top}px`,
            left: `${columnDropdownPosition.left}px`,
            zIndex: 40
          }}
        >
          {/* Ordenação */}
          <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">
            Ordenação
          </div>
          
          <button
            onClick={() => handleSortAscending(columnDropdownOpen)}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2"
          >
            <ArrowUp className="w-4 h-4 text-gray-600" />
            <span>Ascendente</span>
          </button>
          
          <button
            onClick={() => handleSortDescending(columnDropdownOpen)}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2"
          >
            <ArrowDown className="w-4 h-4 text-gray-600" />
            <span>Descendente</span>
          </button>
          
          {/* Separador */}
          <div className="border-t border-gray-100 my-1"></div>
          
          {/* Ações */}
          <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Ações
          </div>
          
          <button
            onClick={() => handleDownloadColumn(columnDropdownOpen)}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2"
          >
            <Download className="w-4 h-4 text-gray-600" />
            <span>Baixar</span>
          </button>
          
          <button
            onClick={() => handleRenameColumn(columnDropdownOpen)}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2"
          >
            <Edit2 className="w-4 h-4 text-gray-600" />
            <span>Renomear Coluna</span>
          </button>
          
          {localColumns.find(col => col.id === columnDropdownOpen)?.pinned && (
          <button
            onClick={() => handleUnpinColumn(columnDropdownOpen)}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2"
          >
            <PinOff className="w-4 h-4 text-gray-600" />
            <span>Desafixar Coluna</span>
          </button>
        )}
        
        {allowAddColumns && (
          <button
            onClick={() => {
              setShowAddColumnModal(true)
              handleCloseColumnDropdown()
            }}
            className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2"
          >
            <Plus className="w-4 h-4 text-gray-600" />
            <span>Adicionar Coluna</span>
          </button>
        )}
        
        {/* Editar cores (apenas para colunas select/status com opções) */}
        {(() => {
          const column = localColumns.find(col => col.id === columnDropdownOpen)
          const hasOptions = column && (column.type === 'select' || column.type === 'status') && column.options && column.options.length > 0
          
          return hasOptions && (
            <button
              onClick={() => {
                setEditingColorsColumnId(columnDropdownOpen)
                setShowEditColorsModal(true)
                handleCloseColumnDropdown()
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-purple-50 flex items-center space-x-2 text-purple-600"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
              <span>Editar Cores</span>
            </button>
          )
        })()}
        
        {/* Excluir coluna customizada (apenas colunas criadas pelo usuário) */}
        {customColumnIds.includes(columnDropdownOpen || '') && (
          <>
            <div className="border-t border-gray-100 my-1"></div>
            <button
              onClick={() => handleDeleteColumn(columnDropdownOpen!)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-red-50 flex items-center space-x-2 text-red-600"
            >
              <X className="w-4 h-4" />
              <span>Excluir Coluna</span>
            </button>
          </>
        )}
      </div>,
      document.body
    )}

    {/* Modal para adicionar coluna - Wizard em Steps */}
    {showAddColumnModal && createPortal(
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100000] p-2 sm:p-4 overflow-y-auto">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-auto animate-in fade-in-0 zoom-in-95 duration-300 max-h-[95vh] flex flex-col my-auto">
          {/* Header com Progress Bar */}
          <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-xl flex-shrink-0">
            {/* Progress Steps */}
            <div className="flex items-center justify-center mb-3 sm:mb-4">
              {[1, 2, 3].map((step) => (
                <div key={step} className="flex items-center">
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold transition-all duration-300 ${
                    step <= addColumnStep 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-200 text-gray-500'
                  }`}>
                    {step}
                  </div>
                  {step < 3 && (
                    <div className={`w-8 sm:w-12 h-1 mx-1 sm:mx-2 transition-all duration-300 ${
                      step < addColumnStep ? 'bg-blue-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            
            {/* Step Titles */}
            <div className="text-center">
              <h3 className="text-lg sm:text-xl font-semibold text-gray-900">
                {addColumnStep === 1 && '✨ Informações Básicas'}
                {addColumnStep === 2 && '⚙️ Configurações'}
                {addColumnStep === 3 && '👀 Preview & Confirmação'}
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 mt-1">
                {addColumnStep === 1 && 'Defina o nome e tipo da nova coluna'}
                {addColumnStep === 2 && 'Configure as opções avançadas'}
                {addColumnStep === 3 && 'Revise e confirme a nova coluna'}
              </p>
            </div>
          </div>
          
          {/* Form Content - Baseado no Step */}
          <div 
            className="px-4 sm:px-6 py-4 sm:py-6 overflow-y-auto flex-1 min-h-0"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#D1D5DB #F3F4F6'
            }}
          >
            {/* STEP 1: Informações Básicas */}
            {addColumnStep === 1 && (
              <div className={DESIGN_SYSTEM.spacing.lg}>
                <div className={DESIGN_SYSTEM.spacing.xs}>
                  <label className={DESIGN_SYSTEM.typography.label}>
                    Nome da Coluna *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={newColumn.label}
                      onChange={(e) => handleLabelChange(e.target.value)}
                      className={`${DESIGN_SYSTEM.input.base} ${
                        newColumn.label.trim() 
                          ? DESIGN_SYSTEM.input.success 
                          : DESIGN_SYSTEM.input.default
                      } ${newColumn.label.trim() ? 'pr-10' : ''} transition-all duration-200`}
                      placeholder="Ex: Notas do Cliente"
                      autoFocus
                    />
                    {newColumn.label.trim() && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 animate-in zoom-in-50 duration-200">
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-start space-x-2 mt-1">
                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
                    <p className={DESIGN_SYSTEM.typography.caption}>
                      Nome que aparecerá no cabeçalho da coluna
                    </p>
                  </div>
                </div>
                
                <div className={DESIGN_SYSTEM.spacing.xs}>
                  <label className={DESIGN_SYSTEM.typography.label}>
                    Chave da Coluna *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={newColumn.key}
                      onChange={(e) => handleKeyChange(e.target.value)}
                      className={`${DESIGN_SYSTEM.input.base} ${
                        newColumn.key && !isKeyUnique(newColumn.key) 
                          ? DESIGN_SYSTEM.input.error 
                          : newColumn.key 
                            ? DESIGN_SYSTEM.input.success 
                            : DESIGN_SYSTEM.input.default
                      } pr-10`}
                      placeholder="Ex: notas_do_cliente"
                    />
                    {newColumn.key && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 animate-in zoom-in-50 duration-200">
                        {isKeyUnique(newColumn.key) ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 animate-in spin-in-180 duration-300" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500 animate-in shake duration-300" />
                        )}
                      </div>
                    )}
                  </div>
                  
                  {/* Mensagens de Validação */}
                  {newColumn.key && (
                    <div className={`flex items-start space-x-2 mt-1 animate-in slide-in-from-top-2 duration-200 ${
                      isKeyUnique(newColumn.key) ? 'text-green-600' : 'text-red-600'
                    }`}>
                      <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <p className="text-xs">
                        {isKeyUnique(newColumn.key) 
                          ? '✓ Chave válida e disponível' 
                          : '✗ Esta chave já existe. Por favor, escolha outra.'}
                      </p>
                    </div>
                  )}
                  
                  {!newColumn.key && (
                    <p className={DESIGN_SYSTEM.typography.caption}>
                      Identificador único (gerado automaticamente a partir do nome)
                    </p>
                  )}
                </div>
                
                <div className={DESIGN_SYSTEM.spacing.xs}>
                  <label className={DESIGN_SYSTEM.typography.label}>
                    Tipo da Coluna
                  </label>
                  <select
                    value={newColumn.type}
                    onChange={(e) => {
                      const newType = e.target.value as any
                      setNewColumn(prev => ({ ...prev, type: newType }))
                      // Limpar opções se mudar de tipo
                      if (newType !== 'select') {
                        setSelectOptions([])
                        setNewOption('')
                        setOptionColors({})
                      }
                    }}
                    className={`${DESIGN_SYSTEM.input.base} ${DESIGN_SYSTEM.input.default}`}
                  >
                    <option value="text">📝 Texto</option>
                    <option value="number">🔢 Número</option>
                    <option value="date">📅 Data</option>
                    <option value="select">📋 Seleção</option>
                    <option value="status">🏷️ Status</option>
                  </select>
                </div>
                
                {/* Gerenciamento de Opções para tipo Seleção */}
                {newColumn.type === 'select' && (
                  <div className={`${DESIGN_SYSTEM.spacing.xs} animate-in slide-in-from-top-4 duration-300`}>
                    <label className={DESIGN_SYSTEM.typography.label}>
                      Opções de Seleção *
                    </label>
                    
                    {/* Input para adicionar nova opção */}
                    <div className="flex gap-2">
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          value={newOption}
                          onChange={(e) => setNewOption(e.target.value)}
                          onKeyDown={handleAddOptionOnEnter}
                          className={`${DESIGN_SYSTEM.input.base} ${DESIGN_SYSTEM.input.default}`}
                          placeholder="Digite uma opção e pressione Enter"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddOption}
                        disabled={!newOption.trim()}
                        className={`${DESIGN_SYSTEM.button.base} ${DESIGN_SYSTEM.button.sizes.md} ${DESIGN_SYSTEM.button.variants.primary} ${DESIGN_SYSTEM.button.disabled} flex-shrink-0`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    
                    {/* Lista de opções adicionadas */}
                    {selectOptions.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {selectOptions.map((option, index) => {
                          const currentColors = optionColors[option] || COLOR_PRESETS[index % COLOR_PRESETS.length]
                          
                          return (
                          <div
                            key={index}
                              className="flex items-center gap-2 p-2 bg-gray-50 border border-gray-200 rounded-lg group hover:bg-gray-100 transition-colors animate-in slide-in-from-left-2 duration-200"
                            >
                              {/* Preview da cor */}
                              <span 
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold border shadow-sm flex-shrink-0"
                                style={{
                                  background: currentColors.background,
                                  color: currentColors.text,
                                  borderColor: currentColors.border
                                }}
                              >
                                {option}
                              </span>
                              
                              {/* Dropdown de cores (React) */}
                              <div className="relative flex-shrink-0">
                                <button
                                  type="button"
                                  className="p-1.5 hover:bg-gray-200 rounded transition-colors"
                                  title="Escolher cor"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setOpenColorDropdownIndex(prev => prev === index ? null : index)
                                  }}
                                >
                                  <div 
                                    className="w-5 h-5 rounded-full border-2"
                                    style={{
                                      background: currentColors.background,
                                      borderColor: currentColors.border
                                    }}
                                  />
                                </button>
                                {openColorDropdownIndex === index && (
                                  <div className="absolute left-0 top-full mt-1 bg-white border-2 border-gray-300 rounded-lg shadow-xl p-2 z-40 grid grid-cols-6 gap-1.5 w-56">
                                    {COLOR_PRESETS.map((preset, presetIndex) => (
                                      <button
                                        key={presetIndex}
                                        type="button"
                                        className="w-7 h-7 rounded-full border-2 hover:scale-125 transition-transform flex items-center justify-center text-base cursor-pointer"
                                        style={{ background: preset.background, borderColor: preset.border }}
                                        title={preset.name}
                                        onClick={() => {
                                          setOptionColors(prev => ({
                                            ...prev,
                                            [option]: {
                                              background: preset.background,
                                              text: preset.text,
                                              border: preset.border
                                            }
                                          }))
                                          setOpenColorDropdownIndex(null)
                                        }}
                                      >
                                        {preset.icon}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                              
                              <span className="flex-1 text-sm text-gray-700">{option}</span>
                              
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(index)}
                                className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          )
                        })}
                      </div>
                    )}
                    
                    {/* Mensagem informativa */}
                    <div className="flex items-start space-x-2 mt-2">
                      <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
                      <p className={DESIGN_SYSTEM.typography.caption}>
                        {selectOptions.length === 0 
                          ? 'Adicione pelo menos uma opção para continuar'
                          : `${selectOptions.length} opção(ões) adicionada(s)`}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: Configurações Avançadas */}
            {addColumnStep === 2 && (
              <div className={DESIGN_SYSTEM.spacing.lg}>
                {/* Largura */}
                <div className={DESIGN_SYSTEM.spacing.xs}>
                  <label className={DESIGN_SYSTEM.typography.label}>
                    Largura da Coluna
                  </label>
                  <input
                    type="number"
                    value={newColumn.width}
                    onChange={(e) => setNewColumn(prev => ({ ...prev, width: parseInt(e.target.value) || 150 }))}
                    className={`${DESIGN_SYSTEM.input.base} ${
                      newColumn.width && newColumn.width >= 100 && newColumn.width <= 500
                        ? DESIGN_SYSTEM.input.success
                        : DESIGN_SYSTEM.input.default
                    }`}
                    min="100"
                    max="500"
                  />
                  <div className="flex items-start space-x-2 mt-1">
                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
                    <p className={DESIGN_SYSTEM.typography.caption}>
                      Largura entre 100px e 500px (padrão: 150px)
                    </p>
                  </div>
                </div>
                
                {/* Opções de Comportamento */}
                <div className={DESIGN_SYSTEM.spacing.md}>
                  <h4 className={DESIGN_SYSTEM.typography.h4}>Comportamento da Coluna</h4>
                  <div className="grid grid-cols-1 gap-3 mt-3">
                    <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-blue-300 cursor-pointer transition-all duration-200 hover:shadow-sm">
                      <input
                        type="checkbox"
                        checked={newColumn.sortable}
                        onChange={(e) => setNewColumn(prev => ({ ...prev, sortable: e.target.checked }))}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 transition-transform hover:scale-110"
                      />
                      <span className={DESIGN_SYSTEM.typography.body}>🔄 Ordenável</span>
                    </label>
                    
                    <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-blue-300 cursor-pointer transition-all duration-200 hover:shadow-sm">
                      <input
                        type="checkbox"
                        checked={newColumn.editable}
                        onChange={(e) => setNewColumn(prev => ({ ...prev, editable: e.target.checked }))}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 transition-transform hover:scale-110"
                      />
                      <span className={DESIGN_SYSTEM.typography.body}>✏️ Editável</span>
                    </label>
                    
                    <label className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-blue-300 cursor-pointer transition-all duration-200 hover:shadow-sm">
                      <input
                        type="checkbox"
                        checked={newColumn.visible}
                        onChange={(e) => setNewColumn(prev => ({ ...prev, visible: e.target.checked }))}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 transition-transform hover:scale-110"
                      />
                      <span className={DESIGN_SYSTEM.typography.body}>👁️ Visível inicialmente</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Preview & Confirmação */}
            {addColumnStep === 3 && (
              <div className={DESIGN_SYSTEM.spacing.lg}>
                {/* Alerta Informativo */}
                <div className="flex items-start space-x-3 p-4 bg-blue-50 border border-blue-200 rounded-lg animate-in slide-in-from-top-4 duration-300">
                  <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5 animate-pulse" />
                  <div>
                    <h5 className={`${DESIGN_SYSTEM.typography.h4} ${DESIGN_SYSTEM.colors.primary.text} mb-1`}>
                      Pronto para adicionar!
                    </h5>
                    <p className={`${DESIGN_SYSTEM.typography.caption} text-blue-700`}>
                      Revise as informações abaixo e clique em "Adicionar Coluna" para confirmar. A coluna será adicionada à tabela e estará disponível imediatamente.
                    </p>
                  </div>
                </div>
                
                <div className={`${DESIGN_SYSTEM.colors.primary.bg} border ${DESIGN_SYSTEM.colors.primary.border} rounded-lg p-4 animate-in slide-in-from-left-4 duration-300`}>
                  <h4 className={`${DESIGN_SYSTEM.typography.h4} ${DESIGN_SYSTEM.colors.primary.text} mb-3`}>
                    📋 Resumo da Nova Coluna
                  </h4>
                  <div className={DESIGN_SYSTEM.spacing.xs}>
                    <div className="flex justify-between">
                      <span className={DESIGN_SYSTEM.typography.body}>Nome:</span>
                      <span className={`${DESIGN_SYSTEM.typography.body} font-semibold text-gray-900`}>{newColumn.label}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={DESIGN_SYSTEM.typography.body}>Chave:</span>
                      <span className="font-mono text-sm text-gray-700">{newColumn.key}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={DESIGN_SYSTEM.typography.body}>Tipo:</span>
                      <span className={`${DESIGN_SYSTEM.badge.base} ${DESIGN_SYSTEM.badge.variants.primary}`}>{newColumn.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className={DESIGN_SYSTEM.typography.body}>Largura:</span>
                      <span className={DESIGN_SYSTEM.typography.body}>{newColumn.width}px</span>
                    </div>
                    {newColumn.type === 'select' && selectOptions.length > 0 && (
                      <div className="flex flex-col space-y-1">
                        <span className={DESIGN_SYSTEM.typography.body}>Opções:</span>
                        <div className="flex flex-wrap gap-1">
                          {selectOptions.map((option, index) => {
                            const colors = optionColors[option] || COLOR_PRESETS[index % COLOR_PRESETS.length]
                            return (
                              <span 
                                key={index} 
                                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-sm"
                                style={{
                                  background: colors.background,
                                  color: colors.text,
                                  borderColor: colors.border
                                }}
                              >
                                {option}
                              </span>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Preview da Coluna na Tabela */}
                <div className={DESIGN_SYSTEM.spacing.xs}>
                  <label className={DESIGN_SYSTEM.typography.label}>
                    Preview na Tabela
                  </label>
                  <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm animate-in slide-in-from-right-4 duration-300 hover:shadow-md transition-shadow">
                    <div className="bg-gray-50 px-4 py-3 border-b">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                          <span className={`${DESIGN_SYSTEM.typography.body} font-semibold text-gray-900`}>{newColumn.label}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`${DESIGN_SYSTEM.badge.base} ${DESIGN_SYSTEM.badge.variants.primary}`}>
                            {newColumn.type}
                          </span>
                          <span className={DESIGN_SYSTEM.typography.caption}>•</span>
                          <span className={DESIGN_SYSTEM.typography.caption}>{newColumn.width}px</span>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-white">
                      <div className={`${DESIGN_SYSTEM.typography.caption} italic`}>Dados da coluna aparecerão aqui...</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Footer com Navegação por Steps */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-gray-100 bg-gray-50 rounded-b-xl flex-shrink-0">
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2 sm:gap-0">
              {/* Botão Anterior */}
              <div className="order-2 sm:order-1">
                {addColumnStep > 1 && (
                  <button
                    onClick={handlePrevStep}
                    className={`${DESIGN_SYSTEM.button.base} ${DESIGN_SYSTEM.button.sizes.md} ${DESIGN_SYSTEM.button.variants.secondary} w-full sm:w-auto`}
                  >
                    ← Anterior
                  </button>
                )}
              </div>
              
              {/* Botões do Centro */}
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 order-1 sm:order-2">
                <button
                  onClick={handleCancelAddColumn}
                  className={`${DESIGN_SYSTEM.button.base} ${DESIGN_SYSTEM.button.sizes.md} ${DESIGN_SYSTEM.button.variants.secondary} w-full sm:w-auto`}
                >
                  Cancelar
                </button>
                
                {addColumnStep < 3 ? (
                  <div className="relative group w-full sm:w-auto">
                    <button
                      onClick={handleNextStep}
                      disabled={
                        addColumnStep === 1 && (
                          !newColumn.label.trim() || 
                          !newColumn.key.trim() || 
                          !isKeyUnique(newColumn.key) ||
                          (newColumn.type === 'select' && selectOptions.length === 0)
                        )
                      }
                      className={`${DESIGN_SYSTEM.button.base} ${DESIGN_SYSTEM.button.sizes.md} ${DESIGN_SYSTEM.button.variants.primary} ${DESIGN_SYSTEM.button.disabled} w-full sm:w-auto transform hover:scale-105 active:scale-95 transition-transform`}
                    >
                      Próximo →
                    </button>
                    {addColumnStep === 1 && (
                      !newColumn.label.trim() || 
                      !newColumn.key.trim() || 
                      !isKeyUnique(newColumn.key) ||
                      (newColumn.type === 'select' && selectOptions.length === 0)
                    ) && (
                      <div className="hidden sm:block absolute bottom-full right-0 mb-2 w-64 bg-gray-900 text-white text-xs rounded-lg p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-pre-line">
                        {!newColumn.label.trim() && '• Preencha o nome da coluna\n'}
                        {!newColumn.key.trim() && '• Preencha a chave da coluna\n'}
                        {newColumn.key && !isKeyUnique(newColumn.key) && '• A chave já existe\n'}
                        {newColumn.type === 'select' && selectOptions.length === 0 && '• Adicione pelo menos uma opção'}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="relative group w-full sm:w-auto">
                    <button
                      onClick={handleAddColumn}
                      disabled={!newColumn.label.trim() || !newColumn.key.trim() || !isKeyUnique(newColumn.key)}
                      className={`${DESIGN_SYSTEM.button.base} ${DESIGN_SYSTEM.button.sizes.md} ${DESIGN_SYSTEM.button.variants.success} ${DESIGN_SYSTEM.button.disabled} w-full sm:w-auto transform hover:scale-105 active:scale-95 transition-transform`}
                    >
                      ✨ Adicionar Coluna
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>,
      document.body
    )}

      {/* Modal de Editar Cores */}
      {showEditColorsModal && editingColorsColumnId && createPortal(
        (() => {
          const column = localColumns.find(col => col.id === editingColorsColumnId)
          if (!column || !column.options) return null
          
          return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100000] p-4">
              <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-pink-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                        🎨 Editar Cores
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Personalize as cores de cada opção da coluna "{column.label}"
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setShowEditColorsModal(false)
                        setEditingColorsColumnId(null)
                      }}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <X className="w-5 h-5 text-gray-500" />
                    </button>
                  </div>
                </div>
                
                {/* Content - Lista de opções */}
                <div className="flex-1 overflow-y-auto p-6">
                  <div className="space-y-4">
                    {column.options.map((option, index) => {
                      const currentColors = column.colorConfig?.[option] || COLOR_PRESETS[index % COLOR_PRESETS.length]
                      
                      return (
                        <div key={index} className="space-y-2">
                          {/* Opção com preview */}
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-gray-700">{option}</span>
                            {/* Preview do badge */}
                            <span 
                              className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border shadow-sm"
                              style={{
                                background: currentColors.background,
                                color: currentColors.text,
                                borderColor: currentColors.border
                              }}
                            >
                              {option}
                            </span>
                          </div>
                          
                          {/* Paleta de cores em linha horizontal */}
                          <div className="flex flex-wrap gap-1.5">
                            {COLOR_PRESETS.map((preset, presetIndex) => (
                              <button
                                key={presetIndex}
                                type="button"
                                onClick={() => {
                                  const updatedColumns = localColumns.map(col => {
                                    if (col.id === editingColorsColumnId) {
                                      return {
                                        ...col,
                                        colorConfig: {
                                          ...col.colorConfig,
                                          [option]: {
                                            background: preset.background,
                                            text: preset.text,
                                            border: preset.border
                                          }
                                        }
                                      }
                                    }
                                    return col
                                  })
                                  setLocalColumns(updatedColumns)
                                  onColumnReorder?.(updatedColumns)
                                }}
                                className={`w-8 h-8 rounded-full border-2 hover:scale-110 transition-transform flex items-center justify-center text-base cursor-pointer ${
                                  currentColors.background === preset.background ? 'ring-2 ring-purple-500 ring-offset-2' : ''
                                }`}
                                style={{
                                  background: preset.background,
                                  borderColor: preset.border
                                }}
                                title={preset.name}
                              >
                                {preset.icon}
                              </button>
                            ))}
                          </div>
                          
                          {/* Separador */}
                          {column.options && index < column.options.length - 1 && (
                            <div className="border-t border-gray-100 pt-2"></div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
                
                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowEditColorsModal(false)
                      setEditingColorsColumnId(null)
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Fechar
                  </button>
                  <button
                    onClick={async () => {
                      if (!formId || !editingColorsColumnId) {
                        showErrorToast('Erro ao salvar', 'Informações insuficientes para salvar as cores')
                        return
                      }
                      
                      try {
                        const column = localColumns.find(col => col.id === editingColorsColumnId)
                        if (!column) {
                          showErrorToast('Erro ao salvar', 'Coluna não encontrada')
                          return
                        }
                        
                        // Se onColumnUpdate for fornecido, usar o callback
                        if (onColumnUpdate) {
                          await onColumnUpdate(editingColorsColumnId, {
                            colorConfig: column.colorConfig
                          })
                        } else {
                          // Caso contrário, fazer requisição direta ao backend
                          const response = await fetch(apiUrl.forms.columns.update(formId, editingColorsColumnId), {
                            method: 'PUT',
                            headers: {
                              'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                              colorConfig: column.colorConfig
                            })
                          })
                          
                          if (!response.ok) {
                            throw new Error('Erro ao salvar configurações de cores')
                          }
                        }
                        
                        setShowEditColorsModal(false)
                        setEditingColorsColumnId(null)
                        success('Cores atualizadas!', 'As cores da coluna foram personalizadas e salvas')
                      } catch (err) {
                        console.error('❌ Erro ao salvar cores:', err)
                        showErrorToast('Erro ao salvar', 'Não foi possível salvar as configurações de cores')
                      }
                    }}
                    className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700"
                  >
                    Salvar Cores
                  </button>
                </div>
              </div>
            </div>
          )
        })(),
        document.body
      )}

      {/* Context Menu - Botão Direito na Linha */}
      {contextMenu && createPortal(
        <>
          {/* Backdrop invisível */}
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setContextMenu(null)}
          />
          
          {/* Menu */}
          <div 
            className="row-context-menu fixed z-50 bg-white rounded-lg shadow-2xl border-2 border-gray-300 py-1 min-w-[220px]"
            style={{
              top: `${contextMenu.y}px`,
              left: `${contextMenu.x}px`
            }}
          >
            <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">
              Ações da Linha
            </div>
            
            {onRowInsert && (
              <>
                <button
                  onClick={() => {
                    onRowInsert('above', contextMenu.rowId)
                    setContextMenu(null)
                    success('Linha inserida!', 'Uma nova linha foi adicionada acima')
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 flex items-center space-x-2 text-gray-700"
                >
                  <ArrowUp className="w-4 h-4 text-blue-600" />
                  <span>Inserir Linha Acima</span>
                </button>
                
                <button
                  onClick={() => {
                    onRowInsert('below', contextMenu.rowId)
                    setContextMenu(null)
                    success('Linha inserida!', 'Uma nova linha foi adicionada abaixo')
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 flex items-center space-x-2 text-gray-700"
                >
                  <ArrowDown className="w-4 h-4 text-blue-600" />
                  <span>Inserir Linha Abaixo</span>
                </button>
                
                <div className="border-t border-gray-100 my-1"></div>
              </>
            )}
            
            <button
              onClick={() => {
                handleSelectRow(contextMenu.rowId)
                setContextMenu(null)
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2 text-gray-700"
            >
              <CheckCircle2 className="w-4 h-4 text-gray-600" />
              <span>Selecionar Linha</span>
            </button>
            
            {onRowDuplicate && (
              <button
                onClick={() => {
                  handleDuplicateRow(contextMenu.rowId)
                  setContextMenu(null)
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-green-50 flex items-center space-x-2 text-gray-700"
              >
                <Plus className="w-4 h-4 text-green-600" />
                <span>Duplicar Linha</span>
              </button>
            )}
            
            {onRowMove && (
              <>
                <button
                  onClick={() => {
                    handleMoveRow(contextMenu.rowId, 'up')
                    setContextMenu(null)
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-yellow-50 flex items-center space-x-2 text-gray-700"
                >
                  <ArrowUp className="w-4 h-4 text-yellow-600" />
                  <span>Mover para Cima</span>
                </button>
                
                <button
                  onClick={() => {
                    handleMoveRow(contextMenu.rowId, 'down')
                    setContextMenu(null)
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-yellow-50 flex items-center space-x-2 text-gray-700"
                >
                  <ArrowDown className="w-4 h-4 text-yellow-600" />
                  <span>Mover para Baixo</span>
                </button>
              </>
            )}
            
            {onRowDelete && (
              <button
                onClick={() => {
                  handleDeleteRow(contextMenu.rowId)
                  setContextMenu(null)
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-red-50 flex items-center space-x-2 text-red-700"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
                <span>Deletar Linha</span>
              </button>
            )}
            
            <button
              onClick={() => {
                toggleFavorite(contextMenu.rowId)
                setContextMenu(null)
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center space-x-2 text-gray-700"
            >
              <Star className="w-4 h-4 text-yellow-600" />
              <span>
                {favorites.has(contextMenu.rowId) ? 'Remover dos Favoritos' : 'Adicionar aos Favoritos'}
              </span>
            </button>
          </div>
        </>,
        document.body
      )}

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onClose={removeToast} position="top-right" />
      
      {/* Resize Preview Line & Tooltip */}
      {resizePreviewWidth && resizePreviewX && (
        <>
          {/* Linha vertical de preview */}
          <div
            className="fixed top-0 bottom-0 w-0.5 bg-blue-500 pointer-events-none z-50"
            style={{ left: `${resizePreviewX}px` }}
          />
          {/* Tooltip com largura */}
          <div
            className="fixed bg-blue-600 text-white px-3 py-1.5 rounded-lg shadow-lg text-sm font-semibold pointer-events-none z-50"
            style={{ 
              left: `${resizePreviewX}px`,
              top: '50%',
              transform: 'translate(-50%, -50%)'
            }}
          >
            {resizePreviewWidth}px
          </div>
        </>
      )}
    </div>
  )
}

