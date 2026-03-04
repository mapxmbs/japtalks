/**
 * Hook de fill handle: arrastar a alça de uma célula para preencher o range.
 * MVP: repete o valor da célula de origem.
 */

import { useState, useCallback, useRef } from 'react'
import type { CellPosition, TableColumn, TableRow } from '@japhub/shared'
import { cellKey } from '@japhub/shared'

interface UseGridFillHandleOptions {
  rows: TableRow[]
  columns: TableColumn[]
  onCellChange: (rowId: string, columnKey: string, value: any) => void
}

export function useGridFillHandle({ rows, columns, onCellChange }: UseGridFillHandleOptions) {
  const [fillRange, setFillRange] = useState<Set<string> | null>(null)
  const sourceValue = useRef<any>(null)
  const sourceColumn = useRef<TableColumn | null>(null)
  const isDragging = useRef(false)
  const startPos = useRef<CellPosition | null>(null)

  const visibleColumns = columns.filter((c) => c.visible)

  const onFillStart = useCallback(
    (pos: CellPosition) => {
      isDragging.current = true
      startPos.current = pos

      const row = rows.find((r) => r.id === pos.rowId)
      const col = visibleColumns.find((c) => c.id === pos.columnId)
      if (row && col) {
        sourceValue.current = row[col.key]
        sourceColumn.current = col
      }
    },
    [rows, visibleColumns]
  )

  const onFillMove = useCallback(
    (pos: CellPosition) => {
      if (!isDragging.current || !startPos.current) return

      const rowIds = rows.map((r) => r.id)
      const colIds = visibleColumns.map((c) => c.id)
      const r1 = rowIds.indexOf(startPos.current.rowId)
      const r2 = rowIds.indexOf(pos.rowId)
      const ci = colIds.indexOf(startPos.current.columnId)

      // Fill handle só funciona vertical (para baixo / para cima)
      const minR = Math.min(r1, r2)
      const maxR = Math.max(r1, r2)
      const range = new Set<string>()

      for (let r = minR; r <= maxR; r++) {
        if (r !== r1 && rowIds[r]) {
          range.add(cellKey(rowIds[r], colIds[ci]))
        }
      }

      setFillRange(range)
    },
    [rows, visibleColumns]
  )

  const onFillEnd = useCallback(() => {
    if (!isDragging.current || !fillRange || fillRange.size === 0) {
      isDragging.current = false
      setFillRange(null)
      return
    }

    // Aplicar valor de origem a todo o range
    const col = sourceColumn.current
    if (col && col.editable !== false) {
      fillRange.forEach((key) => {
        const [rowId] = key.split(':')
        onCellChange(rowId, col.key, sourceValue.current)
      })
    }

    isDragging.current = false
    setFillRange(null)
    sourceValue.current = null
    sourceColumn.current = null
    startPos.current = null
  }, [fillRange, onCellChange])

  return {
    fillRange,
    onFillStart,
    onFillMove,
    onFillEnd,
  }
}
