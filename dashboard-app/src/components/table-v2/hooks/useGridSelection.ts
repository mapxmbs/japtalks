/**
 * Hook de seleção de células estilo planilha.
 * Suporta: click, shift-range, ctrl/cmd toggle, drag.
 */

import { useState, useCallback, useRef } from 'react'
import type { GridSelection, CellPosition, TableColumn, TableRow } from '@japhub/shared'
import { cellKey, EMPTY_SELECTION } from '@japhub/shared'

interface UseGridSelectionOptions {
  rows: TableRow[]
  columns: TableColumn[]
}

export function useGridSelection({ rows, columns }: UseGridSelectionOptions) {
  const [selection, setSelection] = useState<GridSelection>({ ...EMPTY_SELECTION, cells: new Set(), rows: new Set(), columns: new Set() })
  const isDragging = useRef(false)
  const dragStart = useRef<CellPosition | null>(null)
  const rowAnchor = useRef<string | null>(null)

  const visibleColumns = columns.filter((c) => c.visible)

  /** Gera range retangular entre duas posições */
  const buildRange = useCallback(
    (a: CellPosition, b: CellPosition): Set<string> => {
      const rowIds = rows.map((r) => r.id)
      const colIds = visibleColumns.map((c) => c.id)
      const r1 = rowIds.indexOf(a.rowId)
      const r2 = rowIds.indexOf(b.rowId)
      const c1 = colIds.indexOf(a.columnId)
      const c2 = colIds.indexOf(b.columnId)
      const minR = Math.min(r1, r2)
      const maxR = Math.max(r1, r2)
      const minC = Math.min(c1, c2)
      const maxC = Math.max(c1, c2)

      const cells = new Set<string>()
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (rowIds[r] && colIds[c]) {
            cells.add(cellKey(rowIds[r], colIds[c]))
          }
        }
      }
      return cells
    },
    [rows, visibleColumns]
  )

  /** Click simples numa célula */
  const selectCell = useCallback(
    (pos: CellPosition, e?: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) => {
      const key = cellKey(pos.rowId, pos.columnId)

      if (e?.shiftKey && selection.anchor) {
        // Shift: range retangular desde anchor
        const cells = buildRange(selection.anchor, pos)
        setSelection((s) => ({ ...s, cells, focus: pos }))
      } else if (e?.ctrlKey || e?.metaKey) {
        // Ctrl/Cmd: toggle
        setSelection((s) => {
          const next = new Set(s.cells)
          if (next.has(key)) {
            next.delete(key)
          } else {
            next.add(key)
          }
          return { ...s, cells: next, anchor: pos, focus: pos }
        })
      } else {
        // Click simples
        setSelection({
          cells: new Set([key]),
          anchor: pos,
          focus: pos,
          rows: new Set(),
          columns: new Set(),
        })
      }
    },
    [selection.anchor, buildRange]
  )

  /** Selecionar uma linha inteira — suporta Ctrl (toggle) e Shift (range) */
  const selectRow = useCallback(
    (rowId: string, e?: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean }) => {
      const rowCells = new Set(visibleColumns.map((c) => cellKey(rowId, c.id)))

      if (e?.shiftKey && rowAnchor.current) {
        // Shift+Click: seleciona range de linhas desde o anchor até aqui
        const rowIds = rows.map((r) => r.id)
        const anchorIdx = rowIds.indexOf(rowAnchor.current)
        const targetIdx = rowIds.indexOf(rowId)
        const minIdx = Math.min(anchorIdx, targetIdx)
        const maxIdx = Math.max(anchorIdx, targetIdx)

        const cells = new Set<string>()
        const selectedRows = new Set<string>()
        for (let i = minIdx; i <= maxIdx; i++) {
          const rId = rowIds[i]
          selectedRows.add(rId)
          visibleColumns.forEach((c) => cells.add(cellKey(rId, c.id)))
        }
        setSelection((s) => ({ ...s, cells, rows: selectedRows }))
      } else if (e?.ctrlKey || e?.metaKey) {
        // Ctrl/Cmd+Click: toggle individual
        rowAnchor.current = rowId
        setSelection((s) => {
          const next = new Set(s.cells)
          const nextRows = new Set(s.rows)
          if (nextRows.has(rowId)) {
            nextRows.delete(rowId)
            rowCells.forEach((k) => next.delete(k))
          } else {
            nextRows.add(rowId)
            rowCells.forEach((k) => next.add(k))
          }
          return { ...s, cells: next, rows: nextRows }
        })
      } else {
        // Click simples no checkbox: toggle (acumula/remove sem limpar outros)
        rowAnchor.current = rowId
        setSelection((s) => {
          const next = new Set(s.cells)
          const nextRows = new Set(s.rows)
          if (nextRows.has(rowId)) {
            nextRows.delete(rowId)
            rowCells.forEach((k) => next.delete(k))
          } else {
            nextRows.add(rowId)
            rowCells.forEach((k) => next.add(k))
          }
          return { ...s, cells: next, rows: nextRows }
        })
      }
    },
    [rows, visibleColumns]
  )

  /** Selecionar tudo */
  const selectAll = useCallback(() => {
    const cells = new Set<string>()
    const allRows = new Set<string>()
    rows.forEach((r) => {
      allRows.add(r.id)
      visibleColumns.forEach((c) => cells.add(cellKey(r.id, c.id)))
    })
    setSelection({
      cells,
      anchor: rows[0] ? { rowId: rows[0].id, columnId: visibleColumns[0]?.id || '' } : null,
      focus: rows[rows.length - 1]
        ? { rowId: rows[rows.length - 1].id, columnId: visibleColumns[visibleColumns.length - 1]?.id || '' }
        : null,
      rows: allRows,
      columns: new Set(visibleColumns.map((c) => c.id)),
    })
  }, [rows, visibleColumns])

  /** Limpar seleção */
  const clearSelection = useCallback(() => {
    setSelection({ ...EMPTY_SELECTION, cells: new Set(), rows: new Set(), columns: new Set() })
  }, [])

  // Drag handlers
  const onDragStart = useCallback(
    (pos: CellPosition) => {
      isDragging.current = true
      dragStart.current = pos
      selectCell(pos)
    },
    [selectCell]
  )

  const onDragMove = useCallback(
    (pos: CellPosition) => {
      if (!isDragging.current || !dragStart.current) return
      const cells = buildRange(dragStart.current, pos)
      setSelection((s) => ({ ...s, cells, focus: pos }))
    },
    [buildRange]
  )

  const onDragEnd = useCallback(() => {
    isDragging.current = false
    dragStart.current = null
  }, [])

  /** Mover foco relativo */
  const moveFocus = useCallback(
    (dRow: number, dCol: number, expand = false) => {
      const focus = selection.focus
      if (!focus) return

      const rowIds = rows.map((r) => r.id)
      const colIds = visibleColumns.map((c) => c.id)
      const ri = rowIds.indexOf(focus.rowId)
      const ci = colIds.indexOf(focus.columnId)
      const nr = Math.max(0, Math.min(rowIds.length - 1, ri + dRow))
      const nc = Math.max(0, Math.min(colIds.length - 1, ci + dCol))
      const newPos: CellPosition = { rowId: rowIds[nr], columnId: colIds[nc] }

      if (expand && selection.anchor) {
        const cells = buildRange(selection.anchor, newPos)
        setSelection((s) => ({ ...s, cells, focus: newPos }))
      } else {
        setSelection({
          cells: new Set([cellKey(newPos.rowId, newPos.columnId)]),
          anchor: newPos,
          focus: newPos,
          rows: new Set(),
          columns: new Set(),
        })
      }
    },
    [selection.focus, selection.anchor, rows, visibleColumns, buildRange]
  )

  return {
    selection,
    selectCell,
    selectRow,
    selectAll,
    clearSelection,
    moveFocus,
    onDragStart,
    onDragMove,
    onDragEnd,
    setSelection,
  }
}
