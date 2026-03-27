/**
 * API client para os endpoints V2 da Tabela Japform
 */

import { apiUrl, ensureValidToken } from '@japhub/shared'

const API_BASE = apiUrl.build('/v2')
const API_BASE_V1 = apiUrl.build('')

async function getAuthHeaders(shareToken?: string): Promise<HeadersInit> {
  const token = await ensureValidToken() || localStorage.getItem('japhub_token')
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (shareToken) headers['X-Table-Share-Token'] = shareToken
  return headers
}

async function handleResponse<T>(res: Response): Promise<T> {
  let json: any
  try {
    json = await res.json()
  } catch {
    throw new Error(`Erro ${res.status}: resposta inválida do servidor`)
  }
  if (!res.ok) {
    throw new Error(json?.message || `Erro ${res.status}`)
  }
  return (json.data ?? json) as T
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
  getMeta: async (formId: string, shareToken?: string): Promise<TableMeta> =>
    handleResponse<TableMeta>(await fetch(`${API_BASE}/forms/${formId}/table/meta`, {
      headers: await getAuthHeaders(shareToken),
    })),

  /** Colunas V2 */
  getColumns: async (formId: string, shareToken?: string): Promise<TableColumnDTO[]> =>
    handleResponse<TableColumnDTO[]>(await fetch(`${API_BASE}/forms/${formId}/table/columns`, {
      headers: await getAuthHeaders(shareToken),
    })),

  /** Linhas V2 (retrocompatível: sem params retorna tudo) */
  getRows: async (formId: string, shareToken?: string): Promise<TableRowDTO[]> =>
    handleResponse<TableRowDTO[]>(await fetch(`${API_BASE}/forms/${formId}/table/rows`, {
      headers: await getAuthHeaders(shareToken),
    })),

  /** Linhas V2 com paginação cursor-based e sort/filter/search server-side */
  getRowsPaginated: async (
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
    const r = await fetch(`${API_BASE}/forms/${formId}/table/rows${query}`, {
      headers: await getAuthHeaders(shareToken),
    })
    let json: any
    try {
      json = await r.json()
    } catch {
      throw new Error(`Erro ${r.status}: resposta inválida do servidor`)
    }
    if (!r.ok) throw new Error(json?.message || `Erro ${r.status}`)
    const rows = Array.isArray(json.data) ? json.data : []
    return {
      rows: rows as TableRowDTO[],
      meta: json.meta || { hasMore: false, nextCursor: null, totalCount: rows.length },
    }
  },

  /** Atualiza célula(s) de uma linha */
  updateRow: async (
    formId: string,
    rowId: string,
    fields: Record<string, any>,
    shareToken?: string
  ): Promise<{ id: string }> =>
    handleResponse<{ id: string }>(await fetch(`${API_BASE}/forms/${formId}/table/rows/${rowId}`, {
      method: 'PATCH',
      headers: await getAuthHeaders(shareToken),
      body: JSON.stringify({ fields }),
    })),

  /** Insere nova linha */
  insertRow: async (formId: string, shareToken?: string): Promise<TableRowDTO> =>
    handleResponse<TableRowDTO>(await fetch(`${API_BASE}/forms/${formId}/table/rows`, {
      method: 'POST',
      headers: await getAuthHeaders(shareToken),
      body: JSON.stringify({}),
    })),

  /** Exclui uma submissão/linha */
  deleteRow: async (submissionId: string): Promise<void> =>
    handleResponse<void>(await fetch(`${API_BASE_V1}/submissions/${submissionId}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    })),

  /**
   * Exclui múltiplas submissões/linhas em lote.
   * Usa Promise.allSettled para continuar mesmo se algumas falharem.
   */
  bulkDelete: async (
    submissionIds: string[]
  ): Promise<{ succeeded: string[]; failed: { id: string; error: string }[] }> => {
    const headers = await getAuthHeaders()
    const results = await Promise.allSettled(
      submissionIds.map((id) =>
        fetch(`${API_BASE_V1}/submissions/${id}`, {
          method: 'DELETE',
          headers,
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
  updateColumnOrder: async (formId: string, columnOrder: string[]): Promise<{ columnOrder: string[] }> =>
    handleResponse<{ columnOrder: string[] }>(await fetch(`${API_BASE}/forms/${formId}/table/columns/order`, {
      method: 'PATCH',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ columnOrder }),
    })),

  /** Salva configuração global de colunas (pinned, visible, width, labelOverride) */
  updateColumnConfig: async (
    formId: string,
    config: Record<string, { pinned?: boolean; visible?: boolean; width?: number; labelOverride?: string }>
  ): Promise<void> =>
    handleResponse<void>(await fetch(`${API_BASE}/forms/${formId}/table/columns/config`, {
      method: 'PATCH',
      headers: await getAuthHeaders(),
      body: JSON.stringify(config),
    })),

  /** Adiciona coluna customizada (requer admin) */
  createColumn: async (formId: string, column: Partial<TableColumnDTO>): Promise<TableColumnDTO> =>
    handleResponse<TableColumnDTO>(await fetch(`${API_BASE_V1}/forms/${formId}/columns`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(column),
    })),

  /** Atualiza propriedades de uma coluna customizada (requer admin) */
  updateColumn: async (formId: string, columnId: string, updates: Partial<TableColumnDTO>): Promise<TableColumnDTO> =>
    handleResponse<TableColumnDTO>(await fetch(`${API_BASE_V1}/forms/${formId}/columns/${columnId}`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
      body: JSON.stringify(updates),
    })),

  /** Atualiza largura de uma coluna customizada */
  updateColumnWidth: async (formId: string, columnId: string, width: number): Promise<void> =>
    handleResponse<void>(await fetch(`${API_BASE_V1}/forms/${formId}/columns/${columnId}/width`, {
      method: 'PATCH',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ width }),
    })),

  /** Remove coluna customizada (requer admin) */
  deleteColumn: async (formId: string, columnId: string): Promise<void> =>
    handleResponse<void>(await fetch(`${API_BASE_V1}/forms/${formId}/columns/${columnId}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    })),

  // ============================================================================
  // ACL
  // ============================================================================

  /** Lista ACL */
  listAccess: async (formId: string): Promise<TableAccessDTO[]> =>
    handleResponse<TableAccessDTO[]>(await fetch(`${API_BASE}/forms/${formId}/table/access`, {
      headers: await getAuthHeaders(),
    })),

  /** Concede acesso por email */
  grantAccess: async (formId: string, email: string, role: string): Promise<TableAccessDTO> =>
    handleResponse<TableAccessDTO>(await fetch(`${API_BASE}/forms/${formId}/table/access`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ email, role }),
    })),

  /** Altera role */
  updateAccess: async (formId: string, userId: string, role: string): Promise<any> =>
    handleResponse<any>(await fetch(`${API_BASE}/forms/${formId}/table/access/${userId}`, {
      method: 'PUT',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ role }),
    })),

  /** Remove acesso */
  removeAccess: async (formId: string, userId: string): Promise<any> =>
    handleResponse<any>(await fetch(`${API_BASE}/forms/${formId}/table/access/${userId}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    })),

  // ============================================================================
  // Share Links
  // ============================================================================

  /** Lista share links */
  listShareLinks: async (formId: string): Promise<TableShareLinkDTO[]> =>
    handleResponse<TableShareLinkDTO[]>(await fetch(`${API_BASE}/forms/${formId}/table/share-links`, {
      headers: await getAuthHeaders(),
    })),

  /** Cria share link */
  createShareLink: async (formId: string, role: string, expiresAt?: string): Promise<TableShareLinkDTO> =>
    handleResponse<TableShareLinkDTO>(await fetch(`${API_BASE}/forms/${formId}/table/share-links`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ role, expiresAt }),
    })),

  /** Revoga share link */
  revokeShareLink: async (formId: string, linkId: string): Promise<any> =>
    handleResponse<any>(await fetch(`${API_BASE}/forms/${formId}/table/share-links/${linkId}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    })),

  /** Resolve token de share link */
  resolveShareToken: async (token: string): Promise<ShareResolveResult> =>
    handleResponse<ShareResolveResult>(await fetch(`${API_BASE}/table/share-links/resolve`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ token }),
    })),

  // ============================================================================
  // Inbox (submissões para quem tem acesso à tabela)
  // ============================================================================

  getInbox: async (
    formId: string,
    params?: { status?: string; page?: number; pageSize?: number }
  ): Promise<InboxResponse> => {
    const qs = new URLSearchParams()
    if (params?.status) qs.set('status', params.status)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.pageSize) qs.set('pageSize', String(params.pageSize))
    const query = qs.toString() ? `?${qs.toString()}` : ''
    return handleResponse<InboxResponse>(await fetch(`${API_BASE}/forms/${formId}/inbox${query}`, {
      headers: await getAuthHeaders(),
    }))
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
  approveSubmission: async (
    submissionId: string,
    comments?: string
  ): Promise<{ id: string; status: string }> =>
    handleResponse<{ id: string; status: string }>(await fetch(`${API_BASE_V1}/submissions/${submissionId}/approve`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ comments }),
    })),

  /**
   * Rejeita uma submissão usando o endpoint dedicado de rejeição.
   * Isso garante que:
   * - O aprovador é registrado corretamente
   * - Integrações são executadas
   * - Logs de auditoria são criados
   */
  rejectSubmission: async (
    submissionId: string,
    comments?: string
  ): Promise<{ id: string; status: string }> =>
    handleResponse<{ id: string; status: string }>(await fetch(`${API_BASE_V1}/submissions/${submissionId}/reject`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ comments }),
    })),

  /**
   * Aprova múltiplas submissões em lote.
   * Usa Promise.allSettled para continuar mesmo se algumas falharem.
   */
  bulkApprove: async (
    submissionIds: string[],
    comments?: string
  ): Promise<{ succeeded: string[]; failed: { id: string; error: string }[] }> => {
    const headers = await getAuthHeaders()
    const results = await Promise.allSettled(
      submissionIds.map((id) =>
        fetch(`${API_BASE_V1}/submissions/${id}/approve`, {
          method: 'POST',
          headers,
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
    const headers = await getAuthHeaders()
    const results = await Promise.allSettled(
      submissionIds.map((id) =>
        fetch(`${API_BASE_V1}/submissions/${id}/reject`, {
          method: 'POST',
          headers,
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
