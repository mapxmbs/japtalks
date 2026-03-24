/**
 * Tipos centralizados para a Tabela V2 (Japform)
 * Usados pelo backend (endpoints) e frontend (DataGridV2)
 */

// ============================================================================
// Roles & Access
// ============================================================================

export type TableRole = 'viewer' | 'editor' | 'admin'

/** Hierarquia numérica para comparações de permissão */
export const TABLE_ROLE_LEVEL: Record<TableRole, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
}

export interface TableAccessEntry {
  id: string
  formId: string
  userId: string
  userName?: string
  userEmail?: string
  role: TableRole
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface TableShareLink {
  id: string
  formId: string
  role: TableRole
  createdByName?: string
  expiresAt?: string | null
  revokedAt?: string | null
  createdAt: string
  /** URL completa para compartilhar (gerada no frontend) */
  shareUrl?: string
  /** Token retornado apenas no momento da criação */
  token?: string
}

// ============================================================================
// Column
// ============================================================================

export type TableColumnType =
  | 'text'
  | 'number'
  | 'date'
  | 'datetime'
  | 'time'
  | 'select'
  | 'email'
  | 'textarea'
  | 'phone'
  | 'cpf'
  | 'cnpj'
  | 'cep'
  | 'url'
  | 'checkbox'
  | 'radio'
  | 'file'
  | 'signature'
  | 'table'
  | 'rating'
  | 'status'
  | 'image'
  | 'geolocation'
  | 'address'
  | 'hidden'
  | 'repeater'

export interface TableColumn {
  id: string
  label: string
  key: string
  type: TableColumnType
  width: number
  minWidth?: number
  maxWidth?: number
  pinned: boolean
  visible: boolean
  sortable: boolean
  editable: boolean
  options?: string[]
  colorConfig?: Record<string, { background: string; text: string; border: string }>
  /** true se é coluna de sistema (id, submitter, submittedAt, status) */
  isSystem?: boolean
  /** true se é coluna customizada (adicionada pelo usuário) */
  isCustom?: boolean
  /** Subcampos do repeater (apenas para colunas tipo repeater) */
  subFields?: Array<{ id: string; label: string; type: string; placeholder?: string; required?: boolean; options?: string[] }>
}

// ============================================================================
// Row / Cell
// ============================================================================

export interface TableRow {
  id: string
  [key: string]: any
}

export interface CellPosition {
  rowId: string
  columnId: string
}

export interface CellRange {
  start: CellPosition
  end: CellPosition
}

// ============================================================================
// Selection
// ============================================================================

export type SelectionMode = 'cell' | 'row' | 'column'

export interface GridSelection {
  /** Conjunto de células selecionadas: "rowId:columnId" */
  cells: Set<string>
  /** Última célula selecionada (âncora para navegação) */
  anchor: CellPosition | null
  /** Célula em foco (cursor) */
  focus: CellPosition | null
  /** Linhas selecionadas (para bulk) */
  rows: Set<string>
  /** Colunas selecionadas (para bulk) */
  columns: Set<string>
}

export const EMPTY_SELECTION: GridSelection = {
  cells: new Set(),
  anchor: null,
  focus: null,
  rows: new Set(),
  columns: new Set(),
}

// ============================================================================
// Sorting & Filtering
// ============================================================================

export type SortDirection = 'asc' | 'desc' | null

export interface SortState {
  columnId: string
  direction: SortDirection
}

export type FilterOperator =
  | 'contains'
  | 'equals'
  | 'startsWith'
  | 'endsWith'
  | 'greaterThan'
  | 'lessThan'
  | 'between'
  | 'isEmpty'
  | 'isNotEmpty'

export interface ColumnFilter {
  columnId: string
  operator: FilterOperator
  value: string
  valueTo?: string // para "between"
}

// ============================================================================
// Views
// ============================================================================

export interface TableView {
  id: string
  name: string
  columns: Array<{
    id: string
    visible: boolean
    pinned: boolean
    width: number
    order: number
  }>
  filters: ColumnFilter[]
  sort: SortState | null
  createdAt: string
}

// ============================================================================
// Grid Config / Props
// ============================================================================

export interface DataGridV2Config {
  /** Habilitar virtualização */
  virtualize: boolean
  /** Altura das linhas em px */
  rowHeight: number
  /** Altura do header em px */
  headerHeight: number
  /** Habilitar seleção de células */
  selectable: boolean
  /** Habilitar edição */
  editable: boolean
  /** Habilitar fill handle */
  fillHandle: boolean
  /** Tamanho da página (0 = sem paginação) */
  pageSize: number
}

export const DEFAULT_GRID_CONFIG: DataGridV2Config = {
  virtualize: true,
  rowHeight: 36,
  headerHeight: 40,
  selectable: true,
  editable: true,
  fillHandle: true,
  pageSize: 0, // sem paginação - scroll infinito
}

// ============================================================================
// Helpers
// ============================================================================

/** Cria chave de célula a partir de posição */
export function cellKey(rowId: string, columnId: string): string {
  return `${rowId}:${columnId}`
}

/** Parse de chave de célula */
export function parseCellKey(key: string): CellPosition {
  const [rowId, columnId] = key.split(':')
  return { rowId, columnId }
}

/** Verifica se um role atende o mínimo requerido */
export function hasMinRole(userRole: TableRole, minRole: TableRole): boolean {
  return TABLE_ROLE_LEVEL[userRole] >= TABLE_ROLE_LEVEL[minRole]
}
