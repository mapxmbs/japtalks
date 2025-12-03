import { useState, useCallback, useMemo } from 'react'

export interface TableColumn {
  id: string
  label: string
  key: string
  type?: 'text' | 'date' | 'status' | 'number' | 'select' | 'image'
  width?: number
  pinned?: boolean
  visible?: boolean
  sortable?: boolean
  editable?: boolean
  options?: string[]
}

export interface TableData {
  id: string
  [key: string]: any
}

export interface UseAdvancedTableProps {
  data: TableData[]
  columns: TableColumn[]
  onDataChange?: (id: string, field: string, value: any) => Promise<void>
  onColumnReorder?: (columns: TableColumn[]) => void
  onColumnVisibilityChange?: (columnId: string, visible: boolean) => void
  onColumnPin?: (columnId: string, pinned: boolean) => void
}

export const useAdvancedTable = ({
  data,
  columns,
  onDataChange,
  onColumnReorder,
  onColumnVisibilityChange,
  onColumnPin
}: UseAdvancedTableProps) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [sortColumn, setSortColumn] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [localColumns, setLocalColumns] = useState<TableColumn[]>(columns)
  const [isLoading, setIsLoading] = useState(false)

  // Filtrar e ordenar dados
  const filteredAndSortedData = useMemo(() => {
    let filtered = data

    // Filtro por busca
    if (searchTerm) {
      filtered = filtered.filter(row =>
        Object.values(row).some(value =>
          String(value).toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    }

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
  }, [data, searchTerm, sortColumn, sortDirection])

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

  // Handlers
  const handleSort = useCallback((columnId: string) => {
    if (sortColumn === columnId) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortColumn(columnId)
      setSortDirection('asc')
    }
  }, [sortColumn, sortDirection])

  const handleDataChange = useCallback(async (id: string, field: string, value: any) => {
    setIsLoading(true)
    try {
      await onDataChange?.(id, field, value)
    } catch (error) {
      console.error('Erro ao atualizar dados:', error)
    } finally {
      setIsLoading(false)
    }
  }, [onDataChange])

  const handleSelectRow = useCallback((rowId: string) => {
    const newSelected = new Set(selectedRows)
    if (newSelected.has(rowId)) {
      newSelected.delete(rowId)
    } else {
      newSelected.add(rowId)
    }
    setSelectedRows(newSelected)
  }, [selectedRows])

  const handleSelectAll = useCallback(() => {
    if (selectedRows.size === filteredAndSortedData.length) {
      setSelectedRows(new Set())
    } else {
      const allIds = new Set(filteredAndSortedData.map(row => row.id))
      setSelectedRows(allIds)
    }
  }, [selectedRows, filteredAndSortedData])

  const handleColumnVisibility = useCallback((columnId: string, visible: boolean) => {
    const updatedColumns = localColumns.map(col =>
      col.id === columnId ? { ...col, visible } : col
    )
    setLocalColumns(updatedColumns)
    onColumnVisibilityChange?.(columnId, visible)
  }, [localColumns, onColumnVisibilityChange])

  const handleColumnPin = useCallback((columnId: string, pinned: boolean) => {
    const updatedColumns = localColumns.map(col =>
      col.id === columnId ? { ...col, pinned } : col
    )
    setLocalColumns(updatedColumns)
    onColumnPin?.(columnId, pinned)
  }, [localColumns, onColumnPin])

  const handleColumnReorder = useCallback((newColumns: TableColumn[]) => {
    setLocalColumns(newColumns)
    onColumnReorder?.(newColumns)
  }, [onColumnReorder])

  const toggleFavorite = useCallback((rowId: string) => {
    const newFavorites = new Set(favorites)
    if (newFavorites.has(rowId)) {
      newFavorites.delete(rowId)
    } else {
      newFavorites.add(rowId)
    }
    setFavorites(newFavorites)
  }, [favorites])

  const clearSelection = useCallback(() => {
    setSelectedRows(new Set())
  }, [])

  const selectAll = useCallback(() => {
    const allIds = new Set(filteredAndSortedData.map(row => row.id))
    setSelectedRows(allIds)
  }, [filteredAndSortedData])

  const getSelectedData = useCallback(() => {
    return data.filter(row => selectedRows.has(row.id))
  }, [data, selectedRows])

  const getFavoriteData = useCallback(() => {
    return data.filter(row => favorites.has(row.id))
  }, [data, favorites])

  // Estatísticas
  const stats = useMemo(() => {
    return {
      total: data.length,
      filtered: filteredAndSortedData.length,
      selected: selectedRows.size,
      favorites: favorites.size,
      visibleColumns: visibleColumns.length,
      pinnedColumns: localColumns.filter(col => col.pinned).length
    }
  }, [data.length, filteredAndSortedData.length, selectedRows.size, favorites.size, visibleColumns.length, localColumns])

  return {
    // Estado
    searchTerm,
    setSearchTerm,
    sortColumn,
    sortDirection,
    selectedRows,
    favorites,
    localColumns,
    visibleColumns,
    isLoading,
    
    // Dados processados
    filteredAndSortedData,
    stats,
    
    // Handlers
    handleSort,
    handleDataChange,
    handleSelectRow,
    handleSelectAll,
    handleColumnVisibility,
    handleColumnPin,
    handleColumnReorder,
    toggleFavorite,
    clearSelection,
    selectAll,
    
    // Utilitários
    getSelectedData,
    getFavoriteData
  }
}
