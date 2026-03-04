/**
 * Hook de navegação por teclado para o grid.
 * Setas, Tab, Enter, Escape, Delete, F2.
 * Listener ativo apenas quando o grid contém foco.
 */

import { useEffect, useCallback, RefObject } from 'react'
import type { CellPosition } from '@japhub/shared'

interface UseGridKeyboardOptions {
  gridRef: RefObject<HTMLDivElement | null>
  focusedCell: CellPosition | null
  editingCell: CellPosition | null
  moveFocus: (dRow: number, dCol: number, expand?: boolean) => void
  selectAll: () => void
  onStartEdit: (pos: CellPosition) => void
  onCancelEdit: () => void
  onCommitEdit: () => void
  onDeleteSelection: () => void
  onCopy: () => void
  onPaste: () => void
  onUndo: () => void
  onRedo: () => void
}

export function useGridKeyboard({
  gridRef,
  focusedCell,
  editingCell,
  moveFocus,
  selectAll,
  onStartEdit,
  onCancelEdit,
  onCommitEdit,
  onDeleteSelection,
  onCopy,
  onPaste,
  onUndo,
  onRedo,
}: UseGridKeyboardOptions) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Verificar se o grid contém foco
      if (!gridRef.current?.contains(document.activeElement) && document.activeElement !== gridRef.current) {
        return
      }

      const ctrl = e.ctrlKey || e.metaKey

      // Se está editando, apenas Enter/Escape/Tab são relevantes
      if (editingCell) {
        if (e.key === 'Escape') {
          e.preventDefault()
          onCancelEdit()
        } else if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault()
          onCommitEdit()
          moveFocus(1, 0) // mover para baixo após Enter
        } else if (e.key === 'Tab') {
          e.preventDefault()
          onCommitEdit()
          moveFocus(0, e.shiftKey ? -1 : 1) // mover para direita/esquerda
        }
        return
      }

      // Undo/Redo
      if (ctrl && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        onUndo()
        return
      }
      if (ctrl && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault()
        onRedo()
        return
      }

      // Copy/Paste
      if (ctrl && e.key === 'c') {
        e.preventDefault()
        onCopy()
        return
      }
      if (ctrl && e.key === 'v') {
        e.preventDefault()
        onPaste()
        return
      }

      // Select all
      if (ctrl && e.key === 'a') {
        e.preventDefault()
        selectAll()
        return
      }

      // Sem foco, não processar navegação
      if (!focusedCell) return

      // Navegação
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault()
          moveFocus(-1, 0, e.shiftKey)
          break
        case 'ArrowDown':
          e.preventDefault()
          moveFocus(1, 0, e.shiftKey)
          break
        case 'ArrowLeft':
          e.preventDefault()
          moveFocus(0, -1, e.shiftKey)
          break
        case 'ArrowRight':
          e.preventDefault()
          moveFocus(0, 1, e.shiftKey)
          break
        case 'Tab':
          e.preventDefault()
          moveFocus(0, e.shiftKey ? -1 : 1)
          break
        case 'Enter':
          e.preventDefault()
          onStartEdit(focusedCell)
          break
        case 'F2':
          e.preventDefault()
          onStartEdit(focusedCell)
          break
        case 'Delete':
        case 'Backspace':
          e.preventDefault()
          onDeleteSelection()
          break
        default:
          // Se digitar um caractere alfanumérico, iniciar edição
          if (e.key.length === 1 && !ctrl && !e.altKey) {
            onStartEdit(focusedCell)
            // NÃO prevenir default para o caractere ser inserido no input
          }
          break
      }
    },
    [
      gridRef,
      focusedCell,
      editingCell,
      moveFocus,
      selectAll,
      onStartEdit,
      onCancelEdit,
      onCommitEdit,
      onDeleteSelection,
      onCopy,
      onPaste,
      onUndo,
      onRedo,
    ]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}
