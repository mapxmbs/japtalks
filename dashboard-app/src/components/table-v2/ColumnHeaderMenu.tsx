/**
 * Dropdown menu que aparece ao clicar nas reticências do cabeçalho de coluna.
 * Substitui a abertura do painel lateral — oferece ações rápidas inline.
 */

import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  MoveLeft,
  MoveRight,
  Pin,
  PinOff,
  EyeOff,
  Pencil,
  Settings2,
  Trash2,
} from 'lucide-react'
import type { TableColumn, TableRole } from '@japhub/shared'
import { hasMinRole } from '@japhub/shared'

export interface ColumnHeaderMenuProps {
  column: TableColumn
  anchorRect: { x: number; y: number; bottom: number }
  userRole: TableRole
  isFirstColumn?: boolean
  isLastColumn?: boolean
  onClose: () => void
  onSortAsc: (columnId: string) => void
  onSortDesc: (columnId: string) => void
  onMoveLeft?: (columnId: string) => void
  onMoveRight?: (columnId: string) => void
  onPin: (columnId: string) => void
  onUnpin: (columnId: string) => void
  onHide: (columnId: string) => void
  onRename: (columnId: string) => void
  onOpenProperties?: (columnId: string) => void
  onDelete?: (columnId: string) => void
}

export const ColumnHeaderMenu: React.FC<ColumnHeaderMenuProps> = ({
  column,
  anchorRect,
  userRole,
  isFirstColumn = false,
  isLastColumn = false,
  onClose,
  onSortAsc,
  onSortDesc,
  onMoveLeft,
  onMoveRight,
  onPin,
  onUnpin,
  onHide,
  onRename,
  onOpenProperties,
  onDelete,
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const isEditor = hasMinRole(userRole, 'editor')
  const isAdmin = hasMinRole(userRole, 'admin')
  const canDelete = isAdmin && column.isCustom && onDelete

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

  const [adjustedPos, setAdjustedPos] = useState({ left: anchorRect.x, top: anchorRect.bottom + 4 })
  useEffect(() => {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    let left = anchorRect.x
    let top = anchorRect.bottom + 4
    if (left + rect.width > window.innerWidth - 8) left = window.innerWidth - rect.width - 8
    if (left < 8) left = 8
    if (top + rect.height > window.innerHeight - 8) top = anchorRect.y - rect.height - 4
    setAdjustedPos({ left, top })
  }, [anchorRect])

  const MenuItem: React.FC<{
    icon: React.ReactNode
    label: string
    onClick: () => void
    destructive?: boolean
    disabled?: boolean
  }> = ({ icon, label, onClick, destructive, disabled }) => (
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
    </button>
  )

  const Divider = () => <div className="border-t border-gray-100 my-1 mx-2" />

  return createPortal(
    <div
      ref={ref}
      className="bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-300/30 py-1.5 px-1.5 w-56"
      style={{
        position: 'fixed',
        left: adjustedPos.left,
        top: adjustedPos.top,
        zIndex: 10002,
        animation: 'colMenuIn 100ms ease-out',
      }}
    >
      <style>{`
        @keyframes colMenuIn {
          from { opacity: 0; transform: scale(0.95) translateY(-4px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>

      {/* Ordenação */}
      <MenuItem icon={<ArrowUpNarrowWide className="w-4 h-4" />} label="Ascendente" onClick={() => onSortAsc(column.id)} />
      <MenuItem icon={<ArrowDownWideNarrow className="w-4 h-4" />} label="Descendente" onClick={() => onSortDesc(column.id)} />

      <Divider />

      {/* Mover */}
      {onMoveLeft && (
        <MenuItem
          icon={<MoveLeft className="w-4 h-4" />}
          label="Mover para Esquerda"
          onClick={() => onMoveLeft(column.id)}
          disabled={isFirstColumn}
        />
      )}
      {onMoveRight && (
        <MenuItem
          icon={<MoveRight className="w-4 h-4" />}
          label="Mover para Direita"
          onClick={() => onMoveRight(column.id)}
          disabled={isLastColumn}
        />
      )}
      {(onMoveLeft || onMoveRight) && <Divider />}

      {/* Renomear */}
      <MenuItem icon={<Pencil className="w-4 h-4" />} label="Renomear Coluna" onClick={() => onRename(column.id)} />

      {/* Fixar / Desafixar */}
      {column.pinned ? (
        <MenuItem icon={<PinOff className="w-4 h-4" />} label="Desafixar Coluna" onClick={() => onUnpin(column.id)} />
      ) : (
        <MenuItem icon={<Pin className="w-4 h-4" />} label="Fixar Coluna" onClick={() => onPin(column.id)} />
      )}

      {/* Propriedades avançadas */}
      {onOpenProperties && isEditor && (
        <MenuItem icon={<Settings2 className="w-4 h-4" />} label="Editar Preferências" onClick={() => onOpenProperties(column.id)} />
      )}

      {/* Ocultar */}
      <MenuItem icon={<EyeOff className="w-4 h-4" />} label="Ocultar Coluna" onClick={() => onHide(column.id)} />

      {/* Excluir — somente colunas customizadas */}
      {canDelete && (
        <>
          <Divider />
          <MenuItem icon={<Trash2 className="w-4 h-4" />} label="Excluir Coluna" onClick={() => onDelete!(column.id)} destructive />
        </>
      )}
    </div>,
    document.body
  )
}
