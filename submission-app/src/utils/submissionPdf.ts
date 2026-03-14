import { jsPDF } from 'jspdf'
import type { FormSubmission } from '../types/form'

// Cores do design system JAPHub (RGB 0–255 para jsPDF)
const JAPHU = {
  black: [0, 0, 0] as [number, number, number],
  grayDark: [32, 33, 33] as [number, number, number], // #202121
  grayMedium: [130, 127, 127] as [number, number, number], // #827F7F
  grayLight: [240, 239, 238] as [number, number, number], // #F0EFEE
  white: [255, 255, 255] as [number, number, number],
}

/** Formata chave de campo para exibição */
function formatFieldLabel(key: string): string {
  return key
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Converte valor para string exibível no PDF */
function formatValue(value: unknown): string {
  if (value == null || value === '') return '—'
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (value instanceof Date) return value.toLocaleString('pt-BR')
  if (typeof value === 'object' && value !== null && 'name' in value && typeof (value as { name: string }).name === 'string') {
    return (value as { name: string }).name
  }
  return JSON.stringify(value)
}

const MARGIN = 16
const LINE_HEIGHT = 5
const PAGE_HEIGHT = 297
const PAGE_WIDTH = 210
const HEADER_HEIGHT = 24
const FOOTER_HEIGHT = 14
const TITLE_SIZE = 18
const SUBTITLE_SIZE = 10
const BODY_SIZE = 9
const FIELD_LABEL_SIZE = 9
const META_LABEL_SIZE = 7
const LOGO_SIZE = 14

// Rodapé no estilo do modelo
const FOOTER_CONTACTS = {
  whatsapp: '92 984807804',
  email: 'dpi@japura.com.br',
  instagram: '@japurapneus.br e @oficinaglam.br',
}

/** ID curto para exibição (ex: #a1b2c3d4) */
function shortId(uuid: string): string {
  const s = String(uuid).trim()
  if (s.length >= 8) return `#${s.slice(0, 8)}`
  return s ? `#${s}` : '—'
}

export type SubmissionPdfOptions = {
  logoUrl?: string
  textureUrl?: string
  /** Labels das perguntas (id do campo -> texto) para exibir "1. Pergunta" em vez do id */
  formFields?: Array<{ id: string; label: string }>
}

/** Carrega uma imagem (SVG ou PNG) e retorna como data URL PNG para uso no PDF.
 * Não usa crossOrigin para evitar tainted canvas com SVG na mesma origem. */
function loadImageAsDataUrl(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    // Evitar crossOrigin para mesma origem — reduz risco de canvas tainted com SVG
    try {
      const isSameOrigin = typeof window !== 'undefined' && url.startsWith(window.location.origin)
      if (!isSameOrigin) {
        img.crossOrigin = 'anonymous'
      }
    } catch (_) {}
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        const w = img.naturalWidth || img.width || 1
        const h = img.naturalHeight || img.height || 1
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas 2d not available'))
          return
        }
        ctx.drawImage(img, 0, 0)
        const dataUrl = canvas.toDataURL('image/png')
        resolve(dataUrl)
      } catch (e) {
        // Canvas tainted (ex.: SVG com recursos externos) ou toDataURL não permitido
        reject(e)
      }
    }
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = url
  })
}

/** Desenha fundo da página (cor cinza JAPHub). */
function addPageBackground(doc: jsPDF): void {
  doc.setFillColor(...JAPHU.grayLight)
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F')
}

/** Desenha cabeçalho com cubo JAPHub (logo) e texto — sem textura */
function addHeader(doc: jsPDF, logoDataUrl: string | null): void {
  doc.setFillColor(...JAPHU.grayDark)
  doc.rect(0, 0, PAGE_WIDTH, HEADER_HEIGHT, 'F')
  const logoX = MARGIN
  const logoY = (HEADER_HEIGHT - LOGO_SIZE) / 2
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'PNG', logoX, logoY, LOGO_SIZE, LOGO_SIZE)
    } catch {
      // fallback: sem logo
    }
  }
  doc.setTextColor(...JAPHU.white)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('JAPHub', logoX + (logoDataUrl ? LOGO_SIZE + 4 : 0), HEADER_HEIGHT / 2 + 0.5)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text('Comprovante de submissão', logoX + (logoDataUrl ? LOGO_SIZE + 4 : 0), HEADER_HEIGHT / 2 + 4)
}

/** Desenha rodapé: JAPHub · Página X de Y · contatos · data à direita */
function addFooter(doc: jsPDF, pageNum: number, totalPages: number, dateStr: string): void {
  const footerY = PAGE_HEIGHT - 6
  doc.setFontSize(6)
  doc.setTextColor(...JAPHU.grayMedium)
  const leftText = `JAPHub · Página ${pageNum} de ${totalPages}  ${FOOTER_CONTACTS.whatsapp} · ${FOOTER_CONTACTS.email} · ${FOOTER_CONTACTS.instagram}`
  doc.text(leftText, MARGIN, footerY)
  doc.text(dateStr, PAGE_WIDTH - MARGIN, footerY, { align: 'right' })
}

export async function generateSubmissionPdf(
  submission: FormSubmission,
  options: SubmissionPdfOptions = {}
): Promise<void> {
  try {
    await generateSubmissionPdfInternal(submission, options)
  } catch (e: any) {
    console.error('[generateSubmissionPdf]', e?.message, e)
    throw new Error(e?.message || 'Erro ao gerar o PDF')
  }
}

async function generateSubmissionPdfInternal(
  submission: FormSubmission,
  options: SubmissionPdfOptions = {}
): Promise<void> {
  const { logoUrl, formFields = [] } = options
  let logoDataUrl: string | null = null
  const labelByFieldId = new Map<string, string>(formFields.map((f) => [f.id, f.label || f.id]))

  // Normalizar submissão: garantir id e submissionData válidos
  const id = submission?.id && String(submission.id).trim() ? String(submission.id) : `submission-${Date.now()}`
  let submissionData: Record<string, unknown> = {}
  if (submission?.submissionData != null) {
    if (typeof submission.submissionData === 'object' && !Array.isArray(submission.submissionData)) {
      submissionData = submission.submissionData as Record<string, unknown>
    } else if (typeof submission.submissionData === 'string') {
      try {
        submissionData = JSON.parse(submission.submissionData) as Record<string, unknown>
      } catch (_) {
        submissionData = {}
      }
    }
  }
  const normalizedSubmission: FormSubmission = {
    ...submission,
    id,
    formId: submission?.formId ?? submission?.form?.id ?? '',
    submittedBy: submission?.submittedBy ?? submission?.submitter?.id ?? '',
    status: submission?.status ?? 'pending',
    isApproved: submission?.isApproved ?? false,
    submissionData: submissionData as Record<string, any>,
    form: submission?.form ?? { id: submission?.formId ?? '', title: 'Formulário', description: undefined },
    submitter: submission?.submitter ?? { id: '', name: '—', email: '' },
    createdAt: submission?.createdAt ?? new Date().toISOString(),
    updatedAt: submission?.updatedAt ?? new Date().toISOString(),
  }

  if (typeof window !== 'undefined' && logoUrl) {
    try {
      logoDataUrl = await loadImageAsDataUrl(logoUrl)
    } catch (e) {
      console.warn('Logo não carregado para PDF:', e)
    }
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  let y = HEADER_HEIGHT + 10
  const contentLeft = MARGIN
  const contentWidth = PAGE_WIDTH - 2 * MARGIN

  const createdAtFormatted = normalizedSubmission.createdAt
    ? new Date(normalizedSubmission.createdAt).toLocaleString('pt-BR')
    : new Date().toLocaleString('pt-BR')

  // Primeira página: fundo + cabeçalho (sem textura)
  addPageBackground(doc)
  addHeader(doc, logoDataUrl)

  // Título do formulário
  doc.setTextColor(...JAPHU.grayDark)
  doc.setFontSize(TITLE_SIZE)
  doc.setFont('helvetica', 'bold')
  const formTitle = normalizedSubmission.form?.title || 'Formulário'
  doc.text(formTitle, contentLeft, y)
  y += LINE_HEIGHT + 4

  // Metadados: label acima do valor (ID, ENVIADO EM, POR)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(META_LABEL_SIZE)
  doc.setTextColor(...JAPHU.grayMedium)
  doc.text('ID', contentLeft, y)
  y += LINE_HEIGHT - 0.5
  doc.setFontSize(SUBTITLE_SIZE)
  doc.setTextColor(...JAPHU.grayDark)
  doc.text(shortId(normalizedSubmission.id), contentLeft, y)
  y += LINE_HEIGHT + 1

  doc.setFontSize(META_LABEL_SIZE)
  doc.setTextColor(...JAPHU.grayMedium)
  doc.text('ENVIADO EM', contentLeft, y)
  y += LINE_HEIGHT - 0.5
  doc.setFontSize(SUBTITLE_SIZE)
  doc.setTextColor(...JAPHU.grayDark)
  doc.text(createdAtFormatted, contentLeft, y)
  y += LINE_HEIGHT + 1

  doc.setFontSize(META_LABEL_SIZE)
  doc.setTextColor(...JAPHU.grayMedium)
  doc.text('POR', contentLeft, y)
  y += LINE_HEIGHT - 0.5
  doc.setFontSize(SUBTITLE_SIZE)
  doc.setTextColor(...JAPHU.grayDark)
  const submitterLine =
    normalizedSubmission.submitter?.name || normalizedSubmission.submitter?.email
      ? `${normalizedSubmission.submitter?.name || '—'} · ${normalizedSubmission.submitter?.email || '—'}`
      : '—'
  doc.text(submitterLine, contentLeft, y)
  y += LINE_HEIGHT + 5

  // Seção Respostas
  doc.setTextColor(...JAPHU.grayDark)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(BODY_SIZE)
  doc.text('Respostas', contentLeft, y)
  y += LINE_HEIGHT + 2

  doc.setFont('helvetica', 'normal')
  const data = submissionData
  const keys = Object.keys(data).filter((k) => data[k] != null && data[k] !== '')
  const maxY = PAGE_HEIGHT - MARGIN - FOOTER_HEIGHT
  const fieldPadding = 2
  const boxPadding = 3
  const accentBarWidth = 1

  keys.forEach((key, index) => {
    const num = index + 1
    const label = labelByFieldId.get(key) || formatFieldLabel(key)
    const value = formatValue(data[key])
    const questionLine = `${num}  ${label}`
    const valueLines = doc.splitTextToSize(value, contentWidth - boxPadding * 2 - accentBarWidth)
    const blockH = (1 + valueLines.length) * LINE_HEIGHT + fieldPadding * 2 + boxPadding

    if (y + blockH > maxY) {
      doc.addPage()
      addPageBackground(doc)
      y = MARGIN + 4
    }
    const blockTop = y
    doc.setFillColor(255, 255, 255)
    doc.rect(contentLeft, blockTop, contentWidth, blockH, 'F')
    doc.setFillColor(...JAPHU.grayDark)
    doc.rect(contentLeft, blockTop, accentBarWidth, blockH, 'F')
    doc.setDrawColor(...JAPHU.grayMedium)
    doc.setLineWidth(0.2)
    doc.rect(contentLeft, blockTop, contentWidth, blockH, 'S')
    y = blockTop + fieldPadding + boxPadding
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(FIELD_LABEL_SIZE)
    doc.setTextColor(...JAPHU.grayDark)
    doc.text(questionLine, contentLeft + boxPadding + accentBarWidth, y)
    y += LINE_HEIGHT
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(BODY_SIZE)
    doc.setTextColor(...JAPHU.black)
    for (const vLine of valueLines) {
      doc.text(vLine, contentLeft + boxPadding + accentBarWidth, y)
      y += LINE_HEIGHT
    }
    y += fieldPadding + 2
  })

  const pageCount = doc.getNumberOfPages()
  const footerDateStr = normalizedSubmission.createdAt
    ? new Date(normalizedSubmission.createdAt).toLocaleDateString('pt-BR')
    : new Date().toLocaleDateString('pt-BR')
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p)
    addFooter(doc, p, pageCount, footerDateStr)
  }

  const safeTitle = formTitle.replace(/[^a-z0-9-_]/gi, '_').slice(0, 40)
  const shortIdForFile = String(normalizedSubmission.id).slice(0, 8)
  const filename = `JAPHub_Comprovante_Submissao_${safeTitle}_${shortIdForFile}.pdf`

  // Download via blob + link (mais confiável que doc.save() em modais/iframes)
  try {
    const blob = doc.output('blob')
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (e) {
    // Fallback: método nativo do jsPDF
    doc.save(filename)
  }
}
