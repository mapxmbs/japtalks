/**
 * Modal para adicionar uma nova coluna customizada à tabela V2.
 * Disponível apenas para admins.
 * Suporta colorConfig por opção para colunas do tipo select/radio.
 */

import React, { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Plus,
  Loader2,
  Type,
  Hash,
  Calendar,
  ChevronDown,
  AlignLeft,
  Mail,
  ToggleLeft,
  List,
  Trash2,
} from 'lucide-react'
import type { TableColumnType } from '@japhub/shared'

// ─── Types ───────────────────────────────────────────────────────────────────

interface ColorPreset {
  label: string
  background: string
  text: string
  border: string
}

interface OptionRow {
  id: string
  label: string
  color: ColorPreset
}

interface AddColumnModalProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (column: {
    label: string
    key: string
    type: TableColumnType
    options?: string[]
    colorConfig?: Record<string, { background: string; text: string; border: string }>
    width: number
  }) => Promise<void>
}

interface ColumnTypeOption {
  value: TableColumnType
  label: string
  icon: React.ReactNode
  description: string
}

// ─── Constants ───────────────────────────────────────────────────────────────

const COLOR_PRESETS: ColorPreset[] = [
  { label: 'Cinza',    background: '#e2e8f0', text: '#475569', border: '#cbd5e1' },
  { label: 'Vermelho', background: '#fecaca', text: '#dc2626', border: '#fca5a5' },
  { label: 'Laranja',  background: '#fed7aa', text: '#ea580c', border: '#fdba74' },
  { label: 'Amarelo',  background: '#fef08a', text: '#a16207', border: '#fde047' },
  { label: 'Verde',    background: '#bbf7d0', text: '#15803d', border: '#86efac' },
  { label: 'Teal',     background: '#99f6e4', text: '#0f766e', border: '#5eead4' },
  { label: 'Azul',     background: '#bfdbfe', text: '#1d4ed8', border: '#93c5fd' },
  { label: 'Índigo',   background: '#c7d2fe', text: '#4338ca', border: '#a5b4fc' },
  { label: 'Roxo',     background: '#e9d5ff', text: '#7e22ce', border: '#d8b4fe' },
  { label: 'Rosa',     background: '#fbcfe8', text: '#be185d', border: '#f9a8d4' },
]

const COLUMN_TYPES: ColumnTypeOption[] = [
  { value: 'text',     label: 'Texto',       icon: <Type className="w-4 h-4" />,        description: 'Texto livre' },
  { value: 'number',   label: 'Número',      icon: <Hash className="w-4 h-4" />,        description: 'Valores numéricos' },
  { value: 'date',     label: 'Data',        icon: <Calendar className="w-4 h-4" />,    description: 'Data (sem hora)' },
  { value: 'select',   label: 'Seleção',     icon: <ChevronDown className="w-4 h-4" />, description: 'Lista de opções com cores' },
  { value: 'textarea', label: 'Texto longo', icon: <AlignLeft className="w-4 h-4" />,   description: 'Texto com múltiplas linhas' },
  { value: 'email',    label: 'E-mail',      icon: <Mail className="w-4 h-4" />,        description: 'Endereço de e-mail' },
  { value: 'checkbox', label: 'Checkbox',    icon: <ToggleLeft className="w-4 h-4" />,  description: 'Verdadeiro / falso' },
  { value: 'radio',    label: 'Opções',      icon: <List className="w-4 h-4" />,        description: 'Escolha única entre opções' },
]

function labelToKey(label: string): string {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

function makeId() {
  return Math.random().toString(36).slice(2)
}

function makeOption(index: number): OptionRow {
  return { id: makeId(), label: '', color: COLOR_PRESETS[index % COLOR_PRESETS.length] }
}

// ─── ColorDot (seletor de cor inline) ────────────────────────────────────────

const ColorDot: React.FC<{
  selected: ColorPreset
  onChange: (c: ColorPreset) => void
}> = ({ selected, onChange }) => {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return
    const r = btnRef.current.getBoundingClientRect()
    setPos({
      top: Math.min(r.bottom + 4, window.innerHeight - 180),
      left: Math.max(8, Math.min(r.left, window.innerWidth - 160)),
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (btnRef.current?.contains(e.target as Node)) return
      if (popupRef.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  return (
    <div className="relative flex-shrink-0">
      <button
        ref={btnRef}
        type="button"
        title="Escolher cor"
        onClick={() => setOpen((v) => !v)}
        className="w-6 h-6 rounded-full border-2 border-white shadow-md hover:scale-110 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-zinc-900/20"
        style={{ backgroundColor: selected.background, borderColor: selected.border }}
      />
      {open && pos && createPortal(
        <div
          ref={popupRef}
          className="fixed bg-white rounded-xl shadow-xl border border-gray-100 p-2 w-[148px]"
          style={{ top: pos.top, left: pos.left, zIndex: 10003 }}
        >
          <div className="grid grid-cols-5 gap-1.5">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c.label}
                type="button"
                title={c.label}
                onClick={() => { onChange(c); setOpen(false) }}
                className={`w-6 h-6 rounded-full border-2 hover:scale-110 transition-transform focus:outline-none ${
                  selected.label === c.label
                    ? 'ring-2 ring-offset-1 ring-zinc-900/20'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: c.background, borderColor: c.border }}
              />
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

// ─── Main Modal ──────────────────────────────────────────────────────────────

export const AddColumnModal: React.FC<AddColumnModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [colLabel, setColLabel] = useState('')
  const [type, setType] = useState<TableColumnType>('text')
  const [options, setOptions] = useState<OptionRow[]>([makeOption(0), makeOption(1)])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const labelRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setColLabel('')
      setType('text')
      setOptions([makeOption(0), makeOption(1)])
      setError(null)
      setIsSaving(false)
      setTimeout(() => labelRef.current?.focus(), 80)
    }
  }, [isOpen])

  const needsOptions = type === 'select' || type === 'radio'

  const addOption = () => {
    setOptions((prev) => [...prev, makeOption(prev.length)])
  }

  const removeOption = (id: string) => {
    setOptions((prev) => prev.filter((o) => o.id !== id))
  }

  const updateOptionLabel = (id: string, label: string) => {
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, label } : o)))
  }

  const updateOptionColor = (id: string, color: ColorPreset) => {
    setOptions((prev) => prev.map((o) => (o.id === id ? { ...o, color } : o)))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedLabel = colLabel.trim()
    if (!trimmedLabel) {
      setError('O nome da coluna é obrigatório.')
      return
    }

    const filledOptions = needsOptions ? options.filter((o) => o.label.trim()) : []

    if (needsOptions && filledOptions.length === 0) {
      setError('Adicione pelo menos uma opção.')
      return
    }

    setError(null)
    setIsSaving(true)

    try {
      const optionLabels = needsOptions ? filledOptions.map((o) => o.label.trim()) : undefined
      const colorConfig: Record<string, { background: string; text: string; border: string }> | undefined =
        needsOptions
          ? Object.fromEntries(
              filledOptions.map((o) => [
                o.label.trim(),
                { background: o.color.background, text: o.color.text, border: o.color.border },
              ])
            )
          : undefined

      const baseKey = labelToKey(trimmedLabel) || `col_${Date.now()}`
      const RESERVED_KEYS = new Set([
        'id', 'approvalStatus', 'submittedAt', 'submitter.name', 'submitter.email',
      ])
      const key = RESERVED_KEYS.has(baseKey) ? `custom_${baseKey}` : baseKey

      await onAdd({
        label: trimmedLabel,
        key,
        type,
        options: optionLabels,
        colorConfig,
        width: 160,
      })
      onClose()
    } catch (err: any) {
      setError(err.message || 'Erro ao adicionar coluna.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Plus className="w-4 h-4 text-japhub-text" />
            </div>
            <h2 className="text-base font-semibold text-japhub-text">Nova coluna</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
          <div className="p-5 flex flex-col gap-4 overflow-y-auto">
            {/* Nome */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">
                Nome da coluna <span className="text-red-500">*</span>
              </label>
              <input
                ref={labelRef}
                type="text"
                value={colLabel}
                onChange={(e) => setColLabel(e.target.value)}
                placeholder="Ex: Observações, Prioridade..."
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all placeholder:text-gray-400"
              />
            </div>

            {/* Tipo */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">
                Tipo
              </label>
              <div className="grid grid-cols-2 gap-2">
                {COLUMN_TYPES.map((ct) => (
                  <button
                    key={ct.value}
                    type="button"
                    onClick={() => setType(ct.value)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-left text-sm transition-all ${
                      type === ct.value
                        ? 'border-blue-400 bg-blue-50 text-japhub-text shadow-sm shadow-blue-100'
                        : 'border-gray-200 text-japhub-text hover:bg-japhub-gray-light hover:border-gray-200'
                    }`}
                  >
                    <span className={type === ct.value ? 'text-blue-500' : 'text-gray-400'}>
                      {ct.icon}
                    </span>
                    <span className="font-medium">{ct.label}</span>
                  </button>
                ))}
              </div>
              <p className="text-sm text-gray-400 mt-0.5">
                {COLUMN_TYPES.find((c) => c.value === type)?.description}
              </p>
            </div>

            {/* Opções com cores */}
            {needsOptions && (
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">
                  Opções <span className="text-red-500">*</span>
                </label>

                <div className="flex flex-col gap-1.5">
                  {options.map((opt, idx) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      {/* Color dot */}
                      <ColorDot
                        selected={opt.color}
                        onChange={(c) => updateOptionColor(opt.id, c)}
                      />

                      {/* Preview badge */}
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) => updateOptionLabel(opt.id, e.target.value)}
                          placeholder={`Opção ${idx + 1}`}
                          className="w-full pl-3 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all placeholder:text-gray-400"
                          style={
                            opt.label
                              ? {
                                  backgroundColor: opt.color.background,
                                  borderColor: opt.color.border,
                                  color: opt.color.text,
                                  fontWeight: 500,
                                }
                              : undefined
                          }
                        />
                      </div>

                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() => removeOption(opt.id)}
                        disabled={options.length <= 1}
                        className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-30 disabled:pointer-events-none flex-shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addOption}
                  className="flex items-center gap-1.5 text-sm text-japhub-text hover:text-japhub-text font-medium px-1 py-1 self-start rounded-lg hover:bg-japhub-gray-light transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar opção
                </button>
              </div>
            )}

            {/* Error */}
            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {error}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium text-japhub-text bg-japhub-gray-light rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || !colLabel.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-black active:bg-blue-800 transition-colors shadow-sm shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {isSaving ? 'Adicionando...' : 'Adicionar coluna'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}
