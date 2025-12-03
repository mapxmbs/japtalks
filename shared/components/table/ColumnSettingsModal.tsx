import React, { useState } from 'react'
import { 
  Eye, 
  EyeOff, 
  Pin, 
  PinOff, 
  GripVertical, 
  Search,
  RotateCcw
} from 'lucide-react'
import { Modal } from '../ui/Modal'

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
  options?: string[]
  colorConfig?: Record<string, { background: string; text: string; border: string }>
}

interface ColumnSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  columns: Column[]
  onColumnChange: (columns: Column[]) => void
  onReset: () => void
}

export const ColumnSettingsModal: React.FC<ColumnSettingsModalProps> = ({
  isOpen,
  onClose,
  columns,
  onColumnChange,
  onReset
}) => {
  // 🔍 DEBUG: Log das props recebidas
  console.log('🔍 [ColumnSettingsModal] Props recebidas:', {
    isOpen,
    columns: columns?.length || 0,
    columnsData: columns
  })

  const [localColumns, setLocalColumns] = useState<Column[]>(columns || [])
  const [searchTerm, setSearchTerm] = useState('')
  const [draggedItem, setDraggedItem] = useState<string | null>(null)

  // 🔍 DEBUG: Log do estado local
  console.log('🔍 [ColumnSettingsModal] Estado local:', {
    localColumns: localColumns.length,
    localColumnsData: localColumns
  })

  // Atualizar colunas locais quando props mudarem
  React.useEffect(() => {
    console.log('🔄 [ColumnSettingsModal] Atualizando colunas:', columns)
    setLocalColumns(columns || [])
  }, [columns])

  const filteredColumns = localColumns.filter(col =>
    col.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    col.key.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // 🔍 DEBUG: Log das colunas filtradas
  console.log('🔍 [ColumnSettingsModal] Colunas filtradas:', {
    filteredColumns: filteredColumns.length,
    searchTerm,
    hasSearchTerm: searchTerm.length > 0
  })

  // Verificar se há colunas disponíveis
  if (localColumns.length === 0) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Configurações de Colunas"
        size="xl"
      >
        <div className="p-8 text-center">
          <div className="text-gray-500 mb-4">
            <EyeOff className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhuma coluna disponível
            </h3>
            <p className="text-gray-500">
              Não há colunas para configurar no momento.
            </p>
          </div>
          <button
            onClick={onClose}
            className="btn btn-primary"
          >
            Fechar
          </button>
        </div>
      </Modal>
    )
  }

  const handleColumnVisibility = (columnId: string, visible: boolean) => {
    const updated = localColumns.map(col =>
      col.id === columnId ? { ...col, visible } : col
    )
    setLocalColumns(updated)
  }

  const handleColumnPin = (columnId: string, pinned: boolean) => {
    const updated = localColumns.map(col =>
      col.id === columnId ? { ...col, pinned } : col
    )
    setLocalColumns(updated)
  }

  const handleColumnWidth = (columnId: string, width: number) => {
    const updated = localColumns.map(col =>
      col.id === columnId ? { ...col, width } : col
    )
    setLocalColumns(updated)
  }

  const handleColumnReorder = (fromIndex: number, toIndex: number) => {
    const updated = [...localColumns]
    const [movedItem] = updated.splice(fromIndex, 1)
    updated.splice(toIndex, 0, movedItem)
    setLocalColumns(updated)
  }

  const handleSave = () => {
    onColumnChange(localColumns)
    onClose()
  }

  const handleReset = () => {
    onReset()
    setLocalColumns(columns)
    onClose()
  }

  const handleDragStart = (e: React.DragEvent, columnId: string) => {
    setDraggedItem(columnId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault()
    
    if (draggedItem && draggedItem !== targetColumnId) {
      const fromIndex = localColumns.findIndex(col => col.id === draggedItem)
      const toIndex = localColumns.findIndex(col => col.id === targetColumnId)
      handleColumnReorder(fromIndex, toIndex)
    }
    
    setDraggedItem(null)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configurações de Colunas"
      size="xl"
    >
      <div className="space-y-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Buscar colunas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          />
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredColumns.map((column) => (
            <div
              key={column.id}
              className={`flex items-center justify-between p-3 border rounded-lg ${
                draggedItem === column.id ? 'opacity-50' : 'bg-white'
              }`}
              draggable
              onDragStart={(e) => handleDragStart(e, column.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              <div className="flex items-center space-x-3">
                <GripVertical className="w-4 h-4 text-gray-400 cursor-move" />
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={column.visible !== false}
                    onChange={(e) => handleColumnVisibility(column.id, e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="text-sm font-medium text-gray-900">
                    {column.label}
                  </span>
                  <span className="text-xs text-gray-500">
                    ({column.key})
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <label className="text-xs text-gray-500">Largura:</label>
                  <input
                    type="number"
                    value={column.width || 150}
                    onChange={(e) => handleColumnWidth(column.id, parseInt(e.target.value) || 150)}
                    className="w-20 px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    min="50"
                    max="500"
                  />
                </div>

                <button
                  onClick={() => handleColumnPin(column.id, !column.pinned)}
                  className={`p-2 rounded ${
                    column.pinned 
                      ? 'text-blue-600 bg-blue-100' 
                      : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                  }`}
                  title={column.pinned ? 'Despinar coluna' : 'Pinar coluna'}
                >
                  {column.pinned ? <Pin className="w-4 h-4" /> : <PinOff className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => handleColumnVisibility(column.id, !column.visible)}
                  className={`p-2 rounded ${
                    column.visible !== false
                      ? 'text-green-600 bg-green-100' 
                      : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                  }`}
                  title={column.visible !== false ? 'Ocultar coluna' : 'Exibir coluna'}
                >
                  {column.visible !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Total de colunas:</span>
              <span className="ml-2 font-medium">{localColumns.length}</span>
            </div>
            <div>
              <span className="text-gray-600">Visíveis:</span>
              <span className="ml-2 font-medium text-green-600">
                {localColumns.filter(col => col.visible !== false).length}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Pinadas:</span>
              <span className="ml-2 font-medium text-blue-600">
                {localColumns.filter(col => col.pinned).length}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Ocultas:</span>
              <span className="ml-2 font-medium text-gray-600">
                {localColumns.filter(col => col.visible === false).length}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <button
            onClick={handleReset}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Restaurar Padrão
          </button>

          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              Salvar Configurações
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

