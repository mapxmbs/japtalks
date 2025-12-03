import { FormSubmission } from '../types/form'

/**
 * Mapeia o ID de um campo para seu label legível
 * @param fieldId - O ID do campo (ex: "Field 1760033452344 Pa5ueum6n")
 * @param form - O objeto form contendo o formSchema
 * @returns O label do campo ou o ID formatado se não encontrar o campo
 */
export function getFieldLabel(fieldId: string, form?: FormSubmission['form']): string {
  // Se não tem form ou formSchema, tenta formatar o fieldId
  if (!form?.formSchema?.fields || form.formSchema.fields.length === 0) {
    return formatFieldId(fieldId)
  }

  // Procurar o campo pelo ID no formSchema
  const field = form.formSchema.fields.find(f => f.id === fieldId)
  
  // Se encontrou o campo, retornar o label
  if (field?.label) {
    return field.label
  }

  // Se não encontrou, tentar formatar o ID
  return formatFieldId(fieldId)
}

/**
 * Formata um field ID para ser mais legível
 * Remove "Field", números e IDs estranhos, e formata o texto
 */
function formatFieldId(fieldId: string, index?: number): string {
  // Se começar com "Field" seguido de espaço ou underscore e depois caracteres aleatórios,
  // é um ID técnico gerado automaticamente - retornar texto com índice
  if (/^field[\s_]+\d+[\s_]+[A-Za-z0-9_]+$/i.test(fieldId)) {
    const fieldNumber = index !== undefined ? index + 1 : ''
    return `Campo ${fieldNumber || 'sem label'}`
  }
  
  // Tentar limpar o ID
  const cleaned = fieldId
    .replace(/^field[\s_]+/i, '') // Remove "field" do início
    .replace(/\d+/g, '') // Remove números
    .replace(/_+/g, ' ') // Substitui underscores por espaços
    .replace(/\s+/g, ' ') // Remove espaços múltiplos
    .trim() // Remove espaços nas bordas
  
  // Se ficou muito curto ou só tem caracteres aleatórios, retornar padrão com índice
  if (cleaned.length < 3 || /^[A-Za-z]{1,10}$/.test(cleaned)) {
    const fieldNumber = index !== undefined ? index + 1 : ''
    return `Campo ${fieldNumber || 'sem label'}`
  }
  
  // Capitalizar primeira letra de cada palavra
  return cleaned.replace(/\b\w/g, l => l.toUpperCase()) || `Campo ${index !== undefined ? index + 1 : 'sem label'}`
}

/**
 * Mapeia todos os campos de submissionData para um objeto com labels legíveis
 * @param submissionData - Os dados da submissão
 * @param form - O objeto form contendo o formSchema
 * @returns Objeto com os dados mapeados para labels legíveis
 */
export function mapSubmissionDataToLabels(
  submissionData: Record<string, any>,
  form?: FormSubmission['form']
): Array<{ label: string; value: any; fieldId: string }> {
  return Object.entries(submissionData).map(([fieldId, value], index) => {
    let label = getFieldLabel(fieldId, form)
    
    // Se o label é genérico "Campo sem nome", tentar adicionar número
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

