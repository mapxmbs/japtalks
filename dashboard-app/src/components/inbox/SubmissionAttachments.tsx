import React, { useEffect, useState, useCallback } from 'react'
import { Modal } from '../ui/Modal'
import { ZoomableImage } from '../ui/ZoomableImage'
import { filesApi, FileMetadata } from '../../services/filesApi'
import { extractFileIds, MappedField } from '../../utils/fieldMapping'
import {
  Paperclip,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  File,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Video,
} from 'lucide-react'

interface AttachmentItem {
  fileId: string
  fieldLabel: string
  meta?: FileMetadata
  thumbnailUrl?: string
  loading: boolean
  error?: string
}

interface SubmissionAttachmentsProps {
  fileFields: MappedField[]
}

function isImage(mime?: string) {
  return !!mime && mime.startsWith('image/')
}

function isPdf(mime?: string) {
  return mime === 'application/pdf'
}

function isVideo(mime?: string) {
  return !!mime && mime.startsWith('video/')
}

function isPreviewable(mime?: string) {
  return isImage(mime) || isPdf(mime) || isVideo(mime)
}

function formatFileSize(bytes?: number) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileExtension(filename?: string) {
  if (!filename) return ''
  const parts = filename.split('.')
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : ''
}

export const SubmissionAttachments: React.FC<SubmissionAttachmentsProps> = ({
  fileFields,
}) => {
  const [attachments, setAttachments] = useState<AttachmentItem[]>([])
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [downloading, setDownloading] = useState<Set<string>>(new Set())

  useEffect(() => {
    const items: AttachmentItem[] = []
    for (const field of fileFields) {
      const ids = extractFileIds(field.value)
      for (const fid of ids) {
        items.push({ fileId: fid, fieldLabel: field.label, loading: true })
      }
    }
    setAttachments(items)

    let cancelled = false

    const loadAll = async () => {
      const results = await Promise.allSettled(
        items.map(async (item) => {
          const meta = await filesApi.getFileMetadata(item.fileId)
          let thumbnailUrl: string | undefined
          if (isImage(meta.mimeType)) {
            try { thumbnailUrl = await filesApi.getFileThumbnailUrl(item.fileId) } catch {}
          }
          return { fileId: item.fileId, meta, thumbnailUrl }
        })
      )

      if (cancelled) return

      setAttachments((prev) =>
        prev.map((att) => {
          const result = results.find(
            (r) => r.status === 'fulfilled' && r.value.fileId === att.fileId
          )
          if (result && result.status === 'fulfilled') {
            return { ...att, meta: result.value.meta, thumbnailUrl: result.value.thumbnailUrl, loading: false }
          }
          const failedIdx = prev.findIndex((i) => i.fileId === att.fileId)
          const failed = results[failedIdx]
          if (failed?.status === 'rejected') {
            return { ...att, loading: false, error: 'Não foi possível carregar' }
          }
          return att
        })
      )
    }

    if (items.length > 0) loadAll()
    return () => { cancelled = true }
  }, [fileFields])

  const handlePreview = useCallback(async (index: number) => {
    const att = attachments[index]
    if (!att?.meta) return

    setPreviewIndex(index)
    setPreviewUrl(null)

    if (isVideo(att.meta.mimeType)) {
      try {
        const url = await filesApi.getFileSignedUrl(att.fileId)
        setPreviewUrl(url)
      } catch {
        try {
          const url = await filesApi.getFileThumbnailUrl(att.fileId)
          setPreviewUrl(url)
        } catch {
          setPreviewUrl(null)
        }
      }
    } else if (isImage(att.meta.mimeType) && att.thumbnailUrl) {
      setPreviewUrl(att.thumbnailUrl)
    } else if (isPdf(att.meta.mimeType) || isImage(att.meta.mimeType)) {
      try {
        const url = await filesApi.getFileThumbnailUrl(att.fileId)
        setPreviewUrl(url)
      } catch {
        setPreviewUrl(null)
      }
    }
  }, [attachments])

  const handleDownload = useCallback(async (att: AttachmentItem) => {
    if (!att.meta) return
    setDownloading((prev) => new Set(prev).add(att.fileId))
    try {
      const blob = await filesApi.downloadFileBlob(att.fileId)
      filesApi.triggerDownload(blob, att.meta.originalName || att.meta.filename)
    } catch {
    } finally {
      setDownloading((prev) => {
        const next = new Set(prev)
        next.delete(att.fileId)
        return next
      })
    }
  }, [])

  const closePreview = () => {
    setPreviewIndex(null)
    setPreviewUrl(null)
  }

  const navigatePreview = (dir: -1 | 1) => {
    if (previewIndex === null) return
    const previewableItems = attachments
      .map((a, i) => ({ ...a, idx: i }))
      .filter((a) => a.meta && isPreviewable(a.meta.mimeType))

    const currentPos = previewableItems.findIndex((p) => p.idx === previewIndex)
    const nextPos = currentPos + dir
    if (nextPos >= 0 && nextPos < previewableItems.length) {
      handlePreview(previewableItems[nextPos].idx)
    }
  }

  if (attachments.length === 0) return null

  const previewAtt = previewIndex !== null ? attachments[previewIndex] : null

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-gray-400"><Paperclip className="w-3.5 h-3.5" /></span>
        <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider">
          Anexos
        </h3>
        <span className="text-sm text-gray-400 bg-japhub-gray-light px-1.5 py-0.5 rounded-full font-medium">
          {attachments.length}
        </span>
      </div>

      {/* Attachment list - compact row style for better readability */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
        {attachments.map((att, idx) => (
          <div
            key={`${att.fileId}-${idx}`}
            className="flex items-center gap-3 px-4 py-3 hover:bg-japhub-gray-light transition-colors group"
          >
            {/* Thumbnail / Icon */}
            <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 bg-japhub-gray-light border border-gray-200">
              {att.loading ? (
                <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
              ) : att.error ? (
                <AlertCircle className="w-4 h-4 text-red-400" />
              ) : att.thumbnailUrl ? (
                <img src={att.thumbnailUrl} alt={att.meta?.originalName} className="w-full h-full object-cover" />
              ) : isPdf(att.meta?.mimeType) ? (
                <FileText className="w-5 h-5 text-red-400" />
              ) : isVideo(att.meta?.mimeType) ? (
                <Video className="w-5 h-5 text-purple-400" />
              ) : isImage(att.meta?.mimeType) ? (
                <ImageIcon className="w-5 h-5 text-blue-400" />
              ) : (
                <File className="w-5 h-5 text-gray-400" />
              )}
            </div>

            {/* File info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-japhub-text truncate" title={att.meta?.originalName}>
                {att.meta?.originalName || att.fileId.slice(0, 16) + '...'}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                {att.meta?.size && (
                  <span className="text-sm text-gray-400">{formatFileSize(att.meta.size)}</span>
                )}
                {getFileExtension(att.meta?.originalName) && (
                  <span className="text-sm text-gray-400 bg-japhub-gray-light px-1.5 py-0.5 rounded font-medium">
                    {getFileExtension(att.meta?.originalName)}
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              {att.meta && isPreviewable(att.meta.mimeType) && (
                <button
                  onClick={() => handlePreview(idx)}
                  className="p-1.5 text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light rounded-md transition-colors"
                  title="Visualizar"
                >
                  <Eye className="w-4 h-4" />
                </button>
              )}
              {att.meta && (
                <button
                  onClick={() => handleDownload(att)}
                  className="p-1.5 text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light rounded-md transition-colors"
                  title="Baixar"
                  disabled={downloading.has(att.fileId)}
                >
                  {downloading.has(att.fileId) ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>

            {/* Always visible download on mobile */}
            {att.meta && (
              <button
                onClick={() => handleDownload(att)}
                className="flex-shrink-0 sm:hidden px-2.5 py-1 text-sm font-medium text-japhub-gray-medium bg-japhub-gray-light hover:bg-gray-200 rounded-md transition-colors"
                disabled={downloading.has(att.fileId)}
              >
                {downloading.has(att.fileId) ? 'Baixando...' : 'Baixar'}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Preview Modal */}
      <Modal
        isOpen={previewIndex !== null}
        onClose={closePreview}
        title={previewAtt?.meta?.originalName || 'Visualizar'}
        size="xl"
      >
        <div className="relative flex min-h-[300px] h-[70vh] flex-col rounded-lg bg-japhub-gray-light">
          {previewUrl ? (
            isVideo(previewAtt?.meta?.mimeType) ? (
              <video
                src={previewUrl}
                controls
                autoPlay={false}
                className="max-h-full w-full rounded-lg object-contain"
                title={previewAtt?.meta?.originalName}
              >
                Seu navegador não suporta a reprodução deste vídeo.
              </video>
            ) : isPdf(previewAtt?.meta?.mimeType) ? (
              <iframe
                src={previewUrl}
                className="h-full min-h-0 w-full flex-1 rounded-lg"
                title="PDF Preview"
              />
            ) : (
              <ZoomableImage
                src={previewUrl}
                alt={previewAtt?.meta?.originalName || ''}
                resetKey={previewAtt?.fileId}
                variant="light"
                wrapperClassName="relative flex min-h-0 flex-1 flex-col"
                scrollClassName="min-h-0 w-full flex-1 overflow-auto rounded-lg"
              />
            )
          ) : (
            <div className="flex flex-1 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
          )}

          {/* Navigation */}
          {attachments.filter((a) => a.meta && isPreviewable(a.meta.mimeType)).length > 1 && (
            <>
              <button
                onClick={() => navigatePreview(-1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-white/90 hover:bg-white text-japhub-text rounded-full shadow-md transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => navigatePreview(1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/90 hover:bg-white text-japhub-text rounded-full shadow-md transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Footer */}
        {previewAtt?.meta && (
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-japhub-gray-medium truncate mr-3">
              {previewAtt.meta.originalName}
              {previewAtt.meta.size && (
                <span className="text-gray-400 ml-1">({formatFileSize(previewAtt.meta.size)})</span>
              )}
            </div>
            <button
              onClick={() => handleDownload(previewAtt)}
              disabled={downloading.has(previewAtt.fileId)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-japhub-gray-dark hover:bg-black rounded-lg shadow-sm transition-colors flex-shrink-0"
            >
              {downloading.has(previewAtt.fileId) ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Baixar
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
