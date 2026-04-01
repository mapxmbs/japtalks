import React, { useRef, useState, useCallback, useEffect } from 'react'
import SignatureCanvas from 'react-signature-canvas'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { PenTool, RotateCcw, Check, Loader2, RefreshCw } from 'lucide-react'
import { fileUploadService, UploadedFile } from '../../services/fileUploadService'
import { FormField } from '../../types/form'
import { getSubmissionApiBaseURL } from '../../utils/apiBaseUrl'
import toast from 'react-hot-toast'

interface SignatureFieldProps {
  field: FormField
  value: any
  onChange: (value: UploadedFile | null) => void
  error?: string
}

type SignatureState = 'empty' | 'drawing' | 'uploading' | 'signed'

function isUploadedSignature(value: any): value is UploadedFile {
  return value && typeof value === 'object' && typeof value.id === 'string'
}

export const SignatureField: React.FC<SignatureFieldProps> = ({ field, value, onChange, error }) => {
  const canvasRef = useRef<SignatureCanvas | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<SignatureState>(() => {
    if (isUploadedSignature(value)) return 'signed'
    return 'empty'
  })
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [thumbnailError, setThumbnailError] = useState(false)

  const padHeight = field.properties?.signatureHeight || 200
  const penColor = '#1a1a2e'

  useEffect(() => {
    if (isUploadedSignature(value)) {
      setState('signed')
      loadThumbnail(value.id)
    } else if (!value) {
      setState((prev) => (prev === 'drawing' || prev === 'uploading' ? prev : 'empty'))
      setThumbnailUrl(null)
    }
  }, [value])

  const loadThumbnail = useCallback(async (fileId: string) => {
    try {
      setThumbnailError(false)
      const token = localStorage.getItem('japhub_token')
      const base = getSubmissionApiBaseURL()
      const res = await fetch(`${base}/files/${fileId}/thumbnail`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('thumbnail failed')
      const blob = await res.blob()
      setThumbnailUrl(URL.createObjectURL(blob))
    } catch {
      setThumbnailError(true)
    }
  }, [])

  const updateCanvasSize = useCallback(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setCanvasSize({ width: Math.floor(rect.width), height: padHeight })
    }
  }, [padHeight])

  useEffect(() => {
    if (state === 'drawing') {
      updateCanvasSize()
      const handleResize = () => updateCanvasSize()
      window.addEventListener('resize', handleResize)
      return () => window.removeEventListener('resize', handleResize)
    }
  }, [state, updateCanvasSize])

  const handleStartDrawing = () => {
    setState('drawing')
  }

  const handleClear = () => {
    canvasRef.current?.clear()
  }

  const handleConfirm = async () => {
    const canvas = canvasRef.current
    if (!canvas || canvas.isEmpty()) {
      toast.error('Desenhe sua assinatura antes de confirmar')
      return
    }

    setState('uploading')

    try {
      const dataUrl = canvas.getTrimmedCanvas().toDataURL('image/png')
      const res = await fetch(dataUrl)
      const blob = await res.blob()
      const file = new File([blob], 'assinatura.png', { type: 'image/png' })

      const uploaded = await fileUploadService.uploadFile(file, undefined, {
        relaxedMimeValidation: true,
      })

      onChange(uploaded)
      setState('signed')
      loadThumbnail(uploaded.id)
    } catch (err: any) {
      console.error('Erro ao salvar assinatura:', err)
      toast.error(err.message || 'Erro ao salvar assinatura')
      setState('drawing')
    }
  }

  const handleRedo = () => {
    onChange(null)
    setThumbnailUrl(null)
    setState('drawing')
  }

  const handleRemove = () => {
    onChange(null)
    setThumbnailUrl(null)
    setState('empty')
  }

  if (state === 'signed') {
    return (
      <div
        className={clsx(
          'border-2 rounded-2xl p-4 transition-all duration-200',
          'border-success-300 bg-success-50',
        )}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 bg-success-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Check className="w-4 h-4 text-success-600" />
          </div>
          <p className={clsx(DesignTokens.typography.label, 'text-success-700')}>
            Assinado com sucesso
          </p>
        </div>

        {thumbnailUrl && !thumbnailError ? (
          <div className="bg-white rounded-xl border border-gray-200 p-3 mb-3">
            <img
              src={thumbnailUrl}
              alt="Assinatura"
              className="max-h-32 mx-auto object-contain"
            />
          </div>
        ) : thumbnailError ? (
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-3 text-center">
            <PenTool className="w-6 h-6 text-gray-300 mx-auto mb-1" />
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-gray-400')}>
              Assinatura salva
            </p>
          </div>
        ) : null}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleRedo}
            className={clsx(
              DesignTokens.typography.label,
              'flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-gray-600 transition-colors hover:bg-gray-50',
            )}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refazer
          </button>
          <button
            type="button"
            onClick={handleRemove}
            className={clsx(
              DesignTokens.typography.label,
              'text-gray-400 underline hover:text-gray-600 transition-colors',
            )}
          >
            Remover
          </button>
        </div>
      </div>
    )
  }

  if (state === 'drawing' || state === 'uploading') {
    return (
      <div
        ref={containerRef}
        className={clsx(
          'border-2 rounded-2xl overflow-hidden transition-all duration-200',
          error ? 'border-red-300' : 'border-primary-300 bg-white',
        )}
      >
        <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-200 flex items-center justify-between">
          <p className={clsx(DesignTokens.typography.label, 'text-gray-600 flex items-center gap-1.5')}>
            <PenTool className="w-3.5 h-3.5" />
            Desenhe sua assinatura abaixo
          </p>
          <button
            type="button"
            onClick={handleClear}
            disabled={state === 'uploading'}
            className={clsx(
              DesignTokens.typography.label,
              'flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-gray-500 transition-colors hover:bg-gray-50 disabled:opacity-50',
            )}
          >
            <RotateCcw className="w-3 h-3" />
            Limpar
          </button>
        </div>

        <div className="relative bg-white" style={{ height: padHeight }}>
          {canvasSize.width > 0 && (
            <SignatureCanvas
              ref={canvasRef}
              penColor={penColor}
              canvasProps={{
                width: canvasSize.width,
                height: canvasSize.height,
                className: 'touch-none',
                style: { width: '100%', height: '100%' },
              }}
              dotSize={1.5}
              minWidth={0.8}
              maxWidth={2.5}
              velocityFilterWeight={0.7}
            />
          )}

          <div className="absolute bottom-6 left-6 right-6 border-b border-dashed border-gray-300 pointer-events-none" />

          {state === 'uploading' && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
              <div className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-primary-600" />
                <span className={clsx(DesignTokens.typography.label, 'text-primary-600')}>
                  Salvando assinatura...
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setState('empty')}
            disabled={state === 'uploading'}
            className={clsx(
              DesignTokens.typography.label,
              'text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50',
            )}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={state === 'uploading'}
            className={clsx(
              DesignTokens.typography.label,
              'flex items-center gap-1.5 touch-manipulation rounded-xl bg-primary-600 px-5 py-2.5 text-white transition-colors hover:bg-primary-700 disabled:opacity-50',
            )}
          >
            <Check className="w-4 h-4" />
            Confirmar Assinatura
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={clsx(
        'border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 cursor-pointer',
        error
          ? 'border-red-300 bg-red-50'
          : 'border-neutral-300 bg-neutral-50 hover:border-primary-300 hover:bg-primary-50/30',
      )}
      onClick={handleStartDrawing}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleStartDrawing()
      }}
    >
      <PenTool className="h-10 w-10 text-neutral-400 mx-auto mb-3" />
      <p className={clsx(DesignTokens.typography.body, 'mb-1 text-neutral-600 font-medium')}>
        Toque ou clique para assinar
      </p>
      <p className={clsx(DesignTokens.typography.bodySmall, 'text-neutral-400')}>
        Desenhe sua assinatura com o dedo ou mouse
      </p>
    </div>
  )
}
