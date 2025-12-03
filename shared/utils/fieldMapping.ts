interface FormField {
  id: string
  label: string
  [key: string]: any
}

interface Form {
  formSchema?: {
    fields: FormField[]
  }
  [key: string]: any
}

/**
 * Mapeia o ID de um campo para seu label legível
 */
export function getFieldLabel(fieldId: string, form?: Form): string {
  if (!form?.formSchema?.fields || form.formSchema.fields.length === 0) {
    return formatFieldId(fieldId)
  }

  const field = form.formSchema.fields.find((f: FormField) => f.id === fieldId)
  
  if (field?.label) {
    return field.label
  }

  return formatFieldId(fieldId)
}

/**
 * Formata um field ID para ser mais legível
 */
function formatFieldId(fieldId: string, index?: number): string {
  if (/^field[\s_]+\d+[\s_]+[A-Za-z0-9_]+$/i.test(fieldId)) {
    const fieldNumber = index !== undefined ? index + 1 : ''
    return `Campo ${fieldNumber || 'sem label'}`
  }
  
  const cleaned = fieldId
    .replace(/^field[\s_]+/i, '')
    .replace(/\d+/g, '')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  
  if (cleaned.length < 3 || /^[A-Za-z]{1,10}$/.test(cleaned)) {
    const fieldNumber = index !== undefined ? index + 1 : ''
    return `Campo ${fieldNumber || 'sem label'}`
  }
  
  return cleaned.replace(/\b\w/g, l => l.toUpperCase()) || `Campo ${index !== undefined ? index + 1 : 'sem label'}`
}

/**
 * Mapeia todos os campos de submissionData para um objeto com labels legíveis
 */
export function mapSubmissionDataToLabels(
  submissionData: Record<string, any>,
  form?: Form
): Array<{ label: string; value: any; fieldId: string }> {
  return Object.entries(submissionData).map(([fieldId, value], index) => {
    let label = getFieldLabel(fieldId, form)
    
    if (label === 'Campo sem nome' || label === 'Campo sem label') {
      label = `Campo ${index + 1}`
    }
    
    return {
      fieldId,
      label,
      value
    }
  })
}

