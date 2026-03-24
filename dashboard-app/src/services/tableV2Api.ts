/**
 * API client para os endpoints V2 da Tabela Japform
 */

import { apiUrl } from '@japhub/shared'

const API_BASE = apiUrl.build('/v2')
// Base sem versão — usada para endpoints de recursos não-versionados (/forms, /submissions)
const API_BASE_V1 = apiUrl.build('')

function getAuthHeaders(shareToken?: string): HeadersInit {
  const token = localStorage.getItem('japhub_token')
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (shareToken) headers['X-Table-Share-Token'] = shareToken
  return headers
}

async function handleResponse<T>(res: Response): Promise<T> {
  const json = await res.json()
  if (!res.ok) {
    throw new Error(json?.message || `Erro ${res.status}`)
  }
  return json.data as T
}

// ============================================================================
// Tipos locais (para respostas da API)
// ============================================================================

export interface TableMeta {
  id: string
  title: string
  description?: string
  requiresApproval: boolean
  isApprover?: boolean
  userRole: 'viewer' | 'editor' | 'admin'
}

export interface InboxSubmission {
  id: string
  formId: string
  submissionData: Record<string, any>
  status: string
  submittedAt: string
  submitter: { id?: string; name?: string; email?: string; picture?: string }
  isApproved?: boolean
  approvedBy?: string
  approvedAt?: string
  comments?: string
  isNew?: boolean
}

export interface InboxFormField {
  id: string
  label: string
  type: string
}

export interface InboxResponse {
  formTitle: string
  formFields: InboxFormField[]
  requiresApproval: boolean
  isApprover: boolean
  userRole: string
  submissions: InboxSubmission[]
  total: number
  hasNextPage: boolean
  page: number
}

export interface TableColumnDTO {
  id: string
  label: string
  key: string
  type: string
  width: number
  pinned: boolean
  visible: boolean
  sortable: boolean
  editable: boolean
  options?: string[]
  colorConfig?: Record<string, { background: string; text: string; border: string }>
  isSystem: boolean
  isCustom: boolean
}

export interface TableRowDTO {
  id: string
  [key: string]: any
}

export interface TableAccessDTO {
  id: string
  formId: string
  userId: string
  userName: string
  userEmail: string
  userPicture?: string
  role: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface TableShareLinkDTO {
  id: string
  formId: string
  role: string
  token?: string // só na criação
  createdByName?: string
  expiresAt: string | null
  revokedAt?: string | null
  createdAt: string
  isActive?: boolean
}

export interface ShareResolveResult {
  formId: string
  formTitle: string
  role: string
  expiresAt: string | null
}

// ============================================================================
// Data
// ============================================================================

export const tableV2Api = {
  /** Metadados do form + role do usuário */
  getMeta: (formId: string, shareToken?: string): Promise<TableMeta> =>
    fetch(`${API_BASE}/forms/${formId}/table/meta`, {
      headers: getAuthHeaders(shareToken),
    }).then((r) => handleResponse<TableMeta>(r)),

  /** Colunas V2 */
  getColumns: (formId: string, shareToken?: string): Promise<TableColumnDTO[]> =>
    fetch(`${API_BASE}/forms/${formId}/table/columns`, {
      headers: getAuthHeaders(shareToken),
    }).then((r) => handleResponse<TableColumnDTO[]>(r)),

  /** Linhas V2 (retrocompatível: sem params retorna tudo) */
  getRows: (formId: string, shareToken?: string): Promise<TableRowDTO[]> =>
    fetch(`${API_BASE}/forms/${formId}/table/rows`, {
      headers: getAuthHeaders(shareToken),
    }).then((r) => handleResponse<TableRowDTO[]>(r)),

  /** Linhas V2 com paginação cursor-based e sort/filter/search server-side */
  getRowsPaginated: (
    formId: string,
    params: {
      limit?: number
      cursor?: string
      sort?: string
      filter?: string
      search?: string
    },
    shareToken?: string
  ): Promise<{ rows: TableRowDTO[]; meta: { hasMore: boolean; nextCursor: string | null; totalCount: number } }> => {
    const qs = new URLSearchParams()
    if (params.limit) qs.set('limit', String(params.limit))
    if (params.cursor) qs.set('cursor', params.cursor)
    if (params.sort) qs.set('sort', params.sort)
    if (params.filter) qs.set('filter', params.filter)
    if (params.search) qs.set('search', params.search)
    const query = qs.toString() ? `?${qs.toString()}` : ''
    return fetch(`${API_BASE}/forms/${formId}/table/rows${query}`, {
      headers: getAuthHeaders(shareToken),
    }).then(async (r) => {
      const json = await r.json()
      if (!r.ok) throw new Error(json?.message || `Erro ${r.status}`)
      return {
        rows: json.data as TableRowDTO[],
        meta: json.meta || { hasMore: false, nextCursor: null, totalCount: (json.data as any[]).length },
      }
    })
  },

  /** Atualiza célula(s) de uma linha */
  updateRow: (
    formId: string,
    rowId: string,
    fields: Record<string, any>,
    shareToken?: string
  ): Promise<{ id: string }> =>
    fetch(`${API_BASE}/forms/${formId}/table/rows/${rowId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(shareToken),
      body: JSON.stringify({ fields }),
    }).then((r) => handleResponse<{ id: string }>(r)),

  /** Insere nova linha */
  insertRow: (formId: string, shareToken?: string): Promise<TableRowDTO> =>
    fetch(`${API_BASE}/forms/${formId}/table/rows`, {
      method: 'POST',
      headers: getAuthHeaders(shareToken),
      body: JSON.stringify({}),
    }).then((r) => handleResponse<TableRowDTO>(r)),

  /** Exclui uma submissão/linha */
  deleteRow: (submissionId: string): Promise<void> =>
    fetch(`${API_BASE_V1}/submissions/${submissionId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }).then((r) => handleResponse<void>(r)),

  /**
   * Exclui múltiplas submissões/linhas em lote.
   * Usa Promise.allSettled para continuar mesmo se algumas falharem.
   */
  bulkDelete: async (
    submissionIds: string[]
  ): Promise<{ succeeded: string[]; failed: { id: string; error: string }[] }> => {
    const results = await Promise.allSettled(
      submissionIds.map((id) =>
        fetch(`${API_BASE_V1}/submissions/${id}`, {
          method: 'DELETE',
          headers: getAuthHeaders(),
        }).then((r) => handleResponse<void>(r))
      )
    )

    const succeeded: string[] = []
    const failed: { id: string; error: string }[] = []

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        succeeded.push(submissionIds[index])
      } else {
        failed.push({
          id: submissionIds[index],
          error: result.reason?.message || 'Erro desconhecido',
        })
      }
    })

    return { succeeded, failed }
  },

  /** Salva a ordem das colunas */
  updateColumnOrder: (formId: string, columnOrder: string[]): Promise<{ columnOrder: string[] }> =>
    fetch(`${API_BASE}/forms/${formId}/table/columns/order`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ columnOrder }),
    }).then((r) => handleResponse<{ columnOrder: string[] }>(r)),

  /** Salva configuração global de colunas (pinned, visible, width, labelOverride) */
  updateColumnConfig: (
    formId: string,
    config: Record<string, { pinned?: boolean; visible?: boolean; width?: number; labelOverride?: string }>
  ): Promise<void> =>
    fetch(`${API_BASE}/forms/${formId}/table/columns/config`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(config),
    }).then((r) => handleResponse<void>(r)),

  /** Adiciona coluna customizada (requer admin) */
  createColumn: (formId: string, column: Partial<TableColumnDTO>): Promise<TableColumnDTO> =>
    fetch(`${API_BASE_V1}/forms/${formId}/columns`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(column),
    }).then((r) => handleResponse<TableColumnDTO>(r)),

  /** Atualiza propriedades de uma coluna customizada (requer admin) */
  updateColumn: (formId: string, columnId: string, updates: Partial<TableColumnDTO>): Promise<TableColumnDTO> =>
    fetch(`${API_BASE_V1}/forms/${formId}/columns/${columnId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updates),
    }).then((r) => handleResponse<TableColumnDTO>(r)),

  /** Atualiza largura de uma coluna customizada */
  updateColumnWidth: (formId: string, columnId: string, width: number): Promise<void> =>
    fetch(`${API_BASE_V1}/forms/${formId}/columns/${columnId}/width`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ width }),
    }).then((r) => handleResponse<void>(r)),

  /** Remove coluna customizada (requer admin) */
  deleteColumn: (formId: string, columnId: string): Promise<void> =>
    fetch(`${API_BASE_V1}/forms/${formId}/columns/${columnId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }).then((r) => handleResponse<void>(r)),

  // ============================================================================
  // ACL
  // ============================================================================

  /** Lista ACL */
  listAccess: (formId: string): Promise<TableAccessDTO[]> =>
    fetch(`${API_BASE}/forms/${formId}/table/access`, {
      headers: getAuthHeaders(),
    }).then((r) => handleResponse<TableAccessDTO[]>(r)),

  /** Concede acesso por email */
  grantAccess: (
    formId: string,
    email: string,
    role: string
  ): Promise<TableAccessDTO> =>
    fetch(`${API_BASE}/forms/${formId}/table/access`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email, role }),
    }).then((r) => handleResponse<TableAccessDTO>(r)),

  /** Altera role */
  updateAccess: (formId: string, userId: string, role: string): Promise<any> =>
    fetch(`${API_BASE}/forms/${formId}/table/access/${userId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ role }),
    }).then((r) => handleResponse<any>(r)),

  /** Remove acesso */
  removeAccess: (formId: string, userId: string): Promise<any> =>
    fetch(`${API_BASE}/forms/${formId}/table/access/${userId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }).then((r) => handleResponse<any>(r)),

  // ============================================================================
  // Share Links
  // ============================================================================

  /** Lista share links */
  listShareLinks: (formId: string): Promise<TableShareLinkDTO[]> =>
    fetch(`${API_BASE}/forms/${formId}/table/share-links`, {
      headers: getAuthHeaders(),
    }).then((r) => handleResponse<TableShareLinkDTO[]>(r)),

  /** Cria share link */
  createShareLink: (
    formId: string,
    role: string,
    expiresAt?: string
  ): Promise<TableShareLinkDTO> =>
    fetch(`${API_BASE}/forms/${formId}/table/share-links`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ role, expiresAt }),
    }).then((r) => handleResponse<TableShareLinkDTO>(r)),

  /** Revoga share link */
  revokeShareLink: (formId: string, linkId: string): Promise<any> =>
    fetch(`${API_BASE}/forms/${formId}/table/share-links/${linkId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }).then((r) => handleResponse<any>(r)),

  /** Resolve token de share link */
  resolveShareToken: (token: string): Promise<ShareResolveResult> =>
    fetch(`${API_BASE}/table/share-links/resolve`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ token }),
    }).then((r) => handleResponse<ShareResolveResult>(r)),

  // ============================================================================
  // Inbox (submissões para quem tem acesso à tabela)
  // ============================================================================

  getInbox: (
    formId: string,
    params?: { status?: string; page?: number; pageSize?: number }
  ): Promise<InboxResponse> => {
    const qs = new URLSearchParams()
    if (params?.status) qs.set('status', params.status)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
    const query = qs.toString() ? `?${qs.toString()}` : ''
    return fetch(`${API_BASE}/forms/${formId}/inbox${query}`, {
      headers: getAuthHeaders(),
    }).then((r) => handleResponse<InboxResponse>(r))
  },

  // ============================================================================
  // Approval Actions (usa endpoints dedicados para consistência)
  // ============================================================================

  /**
   * Aprova uma submissão usando o endpoint dedicado de aprovação.
   * Isso garante que:
   * - O aprovador é registrado corretamente
   * - Integrações são executadas
   * - Logs de auditoria são criados
   */
  approveSubmission: (
    submissionId: string,
    comments?: string
  ): Promise<{ id: string; status: string }> =>
    fetch(`${API_BASE_V1}/submissions/${submissionId}/approve`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ comments }),
    }).then((r) => handleResponse<{ id: string; status: string }>(r)),

  /**
   * Rejeita uma submissão usando o endpoint dedicado de rejeição.
   * Isso garante que:
   * - O aprovador é registrado corretamente
   * - Integrações são executadas
   * - Logs de auditoria são criados
   */
  rejectSubmission: (
    submissionId: string,
    comments?: string
  ): Promise<{ id: string; status: string }> =>
    fetch(`${API_BASE_V1}/submissions/${submissionId}/reject`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ comments }),
    }).then((r) => handleResponse<{ id: string; status: string }>(r)),

  /**
   * Aprova múltiplas submissões em lote.
   * Usa Promise.allSettled para continuar mesmo se algumas falharem.
   */
  bulkApprove: async (
    submissionIds: string[],
    comments?: string
  ): Promise<{ succeeded: string[]; failed: { id: string; error: string }[] }> => {
    const results = await Promise.allSettled(
      submissionIds.map((id) =>
        fetch(`${API_BASE_V1}/submissions/${id}/approve`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ comments }),
        }).then((r) => handleResponse<{ id: string }>(r))
      )
    )

    const succeeded: string[] = []
    const failed: { id: string; error: string }[] = []

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        succeeded.push(submissionIds[index])
      } else {
        failed.push({
          id: submissionIds[index],
          error: result.reason?.message || 'Erro desconhecido',
        })
      }
    })

    return { succeeded, failed }
  },

  /**
   * Rejeita múltiplas submissões em lote.
   * Usa Promise.allSettled para continuar mesmo se algumas falharem.
   */
  bulkReject: async (
    submissionIds: string[],
    comments?: string
  ): Promise<{ succeeded: string[]; failed: { id: string; error: string }[] }> => {
    const results = await Promise.allSettled(
      submissionIds.map((id) =>
        fetch(`${API_BASE_V1}/submissions/${id}/reject`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ comments }),
        }).then((r) => handleResponse<{ id: string }>(r))
      )
    )

    const succeeded: string[] = []
    const failed: { id: string; error: string }[] = []

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        succeeded.push(submissionIds[index])
      } else {
        failed.push({
          id: submissionIds[index],
          error: result.reason?.message || 'Erro desconhecido',
        })
      }
    })

    return { succeeded, failed }
  },
}
