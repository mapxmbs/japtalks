import { ensureValidToken } from '@japhub/shared'

const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL
  if (envURL) {
    return envURL.endsWith('/api')
      ? envURL
      : `${envURL.replace(/\/$/, '')}/api`
  }
  return 'http://localhost:3001/api'
}

const API_BASE_URL = getApiBaseURL()

export interface FileMetadata {
  id: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  createdAt?: string
}

const metadataCache = new Map<string, FileMetadata>()
const blobUrlCache = new Map<string, string>()

/** Evita rajadas de dezenas de fetches autenticados na grade (limite por domínio do browser). */
const THUMB_FETCH_CONCURRENCY = 8
let thumbSlotsInUse = 0
const thumbSlotWaiters: Array<() => void> = []

async function acquireThumbSlot(): Promise<void> {
  for (;;) {
    if (thumbSlotsInUse < THUMB_FETCH_CONCURRENCY) {
      thumbSlotsInUse++
      return
    }
    await new Promise<void>((resolve) => {
      thumbSlotWaiters.push(resolve)
    })
  }
}

function releaseThumbSlot(): void {
  thumbSlotsInUse--
  const next = thumbSlotWaiters.shift()
  if (next) next()
}

async function getAuthHeaders(): Promise<HeadersInit> {
  try {
    const token = await ensureValidToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

async function getFileMetadata(fileId: string): Promise<FileMetadata> {
  const cached = metadataCache.get(fileId)
  if (cached) return cached

  const headers = await getAuthHeaders()
  const res = await fetch(`${API_BASE_URL}/files/${fileId}`, { headers })

  if (!res.ok) throw new Error(`Arquivo não encontrado (${res.status})`)

  const json = await res.json()
  if (!json.success) throw new Error(json.message || 'Erro ao buscar arquivo')

  const meta: FileMetadata = json.data
  metadataCache.set(fileId, meta)
  return meta
}

async function downloadFileBlob(fileId: string): Promise<Blob> {
  const headers = await getAuthHeaders()
  const res = await fetch(`${API_BASE_URL}/files/${fileId}/download`, { headers })

  if (!res.ok) throw new Error(`Erro ao baixar arquivo (${res.status})`)
  return res.blob()
}

async function getFileThumbnailUrl(fileId: string): Promise<string> {
  const cacheKey = `t:${fileId}`
  const cached = blobUrlCache.get(cacheKey)
  if (cached) return cached

  await acquireThumbSlot()
  try {
    const again = blobUrlCache.get(cacheKey)
    if (again) return again

    const headers = await getAuthHeaders()
    const res = await fetch(`${API_BASE_URL}/files/${fileId}/thumbnail`, { headers })
    if (!res.ok) {
      throw new Error(`Miniatura indisponível (${res.status})`)
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    blobUrlCache.set(cacheKey, url)
    return url
  } finally {
    releaseThumbSlot()
  }
}

async function getFileSignedUrl(fileId: string): Promise<string> {
  const headers = await getAuthHeaders()
  const res = await fetch(`${API_BASE_URL}/files/${fileId}/signed-url`, { headers })

  if (!res.ok) throw new Error(`Erro ao obter URL assinada (${res.status})`)

  const json = await res.json()
  if (!json.success) throw new Error(json.message || 'Erro ao obter URL')

  return json.data.url
}

export interface UploadedFilePayload {
  id: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  path: string
}

async function uploadFile(file: File): Promise<UploadedFilePayload> {
  const headers = await getAuthHeaders()
  const auth = (headers as Record<string, string>)['Authorization']
  if (!auth) {
    throw new Error('Faça login para enviar arquivos')
  }
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch(`${API_BASE_URL}/files/upload`, {
    method: 'POST',
    headers: { Authorization: auth },
    body: formData,
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.success) {
    throw new Error(json.message || `Erro no upload (${res.status})`)
  }
  return json.data as UploadedFilePayload
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  URL.revokeObjectURL(url)
  document.body.removeChild(a)
}

function revokeAllBlobUrls() {
  blobUrlCache.forEach((url) => URL.revokeObjectURL(url))
  blobUrlCache.clear()
}

export const filesApi = {
  getFileMetadata,
  downloadFileBlob,
  getFileThumbnailUrl,
  getFileSignedUrl,
  uploadFile,
  triggerDownload,
  revokeAllBlobUrls,
}
