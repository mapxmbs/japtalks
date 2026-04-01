import { FormSubmission } from '../types/form'

export interface MappedField {
  fieldId: string
  label: string
  value: any
  fieldType: string
}

/**
 * Mapeia o ID de um campo para seu label legível
 */
export function getFieldLabel(fieldId: string, form?: FormSubmission['form']): string {
  if (!form?.formSchema?.fields || form.formSchema.fields.length === 0) {
    return formatFieldId(fieldId)
  }

  const field = form.formSchema.fields.find(f => f.id === fieldId)
  if (field?.label) return field.label

  return formatFieldId(fieldId)
}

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
 * Retorna campos na ordem do formSchema.fields, depois chaves extras de submissionData.
 * Cada item inclui fieldType para que o renderer saiba como exibir (ex.: 'file').
 */
export function mapSubmissionDataToLabels(
  submissionData: Record<string, any>,
  form?: FormSubmission['form']
): MappedField[] {
  const result: MappedField[] = []
  const handledIds = new Set<string>()

  const schemaFields = form?.formSchema?.fields ?? []

  for (const field of schemaFields) {
    const value = submissionData[field.id]
    handledIds.add(field.id)

    if (value === undefined || value === null || value === '') continue

    result.push({
      fieldId: field.id,
      label: field.label || formatFieldId(field.id),
      value,
      fieldType: field.type || 'text',
    })
  }

  // Chaves extras presentes em submissionData mas não no schema
  for (const [fieldId, value] of Object.entries(submissionData)) {
    if (handledIds.has(fieldId)) continue
    if (value === undefined || value === null || value === '') continue

    result.push({
      fieldId,
      label: formatFieldId(fieldId, result.length),
      value,
      fieldType: 'text',
    })
  }

  return result
}

/**
 * Extrai IDs de arquivo de um valor de campo file.
 * Suporta string (ID direto), { id: string }, ou array dos anteriores.
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function extractFileIds(value: any): string[] {
  if (!value) return []

  if (typeof value === 'string') {
    if (UUID_REGEX.test(value)) return [value]
    return []
  }

  if (typeof value === 'object' && !Array.isArray(value) && value.id) {
    return [value.id]
  }

  if (Array.isArray(value)) {
    return value.flatMap(v => extractFileIds(v))
  }

  return []
}

/**
 * Conta quantos campos file existem em uma submissão.
 */
export function countFileFields(
  submissionData: Record<string, any>,
  form?: FormSubmission['form']
): number {
  const schemaFields = form?.formSchema?.fields ?? []
  let count = 0
  for (const field of schemaFields) {
    if (field.type === 'file' && submissionData[field.id]) {
      count += extractFileIds(submissionData[field.id]).length
    }
  }
  return count
}
