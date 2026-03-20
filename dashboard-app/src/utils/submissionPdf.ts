import { jsPDF } from 'jspdf'
import type { TableColumn, TableRow } from '@japhub/shared'
import { extractFileIds } from './fieldMapping'
import { filesApi } from '../services/filesApi'

const CLR = {
  black: [0, 0, 0] as [number, number, number],
  grayDark: [32, 33, 33] as [number, number, number],
  grayMedium: [130, 127, 127] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  accent: [32, 33, 33] as [number, number, number],
  link: [37, 99, 235] as [number, number, number],
}

function isFileAttachmentArray(value: unknown): value is Array<Record<string, any>> {
  if (!Array.isArray(value) || value.length === 0) return false
  return value.every(
    (item) =>
      typeof item === 'object' && item !== null &&
      ('originalName' in item || 'fileName' in item) &&
      ('mimeType' in item || 'path' in item)
  )
}

function isRepeaterValue(value: unknown): value is Array<Record<string, any>> {
  if (!Array.isArray(value) || value.length === 0) return false
  if (isFileAttachmentArray(value)) return false
  return value.every((item) => typeof item === 'object' && item !== null && !Array.isArray(item))
}

function tryParseJsonArray(value: unknown): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try { return JSON.parse(trimmed) } catch { /* keep original */ }
    }
  }
  return value
}

const PT_LABEL_MAP: Record<string, string> = {
  cod: 'Código', codigo: 'Código', code: 'Código',
  desc: 'Descrição', descricao: 'Descrição', description: 'Descrição',
  qtd: 'Quantidade', quantidade: 'Quantidade', qty: 'Quantidade', quantity: 'Quantidade',
  valor: 'Valor Unitário', value: 'Valor', preco: 'Preço', price: 'Preço',
  obs: 'Observações', observacao: 'Observações',
  nome: 'Nome', name: 'Nome',
  data: 'Data', date: 'Data',
  num: 'Número', numero: 'Número',
  und: 'Unidade', un: 'Unidade', unidade: 'Unidade',
  produto: 'Produto', item: 'Item',
  total: 'Total', subtotal: 'Subtotal',
  marca: 'Marca', modelo: 'Modelo', tipo: 'Tipo',
}

interface SubField { id: string; label: string }

function inferSubFields(rows: Array<Record<string, any>>): SubField[] {
  const keysSet = new Set<string>()
  for (const row of rows) Object.keys(row).forEach((k) => keysSet.add(k))
  const keys = Array.from(keysSet)

  let commonPrefix = ''
  if (keys.length > 1) {
    const segmented = keys.map((k) => k.split('_'))
    const first = segmented[0] || []
    const minLen = Math.min(...segmented.map((s) => s.length))
    const common: string[] = []
    for (let i = 0; i < minLen - 1; i++) {
      const seg = first[i] as string
      if (segmented.every((s) => s[i] === seg)) common.push(seg)
      else break
    }
    if (common.length > 0) commonPrefix = common.join('_') + '_'
  }

  return keys.map((k) => {
    const stripped = commonPrefix ? k.slice(commonPrefix.length) : k
    const parts = stripped.split('_').filter(Boolean)
    const label = parts
      .map((p) => PT_LABEL_MAP[p.toLowerCase()] || p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(' ')
    return { id: k, label: label || k }
  })
}

const TBL_PAD = 1.5
const TBL_LINE = 3.5
const TBL_FONT = 7
const TBL_HDR_CLR: [number, number, number] = [55, 55, 80]

function renderRepeaterTable(
  doc: jsPDF,
  subFields: SubField[],
  rows: Array<Record<string, any>>,
  startX: number,
  startY: number,
  tableWidth: number,
  maxPageY: number,
  onNewPage: () => number,
): number {
  if (subFields.length === 0 || rows.length === 0) return startY
  const colW = tableWidth / subFields.length
  let y = startY

  const hdrH = TBL_LINE + TBL_PAD * 2 + 1
  if (y + hdrH > maxPageY) y = onNewPage()
  doc.setFillColor(...TBL_HDR_CLR)
  doc.rect(startX, y, tableWidth, hdrH, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(TBL_FONT - 0.5)
  subFields.forEach((sf, i) => {
    const cellX = startX + i * colW + TBL_PAD + 1
    const headerLines = doc.splitTextToSize(sf.label, colW - TBL_PAD * 2 - 1)
    doc.text(headerLines[0] || sf.label, cellX, y + TBL_PAD + TBL_LINE)
  })
  y += hdrH

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(TBL_FONT)
  for (const row of rows) {
    let maxLines = 1
    const cellTexts: string[][] = []
    subFields.forEach((sf) => {
      const val = row[sf.id]
      const str = val == null || val === '' ? '—' : String(val)
      const lines = doc.splitTextToSize(str, colW - TBL_PAD * 2 - 1)
      cellTexts.push(lines)
      maxLines = Math.max(maxLines, lines.length)
    })
    const rowH = maxLines * TBL_LINE + TBL_PAD * 2
    if (y + rowH > maxPageY) y = onNewPage()

    doc.setFillColor(255, 255, 255)
    doc.rect(startX, y, tableWidth, rowH, 'F')
    doc.setDrawColor(229, 231, 235)
    doc.setLineWidth(0.15)
    doc.line(startX, y + rowH, startX + tableWidth, y + rowH)

    doc.setTextColor(...CLR.black)
    subFields.forEach((_sf, colIdx) => {
      const cellX = startX + colIdx * colW + TBL_PAD + 1
      let cellY = y + TBL_PAD + TBL_LINE
      for (const line of cellTexts[colIdx]) {
        doc.text(line, cellX, cellY)
        cellY += TBL_LINE
      }
    })

    doc.setDrawColor(229, 231, 235)
    for (let i = 1; i < subFields.length; i++) {
      const lineX = startX + i * colW
      doc.line(lineX, y, lineX, y + rowH)
    }
    y += rowH
  }

  doc.setDrawColor(...CLR.grayMedium)
  doc.setLineWidth(0.2)
  doc.rect(startX, startY, tableWidth, y - startY, 'S')
  return y
}

const MARGIN = 12
const LINE_H = 3.5
const PAGE_W = 210
const PAGE_H = 297
const HDR_H = 18
const FTR_H = 10
const LOGO_SIZE = 11

const CONTACTS = {
  whatsapp: '92 984807804',
  email: 'dpi@japura.com.br',
  instagram: '@japurapneus.br e @oficinaglam.br',
}

function shortId(uuid: string): string {
  const s = String(uuid).trim()
  return s.length >= 8 ? `#${s.slice(0, 8)}` : s ? `#${s}` : '—'
}

function loadImageAsDataUrl(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    try {
      const isSameOrigin = typeof window !== 'undefined' && url.startsWith(window.location.origin)
      if (!isSameOrigin) img.crossOrigin = 'anonymous'
    } catch (_) {}
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth || img.width || 1
        canvas.height = img.naturalHeight || img.height || 1
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('No 2d ctx'))
        ctx.drawImage(img, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      } catch (e) { reject(e) }
    }
    img.onerror = () => reject(new Error('Image load failed'))
    img.src = url
  })
}

function addHeader(doc: jsPDF, logoDataUrl: string | null) {
  doc.setFillColor(...CLR.grayDark)
  doc.rect(0, 0, PAGE_W, HDR_H, 'F')
  const logoX = MARGIN
  const logoY = (HDR_H - LOGO_SIZE) / 2
  if (logoDataUrl) {
    try { doc.addImage(logoDataUrl, 'PNG', logoX, logoY, LOGO_SIZE, LOGO_SIZE) } catch {}
  }
  doc.setTextColor(...CLR.white)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('JAPHub', logoX + (logoDataUrl ? LOGO_SIZE + 3 : 0), HDR_H / 2 + 0.5)
  doc.setFontSize(7)
  doc.setFont('helvetica', 'normal')
  doc.text('Comprovante de submissão', logoX + (logoDataUrl ? LOGO_SIZE + 3 : 0), HDR_H / 2 + 3.5)
}

function addFooter(doc: jsPDF, page: number, total: number, dateStr: string) {
  const y = PAGE_H - 5
  doc.setFontSize(5.5)
  doc.setTextColor(...CLR.grayMedium)
  doc.text(
    `JAPHub · Página ${page} de ${total}  ${CONTACTS.whatsapp} · ${CONTACTS.email} · ${CONTACTS.instagram}`,
    MARGIN, y
  )
  doc.text(dateStr, PAGE_W - MARGIN, y, { align: 'right' })
}

function formatPdfValue(value: any, col: TableColumn): string {
  if (value == null || value === '') return '—'
  if (col.type === 'checkbox' && typeof value === 'boolean') return value ? 'Sim' : 'Não'
  if (col.type === 'checkbox' && Array.isArray(value)) return value.join(', ')
  if (col.type === 'checkbox' && typeof value === 'string') {
    if (value === 'true') return 'Sim'
    if (value === 'false') return 'Não'
    try {
      const arr = JSON.parse(value)
      if (Array.isArray(arr)) return arr.join(', ')
    } catch { /* fallthrough */ }
  }

  if (col.type === 'date' || col.type === 'datetime') {
    try {
      const d = new Date(value)
      if (!isNaN(d.getTime())) return d.toLocaleString('pt-BR')
    } catch {}
  }

  if (col.type === 'geolocation' && typeof value === 'object' && value !== null) {
    if (value.lat != null && value.lng != null)
      return `${Number(value.lat).toFixed(5)}, ${Number(value.lng).toFixed(5)}`
  }

  if (typeof value === 'object') {
    if (value && typeof value === 'object' && 'name' in value) return String(value.name)
    return JSON.stringify(value)
  }

  return String(value)
}

async function resolveFileNames(
  fileIds: string[]
): Promise<Map<string, string>> {
  const names = new Map<string, string>()
  const fetches = fileIds.map(async (fid) => {
    try {
      const meta = await filesApi.getFileMetadata(fid)
      names.set(fid, meta.originalName || meta.filename || fid.slice(0, 12))
    } catch {
      names.set(fid, fid.slice(0, 12) + '...')
    }
  })
  await Promise.allSettled(fetches)
  return names
}

export interface RowPdfOptions {
  row: TableRow
  columns: TableColumn[]
  formTitle: string
  submitter: string
  submitterEmail: string
  submittedAt: any
  status?: string
  logoUrl?: string
}

export async function generateSubmissionPdfFromRow(opts: RowPdfOptions): Promise<void> {
  const { row, columns, formTitle, submitter, submitterEmail, submittedAt, status, logoUrl } = opts

  let logoDataUrl: string | null = null
  if (typeof window !== 'undefined' && logoUrl) {
    try { logoDataUrl = await loadImageAsDataUrl(logoUrl) } catch {}
  }

  const allFileIds: string[] = []
  for (const col of columns) {
    if (col.type === 'file' || col.type === 'image') {
      allFileIds.push(...extractFileIds(row[col.key]))
    }
  }
  const fileNames = allFileIds.length > 0 ? await resolveFileNames(allFileIds) : new Map<string, string>()

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const cL = MARGIN
  const cW = PAGE_W - 2 * MARGIN
  let y = HDR_H + 6

  addHeader(doc, logoDataUrl)

  const createdFormatted = submittedAt
    ? new Date(submittedAt).toLocaleString('pt-BR')
    : new Date().toLocaleString('pt-BR')

  doc.setTextColor(...CLR.grayDark)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(formTitle, cL, y)
  y += LINE_H + 3

  const metaBlock = (label: string, value: string) => {
    doc.setFontSize(6)
    doc.setTextColor(...CLR.grayMedium)
    doc.setFont('helvetica', 'normal')
    doc.text(label, cL, y)
    y += LINE_H
    doc.setFontSize(8)
    doc.setTextColor(...CLR.grayDark)
    doc.text(value, cL, y)
    y += LINE_H + 0.5
  }

  metaBlock('ID', shortId(row.id))
  metaBlock('ENVIADO EM', createdFormatted)
  metaBlock(
    'POR',
    [submitter, submitterEmail].filter(Boolean).join(' · ') || '—'
  )

  if (status && status !== 'pending') {
    const lbl = status === 'approved' ? 'Aprovado' : status === 'rejected' ? 'Rejeitado' : status
    metaBlock('STATUS', lbl)
  }

  y += 2

  doc.setTextColor(...CLR.grayDark)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.text('Respostas', cL, y)
  y += LINE_H + 1.5

  doc.setFont('helvetica', 'normal')
  const maxY = PAGE_H - MARGIN - FTR_H
  const boxPad = 2
  const fieldPad = 1.5
  const accentW = 0.8

  const newPageHandler = () => {
    doc.addPage()
    return MARGIN + 3
  }

  columns.forEach((col, idx) => {
    let rawValue: unknown = row[col.key]
    rawValue = tryParseJsonArray(rawValue)

    const isRepeater = (col.type as string) === 'repeater' || (
      !isFileAttachmentArray(rawValue) && isRepeaterValue(rawValue)
    )

    const num = idx + 1
    const questionLine = `${num}  ${col.label}`

    if (isRepeater && Array.isArray(rawValue) && rawValue.length > 0) {
      const subs = inferSubFields(rawValue as Array<Record<string, any>>)
      const headerH = LINE_H + fieldPad * 2 + boxPad
      if (y + headerH + 10 > maxY) y = newPageHandler()

      const headerTop = y
      doc.setFillColor(255, 255, 255)
      doc.rect(cL, headerTop, cW, headerH, 'F')
      doc.setFillColor(...CLR.accent)
      doc.rect(cL, headerTop, accentW, headerH, 'F')
      doc.setDrawColor(...CLR.grayMedium)
      doc.setLineWidth(0.15)
      doc.rect(cL, headerTop, cW, headerH, 'S')
      y = headerTop + fieldPad + boxPad
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.5)
      doc.setTextColor(...CLR.grayDark)
      doc.text(questionLine, cL + boxPad + accentW, y)
      y += LINE_H + fieldPad + 1

      y = renderRepeaterTable(
        doc, subs, rawValue as Array<Record<string, any>>,
        cL, y, cW, maxY, newPageHandler,
      )
      y += fieldPad + 2
      return
    }

    let displayValue: string
    if ((col.type === 'file' || col.type === 'image') && rawValue) {
      const ids = extractFileIds(rawValue)
      displayValue = ids.length > 0
        ? ids.map((fid) => fileNames.get(fid) || fid.slice(0, 12)).join('\n')
        : '—'
    } else {
      displayValue = formatPdfValue(rawValue, col)
    }

    const valueLines = doc.splitTextToSize(displayValue, cW - boxPad * 2 - accentW)
    const blockH = (1 + valueLines.length) * LINE_H + fieldPad * 2 + boxPad

    if (y + blockH > maxY) y = newPageHandler()

    const blockTop = y
    doc.setFillColor(255, 255, 255)
    doc.rect(cL, blockTop, cW, blockH, 'F')
    doc.setFillColor(...CLR.accent)
    doc.rect(cL, blockTop, accentW, blockH, 'F')
    doc.setDrawColor(...CLR.grayMedium)
    doc.setLineWidth(0.15)
    doc.rect(cL, blockTop, cW, blockH, 'S')

    y = blockTop + fieldPad + boxPad
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(...CLR.grayDark)
    doc.text(questionLine, cL + boxPad + accentW, y)
    y += LINE_H

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(...CLR.black)
    for (const line of valueLines) {
      doc.text(line, cL + boxPad + accentW, y)
      y += LINE_H
    }

    y += fieldPad + 1
  })

  const pageCount = doc.getNumberOfPages()
  const footerDate = submittedAt
    ? new Date(submittedAt).toLocaleDateString('pt-BR')
    : new Date().toLocaleDateString('pt-BR')
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p)
    addFooter(doc, p, pageCount, footerDate)
  }

  const safeTitle = formTitle.replace(/[^a-z0-9-_]/gi, '_').slice(0, 40)
  const shortIdFile = String(row.id).slice(0, 8)
  const filename = `JAPHub_Comprovante_${safeTitle}_${shortIdFile}.pdf`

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
  } catch {
    doc.save(filename)
  }
}
