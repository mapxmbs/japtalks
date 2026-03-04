import * as XLSX from 'xlsx'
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
  
  if ((type === 'date' || type === 'datetime') && value) {
    try {
      const d = new Date(value)
      if (type === 'datetime') return d.toLocaleString('pt-BR')
      return d.toLocaleDateString('pt-BR')
    } catch {
      return String(value)
    }
  }

  if (type === 'time' && value) {
    return String(value)
  }

  if (type === 'geolocation' && value) {
    if (typeof value === 'object' && value !== null && (value.lat != null || value.lng != null)) {
      return `${Number(value.lat).toFixed(5)}, ${Number(value.lng).toFixed(5)}`
    }
    return String(value)
  }
  
  if (type === 'status') {
    const statusMap: Record<string, string> = {
      pending: 'Pendente',
      approved: 'Aprovado',
      rejected: 'Rejeitado'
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
  const visibleColumns = columns.filter(col => col.visible !== false)
  
  const headers = visibleColumns.map(col => col.label)
  
  const rows = data.map(row => {
    return visibleColumns.map(col => {
      const value = getNestedValue(row, col.key)
      return formatValue(value, col.type)
    })
  })
  
  return { headers, rows, visibleColumns }
}

/**
 * Exporta dados para Excel (.xlsx)
 */
export const exportToExcel = (
  data: TableData[], 
  columns: Column[], 
  filename: string = 'export'
) => {
  const { headers, rows } = prepareExportData(data, columns)
  
  // Criar worksheet com headers e dados
  const wsData = [headers, ...rows]
  const ws = XLSX.utils.aoa_to_sheet(wsData)
  
  // Ajustar largura das colunas
  const colWidths = headers.map((header, i) => {
    const maxLength = Math.max(
      header.length,
      ...rows.map(row => String(row[i] || '').length)
    )
    return { wch: Math.min(maxLength + 2, 50) }
  })
  ws['!cols'] = colWidths
  
  // Estilizar header (primeira linha)
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
  for (let col = range.s.c; col <= range.e.c; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col })
    if (ws[cellAddress]) {
      ws[cellAddress].s = {
        font: { bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "2563EB" } },
        alignment: { horizontal: "center", vertical: "center" }
      }
    }
  }
  
  // Criar workbook e adicionar worksheet
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Dados')
  
  // Adicionar metadados
  wb.Props = {
    Title: filename,
    Subject: 'Exportação de Dados',
    Author: 'JapHub',
    CreatedDate: new Date()
  }
  
  // Salvar arquivo
  XLSX.writeFile(wb, `${filename}.xlsx`)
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
  
  // Criar CSV com separador de ponto e vírgula (padrão Excel Brasil)
  const csvContent = [
    headers.join(';'),
    ...rows.map(row => 
      row.map(cell => {
        // Escapar células que contêm ponto e vírgula, aspas ou quebras de linha
        const cellStr = String(cell || '')
        if (cellStr.includes(';') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`
        }
        return cellStr
      }).join(';')
    )
  ].join('\n')
  
  // Adicionar BOM para UTF-8 (necessário para Excel reconhecer acentuação)
  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
  
  // Download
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
  
  // Criar documento PDF em orientação landscape se houver muitas colunas
  const orientation = headers.length > 6 ? 'landscape' : 'portrait'
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' })
  
  // Título
  if (title) {
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text(title, 14, 15)
  }
  
  // Informações adicionais
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, title ? 22 : 15)
  doc.text(`Total de registros: ${data.length}`, 14, title ? 27 : 20)
  
  // Tabela
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: title ? 32 : 25,
    styles: {
      fontSize: 8,
      cellPadding: 2,
      overflow: 'linebreak',
      cellWidth: 'wrap'
    },
    headStyles: {
      fillColor: [37, 99, 235], // Azul
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center'
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250] // Cinza claro
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      // Rodapé com número de página
      const pageCount = doc.getNumberOfPages()
      doc.setFontSize(8)
      doc.setTextColor(128)
      doc.text(
        `Página ${data.pageNumber} de ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      )
    }
  })
  
  // Salvar PDF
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
  const visibleColumns = columns.filter(col => col.visible !== false)
  
  // Criar objeto com apenas as colunas visíveis
  const exportData = data.map(row => {
    const filteredRow: Record<string, any> = {}
    visibleColumns.forEach(col => {
      const value = getNestedValue(row, col.key)
      filteredRow[col.label] = value
    })
    return filteredRow
  })
  
  const jsonContent = JSON.stringify(exportData, null, 2)
  const blob = new Blob([jsonContent], { type: 'application/json' })
  
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${filename}.json`
  link.click()
  URL.revokeObjectURL(link.href)
}

/**
 * Função principal de exportação com menu de seleção de formato
 */
export const exportData = (
  data: TableData[],
  columns: Column[],
  format: 'excel' | 'csv' | 'pdf' | 'json',
  filename: string = 'export',
  title?: string
) => {
  // Validação
  if (!data || data.length === 0) {
    throw new Error('Não há dados para exportar')
  }
  
  if (!columns || columns.length === 0) {
    throw new Error('Nenhuma coluna configurada para exportação')
  }
  
  // Limpar nome do arquivo
  const cleanFilename = filename
    .replace(/[^a-z0-9_\-]/gi, '_')
    .replace(/_+/g, '_')
  
  // Adicionar timestamp
  const timestamp = new Date().toISOString().split('T')[0]
  const finalFilename = `${cleanFilename}_${timestamp}`
  
  // Executar exportação
  switch (format) {
    case 'excel':
      exportToExcel(data, columns, finalFilename)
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

