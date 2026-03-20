/**
 * Menu de contexto (botão direito) para o grid V2.
 * Aparece em célula, linha ou coluna com ações relevantes.
 * Design polido com animação e ícones.
 */

import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Copy,
  ClipboardPaste,
  Trash2,
  ArrowDownFromLine,
  EyeOff,
  Pin,
  PinOff,
  Edit2,
  ArrowUpDown,
  MoveLeft,
  MoveRight,
  Eye,
  Download,
} from 'lucide-react'
import type { TableRole } from '@japhub/shared'
import { hasMinRole } from '@japhub/shared'

interface ContextMenuTarget {
  type: 'cell' | 'row' | 'column'
  rowId?: string
  columnId?: string
}

interface GridContextMenuProps {
  x: number
  y: number
  target: ContextMenuTarget
  userRole: TableRole
  onClose: () => void
  onCopy: () => void
  onPaste: () => void
  onClear: () => void
  onInsertRowBelow?: () => void
  onDeleteRow?: (rowId: string) => void
  onHideColumn?: (columnId: string) => void
  onPinColumn?: (columnId: string) => void
  onUnpinColumn?: (columnId: string) => void
  onEditColumn?: (columnId: string) => void
  onSortColumn?: (columnId: string) => void
  onMoveColumnLeft?: (columnId: string) => void
  onMoveColumnRight?: (columnId: string) => void
  onViewRow?: (rowId: string) => void
  onDownloadRowPdf?: (rowId: string) => void
  isPinned?: boolean
  isFirstColumn?: boolean
  isLastColumn?: boolean
}

export const GridContextMenu: React.FC<GridContextMenuProps> = ({
  x,
  y,
  target,
  userRole,
  onClose,
  onCopy,
  onPaste,
  onClear,
  onInsertRowBelow,
  onDeleteRow,
  onHideColumn,
  onPinColumn,
  onUnpinColumn,
  onEditColumn,
  onSortColumn,
  onMoveColumnLeft,
  onMoveColumnRight,
  onViewRow,
  onDownloadRowPdf,
  isPinned = false,
  isFirstColumn = false,
  isLastColumn = false,
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const isEditor = hasMinRole(userRole, 'editor')
  const isAdmin = hasMinRole(userRole, 'admin')

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const handleScroll = () => onClose()
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleEscape)
    document.addEventListener('scroll', handleScroll, true)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleEscape)
      document.removeEventListener('scroll', handleScroll, true)
    }
  }, [onClose])

  // Ajustar posição para não sair da tela
  const adjustedX = Math.min(x, window.innerWidth - 220)
  const adjustedY = Math.min(y, window.innerHeight - 320)

  const MenuItem: React.FC<{
    icon: React.ReactNode
    label: string
    shortcut?: string
    onClick: () => void
    destructive?: boolean
    disabled?: boolean
  }> = ({ icon, label, shortcut, onClick, destructive, disabled }) => (
    <button
      className={`w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-left rounded-md transition-colors duration-100 ${
        disabled
          ? 'text-gray-300 cursor-not-allowed'
          : destructive
          ? 'text-red-600 hover:bg-red-50'
          : 'text-japhub-text hover:bg-japhub-gray-light'
      }`}
      onClick={() => {
        if (!disabled) {
          onClick()
          onClose()
        }
      }}
      disabled={disabled}
    >
      <span className="flex-shrink-0 w-4 h-4 flex items-center justify-center">{icon}</span>
      <span className="flex-1">{label}</span>
      {shortcut && (
        <span className="text-[11px] text-gray-400 font-mono">{shortcut}</span>
      )}
    </button>
  )

  const Divider = () => <div className="border-t border-gray-100 my-1 mx-2" />

  return createPortal(
    <div
      ref={ref}
      className="bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-300/30 py-1.5 px-1.5 w-56"
      style={{
        position: 'fixed',
        left: adjustedX,
        top: adjustedY,
        zIndex: 10002,
        animation: 'contextMenuIn 100ms ease-out',
      }}
    >
      <style>{`
        @keyframes contextMenuIn {
          from { opacity: 0; transform: scale(0.95) translateY(-4px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>

      {/* Visualizar / Baixar PDF — ações de linha */}
      {(target.type === 'cell' || target.type === 'row') && target.rowId && onViewRow && (
        <MenuItem icon={<Eye className="w-4 h-4" />} label="Visualizar Entrada" onClick={() => onViewRow(target.rowId!)} />
      )}
      {(target.type === 'cell' || target.type === 'row') && target.rowId && onDownloadRowPdf && (
        <MenuItem icon={<Download className="w-4 h-4" />} label="Baixar PDF" onClick={() => onDownloadRowPdf(target.rowId!)} />
      )}
      {(target.type === 'cell' || target.type === 'row') && target.rowId && (onViewRow || onDownloadRowPdf) && <Divider />}

      {/* Ações comuns */}
      <MenuItem icon={<Copy className="w-4 h-4" />} label="Copiar" shortcut="Ctrl+C" onClick={onCopy} />
      {isEditor && (
        <MenuItem icon={<ClipboardPaste className="w-4 h-4" />} label="Colar" shortcut="Ctrl+V" onClick={onPaste} />
      )}

      {/* Ações de linha */}
      {(target.type === 'cell' || target.type === 'row') && isEditor && (
        <>
          <Divider />
          {onInsertRowBelow && (
            <MenuItem icon={<ArrowDownFromLine className="w-4 h-4" />} label="Inserir nova linha" onClick={onInsertRowBelow} />
          )}
          <MenuItem icon={<Trash2 className="w-4 h-4" />} label="Limpar células" shortcut="Del" onClick={onClear} destructive />
          {onDeleteRow && target.rowId && (
            <MenuItem icon={<Trash2 className="w-4 h-4" />} label="Excluir linha" onClick={() => onDeleteRow(target.rowId!)} destructive />
          )}
        </>
      )}

      {/* Ações de coluna */}
      {target.type === 'column' && target.columnId && (
        <>
          <Divider />
          {onMoveColumnLeft && (
            <MenuItem
              icon={<MoveLeft className="w-4 h-4" />}
              label="Mover para esquerda"
              onClick={() => onMoveColumnLeft(target.columnId!)}
              disabled={isFirstColumn}
            />
          )}
          {onMoveColumnRight && (
            <MenuItem
              icon={<MoveRight className="w-4 h-4" />}
              label="Mover para direita"
              onClick={() => onMoveColumnRight(target.columnId!)}
              disabled={isLastColumn}
            />
          )}
          {(onMoveColumnLeft || onMoveColumnRight) && <Divider />}
          <MenuItem
            icon={<ArrowUpDown className="w-4 h-4" />}
            label="Ordenar"
            onClick={() => onSortColumn?.(target.columnId!)}
          />
          <MenuItem
            icon={<EyeOff className="w-4 h-4" />}
            label="Ocultar coluna"
            onClick={() => onHideColumn?.(target.columnId!)}
          />
          {isPinned ? (
            <MenuItem
              icon={<PinOff className="w-4 h-4" />}
              label="Desafixar coluna"
              onClick={() => onUnpinColumn?.(target.columnId!)}
            />
          ) : (
            <MenuItem
              icon={<Pin className="w-4 h-4" />}
              label="Fixar coluna"
              onClick={() => onPinColumn?.(target.columnId!)}
            />
          )}
          {isAdmin && onEditColumn && (
            <>
              <Divider />
              <MenuItem
                icon={<Edit2 className="w-4 h-4" />}
                label="Propriedades..."
                onClick={() => onEditColumn?.(target.columnId!)}
              />
            </>
          )}
        </>
      )}
    </div>,
    document.body
  )
}
