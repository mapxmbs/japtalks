import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'

const MIN_ZOOM = 0.35
const MAX_ZOOM = 5

interface ZoomableImageProps {
  src: string
  alt?: string
  /** Quando muda, zoom e dimensões naturais são resetados */
  resetKey?: string
  /** Classes do contêiner externo (relative + flex-1 min-h-0 etc.) */
  wrapperClassName?: string
  /** Classes da área com scroll */
  scrollClassName?: string
  /** Estilo dos botões flutuantes: claro (modal inbox) ou escuro (overlay) */
  variant?: 'light' | 'dark'
}

export function ZoomableImage({
  src,
  alt = '',
  resetKey,
  wrapperClassName = 'relative flex flex-1 flex-col min-h-0',
  scrollClassName = 'min-h-0 flex-1 w-full overflow-auto',
  variant = 'dark',
}: ZoomableImageProps) {
  const [zoom, setZoom] = useState(1)
  const [natural, setNatural] = useState({ w: 0, h: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    setZoom(1)
    setNatural({ w: 0, h: 0 })
  }, [resetKey, src])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight })
    })
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [src, resetKey])

  const fit =
    natural.w > 0 && natural.h > 0 && size.w > 0 && size.h > 0
      ? Math.min(size.w / natural.w, size.h / natural.h, 1)
      : 1
  const scale = fit * zoom
  const imgW = natural.w > 0 ? Math.round(natural.w * scale) : undefined
  const imgH = natural.h > 0 ? Math.round(natural.h * scale) : undefined

  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(MAX_ZOOM, z * 1.2))
  }, [])
  const zoomOut = useCallback(() => {
    setZoom((z) => Math.max(MIN_ZOOM, z / 1.2))
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const factor = e.deltaY > 0 ? -0.12 : 0.12
      setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z + factor)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [src, resetKey])

  const btnBase =
    variant === 'dark'
      ? 'bg-white/15 text-white hover:bg-white/25'
      : 'bg-white/95 text-japhub-text shadow-md hover:bg-white border border-gray-200'

  return (
    <div className={wrapperClassName}>
      <div
        className={`absolute right-2 top-2 z-20 flex items-center gap-0.5 rounded-lg p-0.5 ${variant === 'dark' ? 'bg-black/40' : 'bg-japhub-gray-light/95'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={zoomOut}
          className={`rounded-md p-2 transition-colors ${btnBase}`}
          title="Diminuir zoom"
          aria-label="Diminuir zoom"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span
          className={`min-w-[2.75rem] px-1 text-center text-xs font-medium tabular-nums ${variant === 'dark' ? 'text-white/90' : 'text-japhub-gray-medium'}`}
        >
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={zoomIn}
          className={`rounded-md p-2 transition-colors ${btnBase}`}
          title="Aumentar zoom"
          aria-label="Aumentar zoom"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          className={`rounded-md p-2 transition-colors ${btnBase}`}
          title="Redefinir zoom"
          aria-label="Redefinir zoom"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      <div ref={containerRef} className={scrollClassName}>
        <div className="flex min-h-full min-w-full items-center justify-center p-2">
          <img
            src={src}
            alt={alt}
            onLoad={(e) => {
              const im = e.currentTarget
              setNatural({ w: im.naturalWidth, h: im.naturalHeight })
            }}
            width={imgW}
            height={imgH}
            style={
              imgW && imgH
                ? { width: imgW, height: imgH }
                : { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' as const }
            }
            className="rounded-lg shadow-2xl select-none"
            draggable={false}
          />
        </div>
      </div>
    </div>
  )
}
