/**
 * Painel lateral de propriedades da coluna — redesign moderno (Notion-style).
 */

import React, { useState, useEffect, useCallback, useRef, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X, Eye, EyeOff, Pin, Trash2, Type, Hash, Calendar,
  Plus, ChevronDown, AlignLeft, Mail, ToggleLeft, List,
  CheckSquare, ChevronRight, Pencil, Check, ChevronsRight, ChevronsLeft,
} from 'lucide-react'
import type { TableColumn, TableRole } from '@japhub/shared'
import { hasMinRole } from '@japhub/shared'

// ─── Types & Constants ────────────────────────────────────────────────────────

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

interface TypeMeta { icon: React.ReactNode; label: string; pill: string; accent: string }
const TYPE_META: Record<string, TypeMeta> = {
  text:     { icon: <Type className="w-3.5 h-3.5" />,        label: 'Texto',       pill: 'bg-japhub-gray-light text-japhub-gray-medium',     accent: 'bg-japhub-gray-medium' },
  number:   { icon: <Hash className="w-3.5 h-3.5" />,        label: 'Número',      pill: 'bg-blue-50 text-japhub-text',      accent: 'bg-blue-500' },
  date:     { icon: <Calendar className="w-3.5 h-3.5" />,    label: 'Data',        pill: 'bg-violet-50 text-violet-600',  accent: 'bg-violet-500' },
  select:   { icon: <ChevronDown className="w-3.5 h-3.5" />, label: 'Seleção',     pill: 'bg-emerald-50 text-emerald-700',accent: 'bg-emerald-500' },
  radio:    { icon: <List className="w-3.5 h-3.5" />,        label: 'Opções',      pill: 'bg-emerald-50 text-emerald-700',accent: 'bg-emerald-500' },
  status:   { icon: <CheckSquare className="w-3.5 h-3.5" />, label: 'Status',      pill: 'bg-amber-50 text-amber-700',    accent: 'bg-amber-500' },
  checkbox: { icon: <ToggleLeft className="w-3.5 h-3.5" />,  label: 'Checkbox',    pill: 'bg-indigo-50 text-indigo-700',  accent: 'bg-indigo-500' },
  email:    { icon: <Mail className="w-3.5 h-3.5" />,        label: 'E-mail',      pill: 'bg-sky-50 text-sky-700',        accent: 'bg-sky-500' },
  textarea: { icon: <AlignLeft className="w-3.5 h-3.5" />,   label: 'Texto longo', pill: 'bg-japhub-gray-light text-japhub-gray-medium',     accent: 'bg-japhub-gray-medium' },
}

function makeId() { return Math.random().toString(36).slice(2) }

// ─── ColorDot ────────────────────────────────────────────────────────────────

const ColorDot: React.FC<{ selected: ColorPreset; onChange: (c: ColorPreset) => void }> = ({
  selected, onChange,
}) => {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return
    const r = btnRef.current.getBoundingClientRect()
    setPos({ top: r.bottom + 4, left: r.left })
  }, [open])

  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => {
      if (
        btnRef.current && btnRef.current.contains(e.target as Node)
      ) return
      if (
        popupRef.current && popupRef.current.contains(e.target as Node)
      ) return
      setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  return (
    <div className="relative flex-shrink-0">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(v => !v)}
        title="Escolher cor"
        className="w-5 h-5 rounded-full border-2 border-white shadow hover:scale-110 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-zinc-900/20"
        style={{ backgroundColor: selected.background, borderColor: selected.border }}
      />
      {open && pos && createPortal(
        <div
          ref={popupRef}
          className="fixed bg-white rounded-xl shadow-2xl border border-gray-100 p-2 w-[144px]"
          style={{ top: pos.top, left: pos.left, zIndex: 10003 }}
        >
          <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-1.5 px-1">Cor</p>
          <div className="grid grid-cols-5 gap-1.5">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c.label}
                type="button"
                title={c.label}
                onClick={() => { onChange(c); setOpen(false) }}
                className={`w-6 h-6 rounded-full border-2 hover:scale-110 transition-transform focus:outline-none ${
                  selected.background === c.background ? 'ring-2 ring-offset-1 ring-zinc-900/20' : 'border-transparent'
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

// ─── Toggle ───────────────────────────────────────────────────────────────────

const Toggle: React.FC<{ checked: boolean; onChange: () => void; disabled?: boolean }> = ({
  checked, onChange, disabled,
}) => (
  <button
    type="button"
    className={`relative flex-shrink-0 w-9 h-5 rounded-full transition-all duration-200 ${
      disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
    } ${checked ? 'bg-japhub-gray-dark' : 'bg-gray-200 hover:bg-gray-300'}`}
    onClick={disabled ? undefined : onChange}
  >
    <div className={`absolute top-[2px] w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
      checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
    }`} />
  </button>
)

// ─── Props ────────────────────────────────────────────────────────────────────

interface GridPropertiesPanelProps {
  column: TableColumn | null
  userRole: TableRole
  onClose: () => void
  onUpdateColumn: (columnId: string, updates: Partial<TableColumn>) => void
  onDeleteColumn?: (columnId: string) => void
}

// ─── Panel ────────────────────────────────────────────────────────────────────

const GridPropertiesPanelInner: React.FC<GridPropertiesPanelProps> = ({
  column, userRole, onClose, onUpdateColumn, onDeleteColumn,
}) => {
  const [label, setLabel] = useState('')
  const [labelDirty, setLabelDirty] = useState(false)
  const [width, setWidth] = useState(200)
  const [options, setOptions] = useState<OptionRow[]>([])
  const [optionsDirty, setOptionsDirty] = useState(false)
  const [defaultValue, setDefaultValue] = useState<string>('')
  const [showMeta, setShowMeta] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const labelRef = useRef<HTMLInputElement>(null)

  const isAdmin = hasMinRole(userRole, 'admin')
  const isEditor = hasMinRole(userRole, 'editor')
  const hasOptions = column?.type === 'select' || column?.type === 'radio' || column?.type === 'status'
  const canEditOptions = isAdmin && column?.isCustom
  const meta = column ? (TYPE_META[column.type] || TYPE_META.text) : TYPE_META.text

  // Sync when column changes
  useEffect(() => {
    if (!column) return
    setLabel(column.label)
    setLabelDirty(false)
    setWidth(column.width || 200)
    setOptionsDirty(false)
    setDefaultValue((column as any).defaultValue || '')
    setConfirmDelete(false)

    if (column.options?.length) {
      setOptions(column.options.map((opt, i) => {
        const cc = column.colorConfig?.[opt]
        return {
          id: makeId(), label: opt,
          color: cc
            ? { label: '', background: cc.background, text: cc.text, border: cc.border }
            : COLOR_PRESETS[i % COLOR_PRESETS.length],
        }
      }))
    } else {
      setOptions([])
    }
  }, [column])

  // ── Label ─────────────────────────────────────────────────────────────────

  const handleSaveLabel = useCallback(() => {
    if (!column || !labelDirty) return
    if (label.trim() && label !== column.label) {
      onUpdateColumn(column.id, { label: label.trim() })
    }
    setLabelDirty(false)
  }, [column, label, labelDirty, onUpdateColumn])

  // ── Width ─────────────────────────────────────────────────────────────────

  const handleSaveWidth = useCallback((val: number) => {
    if (!column) return
    const clamped = Math.min(1000, Math.max(50, val))
    setWidth(clamped)
    if (clamped !== column.width) onUpdateColumn(column.id, { width: clamped })
  }, [column, onUpdateColumn])

  // ── Options ───────────────────────────────────────────────────────────────

  const addOption = useCallback(() => {
    setOptions(p => [...p, { id: makeId(), label: '', color: COLOR_PRESETS[p.length % COLOR_PRESETS.length] }])
    setOptionsDirty(true)
  }, [])

  const removeOption = useCallback((id: string) => {
    setOptions(p => p.filter(o => o.id !== id))
    setOptionsDirty(true)
  }, [])

  const updateOptionLabel = useCallback((id: string, val: string) => {
    setOptions(p => p.map(o => o.id === id ? { ...o, label: val } : o))
    setOptionsDirty(true)
  }, [])

  const updateOptionColor = useCallback((id: string, color: ColorPreset) => {
    setOptions(p => p.map(o => o.id === id ? { ...o, color } : o))
    setOptionsDirty(true)
  }, [])

  const handleSaveOptions = useCallback(() => {
    if (!column) return
    const filled = options.filter(o => o.label.trim())
    const colorConfig = Object.fromEntries(
      filled.map(o => [o.label.trim(), { background: o.color.background, text: o.color.text, border: o.color.border }])
    )
    if (column.isCustom) {
      onUpdateColumn(column.id, {
        options: filled.map(o => o.label.trim()),
        colorConfig,
      })
    } else {
      onUpdateColumn(column.id, { colorConfig })
    }
    setOptionsDirty(false)
  }, [column, options, onUpdateColumn])

  const handleDiscardOptions = useCallback(() => {
    if (!column) return
    setOptionsDirty(false)
    setOptions(column.options?.map((opt, i) => {
      const cc = column.colorConfig?.[opt]
      return {
        id: makeId(), label: opt,
        color: cc ? { label: '', background: cc.background, text: cc.text, border: cc.border } : COLOR_PRESETS[i % COLOR_PRESETS.length],
      }
    }) ?? [])
  }, [column])

  if (!column) return null

  const origin = column.isSystem ? 'Sistema' : column.isCustom ? 'Customizada' : 'Formulário'

  // ── Modo colapsado ─────────────────────────────────────────────────────────
  if (collapsed) {
    return (
      <div className="w-10 bg-white border-l border-gray-200/80 flex flex-col h-full overflow-hidden flex-shrink-0 items-center">
        <div className={`w-full h-[3px] ${meta.accent}`} />
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="mt-2 p-1.5 rounded-md text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light transition-colors"
          title="Expandir painel"
        >
          <ChevronsLeft className="w-4 h-4" />
        </button>
        <div className="mt-2 p-1.5 text-gray-400 opacity-60" title={column.label}>
          {meta.icon}
        </div>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onClose}
          className="mb-2 p-1.5 rounded-md text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light transition-colors"
          title="Fechar painel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    )
  }

  return (
    <div
      className="w-[300px] bg-white border-l border-gray-200/80 flex flex-col h-full overflow-hidden flex-shrink-0"
      style={{ animation: 'slideInPanel 180ms cubic-bezier(0.16,1,0.3,1)' }}
    >
      <style>{`
        @keyframes slideInPanel {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      {/* ── Accent + Header ── */}
      <div className="flex-shrink-0">
        {/* Thin accent bar */}
        <div className={`h-[3px] ${meta.accent}`} />

        <div className="px-4 pt-3 pb-4">
          <div className="flex items-start justify-between gap-2">
            {/* Column name (editable inline) */}
            <div className="flex-1 min-w-0">
              <div className="relative group">
                <input
                  ref={labelRef}
                  type="text"
                  value={label}
                  onChange={(e) => { setLabel(e.target.value); setLabelDirty(true) }}
                  onBlur={handleSaveLabel}
                  onKeyDown={(e) => { if (e.key === 'Enter') { handleSaveLabel(); labelRef.current?.blur() } }}
                  disabled={!isAdmin || column.isSystem}
                  placeholder="Nome da coluna"
                  className="w-full text-base font-semibold text-japhub-text bg-transparent border-0 p-0 pr-5 focus:outline-none focus:ring-0 placeholder:text-gray-400 disabled:cursor-default truncate"
                />
                {isAdmin && !column.isSystem && (
                  <Pencil className="absolute right-0 top-0.5 w-3 h-3 text-gray-300 group-hover:text-gray-400 transition-colors pointer-events-none" />
                )}
                {labelDirty && (
                  <button
                    type="button"
                    onClick={handleSaveLabel}
                    className="absolute right-0 top-0.5 w-4 h-4 rounded bg-japhub-gray-dark flex items-center justify-center"
                  >
                    <Check className="w-2.5 h-2.5 text-white" />
                  </button>
                )}
              </div>

              {/* Type + origin */}
              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-sm font-semibold rounded-full ${meta.pill}`}>
                  {meta.icon}
                  {meta.label}
                </span>
                <span className="text-sm text-gray-400">{origin}</span>
              </div>
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="mt-0.5 p-1 rounded-md text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light transition-colors flex-shrink-0"
                title="Colapsar painel"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-0.5 p-1 rounded-md text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light transition-colors flex-shrink-0"
                title="Fechar painel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Scrollable body ── */}
      <div className="flex-1 overflow-y-auto">

        {/* ── Aparência ── */}
        <section className="px-4 py-3 border-t border-gray-100">
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-3">Aparência</p>

          {/* Width slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-japhub-text">Largura</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  value={width}
                  min={50} max={1000}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  onBlur={(e) => handleSaveWidth(Number(e.target.value))}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSaveWidth(width) }}
                  className="w-16 text-right text-sm font-medium text-japhub-text bg-japhub-gray-light border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all"
                />
                <span className="text-sm text-gray-400">px</span>
              </div>
            </div>
            <input
              type="range"
              min={50} max={600} step={10}
              value={Math.min(width, 600)}
              onChange={(e) => setWidth(Number(e.target.value))}
              onMouseUp={(e) => handleSaveWidth(Number((e.target as HTMLInputElement).value))}
              className="w-full h-1.5 rounded-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-sm text-gray-300">
              <span>50</span><span>600px</span>
            </div>
          </div>
        </section>

        {/* ── Configurações ── */}
        <section className="px-4 py-3 border-t border-gray-100">
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Configurações</p>

          <div className="space-y-0.5">
            {/* Visível */}
            <div className={`flex items-center justify-between rounded-lg px-2 py-2 transition-colors ${column.visible ? 'hover:bg-japhub-gray-light' : 'bg-japhub-gray-light/60'}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                {column.visible
                  ? <Eye className="w-4 h-4 text-japhub-gray-medium flex-shrink-0" />
                  : <EyeOff className="w-4 h-4 text-gray-400 flex-shrink-0" />
                }
                <div>
                  <p className="text-sm text-japhub-text font-medium">Visível</p>
                  <p className="text-sm text-gray-400 leading-tight">Exibir na tabela</p>
                </div>
              </div>
              <Toggle checked={column.visible} onChange={() => onUpdateColumn(column.id, { visible: !column.visible })} />
            </div>

            {/* Fixar */}
            <div className={`flex items-center justify-between rounded-lg px-2 py-2 transition-colors ${column.pinned ? 'bg-blue-50/60 hover:bg-japhub-gray-light' : 'hover:bg-japhub-gray-light'}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <Pin className={`w-4 h-4 flex-shrink-0 ${column.pinned ? 'text-blue-500' : 'text-gray-400'}`} />
                <div>
                  <p className={`text-sm font-medium ${column.pinned ? 'text-japhub-text' : 'text-japhub-text'}`}>Fixar</p>
                  <p className="text-sm text-gray-400 leading-tight">Sempre visível ao rolar</p>
                </div>
              </div>
              <Toggle checked={column.pinned} onChange={() => onUpdateColumn(column.id, { pinned: !column.pinned })} />
            </div>

            {/* Editável */}
            <div className={`flex items-center justify-between rounded-lg px-2 py-2 transition-colors ${!column.editable ? 'bg-japhub-gray-light/60' : 'hover:bg-japhub-gray-light'}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <Pencil className={`w-4 h-4 flex-shrink-0 ${column.editable ? 'text-japhub-gray-medium' : 'text-gray-300'}`} />
                <div>
                  <p className={`text-sm font-medium ${column.editable ? 'text-japhub-text' : 'text-japhub-gray-medium'}`}>Editável</p>
                  <p className="text-sm text-gray-400 leading-tight">
                    {column.isSystem ? 'Somente leitura (sistema)' : 'Permitir edição de células'}
                  </p>
                </div>
              </div>
              <Toggle
                checked={column.editable}
                onChange={() => onUpdateColumn(column.id, { editable: !column.editable })}
                disabled={column.isSystem}
              />
            </div>
          </div>
        </section>

        {/* ── Opções (select / radio / status) ── */}
        {hasOptions && (
          <section className="px-4 py-3 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Opções</p>
              {optionsDirty && (
                <span className="text-sm font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Não salvo
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              {options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-1.5 group">
                  <ColorDot selected={opt.color} onChange={(c) => updateOptionColor(opt.id, c)} />

                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) => updateOptionLabel(opt.id, e.target.value)}
                    placeholder={`Opção ${idx + 1}`}
                    disabled={!canEditOptions}
                    className="flex-1 min-w-0 text-sm font-medium px-2.5 py-1.5 rounded-lg border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 disabled:cursor-default placeholder:text-gray-400 placeholder:font-normal"
                    style={opt.label ? {
                      backgroundColor: opt.color.background,
                      borderColor: opt.color.border,
                      color: opt.color.text,
                    } : {
                      backgroundColor: '#f9fafb',
                      borderColor: '#e5e7eb',
                      color: '#374151',
                    }}
                  />

                  {canEditOptions && (
                    <button
                      type="button"
                      onClick={() => removeOption(opt.id)}
                      disabled={options.length <= 1}
                      className="p-1 rounded-md text-gray-300 hover:text-red-400 hover:bg-red-50 transition-colors disabled:opacity-20 disabled:pointer-events-none opacity-0 group-hover:opacity-100 flex-shrink-0"
                      title="Remover"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canEditOptions && (
              <button
                type="button"
                onClick={addOption}
                className="mt-2.5 flex items-center gap-1.5 text-sm text-japhub-text hover:text-japhub-text font-medium px-2 py-1.5 rounded-lg hover:bg-japhub-gray-light transition-colors w-full"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar opção
              </button>
            )}

            {optionsDirty && isEditor && (
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveOptions}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-japhub-gray-dark hover:bg-black rounded-lg transition-colors shadow-sm shadow-blue-200"
                >
                  <Check className="w-3.5 h-3.5" />
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={handleDiscardOptions}
                  className="px-3 py-2 text-sm font-medium text-japhub-gray-medium bg-japhub-gray-light hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Desfazer
                </button>
              </div>
            )}
          </section>
        )}

        {/* ── Valor padrão (apenas colunas customizadas) ── */}
        {column.isCustom && isEditor && (
          <section className="px-4 py-3 border-t border-gray-100">
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2.5">Valor padrão</p>
            <p className="text-sm text-gray-400 mb-2 leading-snug">
              Células novas serão preenchidas automaticamente com este valor.
            </p>

            {hasOptions ? (
              <select
                value={defaultValue}
                onChange={(e) => {
                  setDefaultValue(e.target.value)
                  onUpdateColumn(column.id, { defaultValue: e.target.value || undefined } as any)
                }}
                className="w-full text-sm font-medium px-3 py-2 rounded-lg border border-gray-200 bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all"
              >
                <option value="">Nenhum</option>
                {options.filter(o => o.label.trim()).map((o) => (
                  <option key={o.id} value={o.label.trim()}>{o.label.trim()}</option>
                ))}
              </select>
            ) : (
              <input
                type={column.type === 'number' ? 'number' : 'text'}
                value={defaultValue}
                onChange={(e) => setDefaultValue(e.target.value)}
                onBlur={() => onUpdateColumn(column.id, { defaultValue: defaultValue || undefined } as any)}
                onKeyDown={(e) => { if (e.key === 'Enter') onUpdateColumn(column.id, { defaultValue: defaultValue || undefined } as any) }}
                placeholder="Sem valor padrão"
                className="w-full text-sm font-medium px-3 py-2 rounded-lg border border-gray-200 bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 transition-all placeholder:text-gray-400 placeholder:font-normal"
              />
            )}
          </section>
        )}

        {/* ── Metadados (colapsável) ── */}
        <section className="px-4 py-3 border-t border-gray-100">
          <button
            type="button"
            onClick={() => setShowMeta(v => !v)}
            className="flex items-center justify-between w-full group"
          >
            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest group-hover:text-japhub-gray-medium transition-colors">
              Metadados
            </p>
            <ChevronRight className={`w-3.5 h-3.5 text-gray-300 group-hover:text-gray-400 transition-all ${showMeta ? 'rotate-90' : ''}`} />
          </button>

          {showMeta && (
            <div className="mt-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-gray-400 flex-shrink-0">ID</span>
                <span className="font-mono text-sm text-japhub-gray-medium bg-japhub-gray-light border border-gray-100 px-2 py-0.5 rounded truncate">{column.id}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-gray-400 flex-shrink-0">Key</span>
                <span className="font-mono text-sm text-japhub-gray-medium bg-japhub-gray-light border border-gray-100 px-2 py-0.5 rounded">{column.key}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-gray-400 flex-shrink-0">Sortável</span>
                <span className={`text-sm font-medium px-2 py-0.5 rounded ${column.sortable ? 'text-emerald-700 bg-emerald-50' : 'text-gray-400 bg-japhub-gray-light'}`}>
                  {column.sortable ? 'Sim' : 'Não'}
                </span>
              </div>
            </div>
          )}

          {column.isSystem && (
            <div className="mt-3 flex items-start gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-100 px-3 py-2.5 rounded-lg">
              <span className="leading-snug">Coluna de sistema — não pode ser removida ou ter o tipo alterado.</span>
            </div>
          )}
        </section>

        <div className="h-4" />
      </div>

      {/* ── Footer: delete ── */}
      {isAdmin && column.isCustom && onDeleteColumn && (
        <div className="flex-shrink-0 border-t border-gray-100 p-3">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-red-500 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir coluna
            </button>
          ) : (
            <div className="bg-red-50 border border-red-100 rounded-lg p-3 space-y-2">
              <p className="text-sm text-red-700 font-medium text-center">
                Excluir "{column.label}"?
              </p>
              <p className="text-sm text-red-500 text-center leading-snug">
                Esta ação não pode ser desfeita.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 px-3 py-1.5 text-sm font-medium text-japhub-text bg-white border border-gray-200 rounded-lg hover:bg-japhub-gray-light transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => { onDeleteColumn(column.id); onClose() }}
                  className="flex-1 px-3 py-1.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                >
                  Excluir
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export const GridPropertiesPanel = React.memo(GridPropertiesPanelInner)
GridPropertiesPanel.displayName = 'GridPropertiesPanel'
