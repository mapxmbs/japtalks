import { getSubmissionApiBaseURL } from './apiBaseUrl'

/** URL pública da imagem de orientação (campo display_image com imageFileId). */
export function getPublicInstructionImageSrc(formId: string, fieldId: string): string {
  const base = getSubmissionApiBaseURL()
  return `${base}/public/forms/${formId}/instruction-image/${fieldId}`
}
