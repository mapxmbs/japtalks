import { jsPDF } from 'jspdf'
import type { TableColumn, TableRow } from '@japhub/shared'
import { extractFileIds } from './fieldMapping'
import { filesApi } from '../services/filesApi'

const CLR = {
  black: [0, 0, 0] as [number, number, number],
  dark: [32, 33, 33] as [number, number, number],
  gray: [120, 120, 120] as [number, number, number],
  border: [200, 200, 200] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
}

const M = 10
const LH = 3.6
const PW = 210
const PH = 297
const HDR_H = 16
const FTR_H = 8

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
  doc.setFillColor(...CLR.dark)
  doc.rect(0, 0, PW, HDR_H, 'F')
  const logoSize = 10
  const logoX = M
  const logoY = (HDR_H - logoSize) / 2
  if (logoDataUrl) {
    try { doc.addImage(logoDataUrl, 'PNG', logoX, logoY, logoSize, logoSize) } catch {}
  }
  doc.setTextColor(...CLR.white)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  const textX = logoX + (logoDataUrl ? logoSize + 3 : 0)
  doc.text('JAPHub', textX, HDR_H / 2 + 1)
  doc.setFontSize(7)
  doc.setFont('helvetica', 'normal')
  doc.text('Comprovante de submissão', textX + doc.getTextWidth('JAPHub') + 3, HDR_H / 2 + 1)
}

function addFooter(doc: jsPDF, page: number, total: number, dateStr: string) {
  const y = PH - 4
  doc.setFontSize(5.5)
  doc.setTextColor(...CLR.gray)
  doc.text(
    `JAPHub · Pág. ${page}/${total} · ${CONTACTS.whatsapp} · ${CONTACTS.email}`,
    M, y
  )
  doc.text(dateStr, PW - M, y, { align: 'right' })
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
  const cL = M
  const cW = PW - 2 * M
  let y = HDR_H + 5

  addHeader(doc, logoDataUrl)

  const createdFormatted = submittedAt
    ? new Date(submittedAt).toLocaleString('pt-BR')
    : new Date().toLocaleString('pt-BR')

  doc.setTextColor(...CLR.dark)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(formTitle, cL, y)
  y += 5

  doc.setFontSize(7)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...CLR.gray)
  const metaParts = [
    shortId(row.id),
    createdFormatted,
    [submitter, submitterEmail].filter(Boolean).join(' · ') || '—',
  ]
  if (status && status !== 'pending') {
    const lbl = status === 'approved' ? 'Aprovado' : status === 'rejected' ? 'Rejeitado' : status
    metaParts.push(`Status: ${lbl}`)
  }
  doc.text(metaParts.join('  ·  '), cL, y)
  y += 5

  doc.setDrawColor(...CLR.border)
  doc.setLineWidth(0.3)
  doc.line(cL, y, cL + cW, y)
  y += 4

  const maxY = PH - M - FTR_H
  const fieldW = cW

  columns.forEach((col, idx) => {
    const value = row[col.key]

    let displayValue: string
    if ((col.type === 'file' || col.type === 'image') && value) {
      const ids = extractFileIds(value)
      displayValue = ids.length > 0
        ? ids.map((fid) => fileNames.get(fid) || fid.slice(0, 12)).join(', ')
        : '—'
    } else {
      displayValue = formatPdfValue(value, col)
    }

    const labelText = `${idx + 1}. ${col.label}`
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    const labelW = doc.getTextWidth(labelText) + 2

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    const valueLines = doc.splitTextToSize(displayValue, fieldW - labelW > 60 ? fieldW : fieldW)

    const isInline = valueLines.length === 1 && labelW + doc.getTextWidth(valueLines[0]) + 4 < fieldW
    const blockH = isInline ? LH + 2 : LH + valueLines.length * LH + 2

    if (y + blockH > maxY) {
      doc.addPage()
      y = M + 2
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    doc.setTextColor(...CLR.dark)
    doc.text(labelText, cL, y)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...CLR.black)

    if (isInline) {
      doc.text(valueLines[0], cL + labelW + 1, y)
      y += LH + 1.5
    } else {
      y += LH
      for (const line of valueLines) {
        doc.text(line, cL + 4, y)
        y += LH
      }
      y += 1.5
    }

    doc.setDrawColor(...CLR.border)
    doc.setLineWidth(0.1)
    doc.line(cL, y, cL + fieldW, y)
    y += 2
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
