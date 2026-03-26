/** Base da API (ex.: https://host/api), igual ao fileUploadService */
function getApiBaseURL(): string {
  const envURL = import.meta.env.VITE_API_BASE_URL
  if (envURL) {
    return envURL.endsWith('/api') ? envURL : `${envURL.replace(/\/$/, '')}/api`
  }
  return 'http://localhost:3001/api'
}

/** URL pública da imagem de orientação (campo display_image com imageFileId). */
export function getPublicInstructionImageSrc(formId: string, fieldId: string): string {
  const base = getApiBaseURL()
  return `${base}/public/forms/${formId}/instruction-image/${fieldId}`
}
