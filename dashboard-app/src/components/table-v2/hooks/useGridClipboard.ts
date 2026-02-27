/**
 * Hook de clipboard (copy/paste TSV) para o grid.
 */

import { useCallback } from 'react'
import type { GridSelection, TableColumn, TableRow } from '@japhub/shared'
import { parseCellKey } from '@japhub/shared'

interface UseGridClipboardOptions {
  rows: TableRow[]
  columns: TableColumn[]
  selection: GridSelection
  onCellChange: (rowId: string, columnKey: string, value: any) => void
}

export function useGridClipboard({
  rows,
  columns,
  selection,
  onCellChange,
}: UseGridClipboardOptions) {
  const visibleColumns = columns.filter((c) => c.visible)

  const handleCopy = useCallback(async () => {
    if (selection.cells.size === 0) return

    const rowIds = rows.map((r) => r.id)
    const colIds = visibleColumns.map((c) => c.id)

    // Parse posições selecionadas
    const positions = Array.from(selection.cells).map((k) => {
      const pos = parseCellKey(k)
      return {
        ...pos,
        rowIdx: rowIds.indexOf(pos.rowId),
        colIdx: colIds.indexOf(pos.columnId),
      }
    })

    if (positions.length === 0) return

    const minR = Math.min(...positions.map((p) => p.rowIdx))
    const maxR = Math.max(...positions.map((p) => p.rowIdx))
    const minC = Math.min(...positions.map((p) => p.colIdx))
    const maxC = Math.max(...positions.map((p) => p.colIdx))

    const table: string[][] = []
    for (let r = minR; r <= maxR; r++) {
      const rowData: string[] = []
      for (let c = minC; c <= maxC; c++) {
        const row = rows[r]
        const col = visibleColumns[c]
        if (row && col) {
          rowData.push(String(row[col.key] ?? ''))
        } else {
          rowData.push('')
        }
      }
      table.push(rowData)
    }

    const tsv = table.map((r) => r.join('\t')).join('\n')

    try {
      await navigator.clipboard.writeText(tsv)
    } catch {
      // Fallback para browsers que bloqueiam clipboard
      const el = document.createElement('textarea')
      el.value = tsv
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }

    return selection.cells.size
  }, [selection, rows, visibleColumns])

  const handlePaste = useCallback(async () => {
    if (selection.cells.size === 0) return 0

    let text: string
    try {
      text = await navigator.clipboard.readText()
    } catch {
      return 0
    }

    if (!text) return 0

    // Encontrar posição de início (primeira célula selecionada)
    const rowIds = rows.map((r) => r.id)
    const colIds = visibleColumns.map((c) => c.id)

    const firstCell = parseCellKey(Array.from(selection.cells)[0])
    const startR = rowIds.indexOf(firstCell.rowId)
    const startC = colIds.indexOf(firstCell.columnId)

    if (startR === -1 || startC === -1) return 0

    const pasteRows = text.split('\n').map((line) => line.split('\t'))
    let count = 0

    pasteRows.forEach((rowData, rOffset) => {
      rowData.forEach((cellValue, cOffset) => {
        const targetR = startR + rOffset
        const targetC = startC + cOffset
        if (targetR < rowIds.length && targetC < colIds.length) {
          const col = visibleColumns[targetC]
          if (col && col.editable !== false) {
            onCellChange(rowIds[targetR], col.key, cellValue)
            count++
          }
        }
      })
    })

    return count
  }, [selection, rows, visibleColumns, onCellChange])

  return { handleCopy, handlePaste }
}
