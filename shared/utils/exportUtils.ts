import ExcelJS from 'exceljs'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface Column {
  id: string
  label: string
  key: string
  type?: string
  visible?: boolean
}

interface TableData {
  id: string
  [key: string]: any
}

/**
 * Formata um valor para exibição
 */
const formatValue = (value: any, type?: string): string => {
  if (value === null || value === undefined) return ''

  if (type === 'date' && value) {
    try {
      return new Date(value).toLocaleString('pt-BR')
    } catch {
      return String(value)
    }
  }

  if (type === 'status') {
    const statusMap: Record<string, string> = {
      pending: 'Pendente',
      approved: 'Aprovado',
      rejected: 'Rejeitado',
    }
    return statusMap[String(value).toLowerCase()] || String(value)
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

/**
 * Obtém o valor de um campo aninhado
 */
const getNestedValue = (obj: any, path: string): any => {
  return path.split('.').reduce((current, key) => current?.[key], obj)
}

/**
 * Prepara os dados para exportação
 */
const prepareExportData = (data: TableData[], columns: Column[]) => {
  const visibleColumns = columns.filter((col) => col.visible !== false)

  const headers = visibleColumns.map((col) => col.label)

  const rows = data.map((row) => {
    return visibleColumns.map((col) => {
      const value = getNestedValue(row, col.key)
      return formatValue(value, col.type)
    })
  })

  return { headers, rows, visibleColumns }
}

/**
 * Exporta dados para Excel (.xlsx)
 */
export const exportToExcel = async (
  data: TableData[],
  columns: Column[],
  filename: string = 'export'
): Promise<void> => {
  const { headers, rows } = prepareExportData(data, columns)

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'JapHub'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Dados', {
    views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }],
  })

  sheet.addRow(headers)
  rows.forEach((r) => sheet.addRow(r))

  const headerRow = sheet.getRow(1)
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2563EB' },
  }
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' }

  headers.forEach((header, i) => {
    const colIndex = i + 1
    const maxLength = Math.max(
      header.length,
      ...rows.map((row) => String(row[i] ?? '').length)
    )
    sheet.getColumn(colIndex).width = Math.min(maxLength + 2, 50)
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${filename}.xlsx`
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Exporta dados para CSV
 */
export const exportToCSV = (
  data: TableData[],
  columns: Column[],
  filename: string = 'export'
) => {
  const { headers, rows } = prepareExportData(data, columns)

  const csvContent = [
    headers.join(';'),
    ...rows.map((row) =>
      row
        .map((cell) => {
          const cellStr = String(cell || '')
          if (
            cellStr.includes(';') ||
            cellStr.includes('"') ||
            cellStr.includes('\n')
          ) {
            return `"${cellStr.replace(/"/g, '""')}"`
          }
          return cellStr
        })
        .join(';')
    ),
  ].join('\n')

  const blob = new Blob(['\ufeff' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  })

  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${filename}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Exporta dados para PDF
 */
export const exportToPDF = (
  data: TableData[],
  columns: Column[],
  filename: string = 'export',
  title?: string
) => {
  const { headers, rows } = prepareExportData(data, columns)

  const orientation = headers.length > 6 ? 'landscape' : 'portrait'
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' })

  if (title) {
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text(title, 14, 15)
  }

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, title ? 22 : 15)
  doc.text(`Total de registros: ${data.length}`, 14, title ? 27 : 20)

  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: title ? 32 : 25,
    styles: {
      fontSize: 8,
      cellPadding: 2,
      overflow: 'linebreak',
      cellWidth: 'wrap',
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages()
      doc.setFontSize(8)
      doc.setTextColor(128)
      doc.text(
        `Página ${data.pageNumber} de ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      )
    },
  })

  doc.save(`${filename}.pdf`)
}

/**
 * Exporta dados para JSON
 */
export const exportToJSON = (
  data: TableData[],
  columns: Column[],
  filename: string = 'export'
) => {
  const visibleColumns = columns.filter((col) => col.visible !== false)

  const exportDataRows = data.map((row) => {
    const filteredRow: Record<string, any> = {}
    visibleColumns.forEach((col) => {
      const value = getNestedValue(row, col.key)
      filteredRow[col.label] = value
    })
    return filteredRow
  })

  const jsonContent = JSON.stringify(exportDataRows, null, 2)
  const blob = new Blob([jsonContent], { type: 'application/json' })

  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${filename}.json`
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Função principal de exportação
 */
export const exportData = async (
  data: TableData[],
  columns: Column[],
  format: 'excel' | 'csv' | 'pdf' | 'json',
  filename: string = 'export',
  title?: string
): Promise<void> => {
  if (!data || data.length === 0) {
    throw new Error('Não há dados para exportar')
  }

  if (!columns || columns.length === 0) {
    throw new Error('Nenhuma coluna configurada para exportação')
  }

  const cleanFilename = filename
    .replace(/[^a-z0-9_\-]/gi, '_')
    .replace(/_+/g, '_')

  const timestamp = new Date().toISOString().split('T')[0]
  const finalFilename = `${cleanFilename}_${timestamp}`

  switch (format) {
    case 'excel':
      await exportToExcel(data, columns, finalFilename)
      break
    case 'csv':
      exportToCSV(data, columns, finalFilename)
      break
    case 'pdf':
      exportToPDF(data, columns, finalFilename, title)
      break
    case 'json':
      exportToJSON(data, columns, finalFilename)
      break
    default:
      throw new Error(`Formato de exportação não suportado: ${format}`)
  }
}
