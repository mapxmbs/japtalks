/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_AUTH_URL?: string
  readonly VITE_FRONTEND_URL?: string
  readonly VITE_DASHBOARD_URL?: string
  readonly VITE_SUBMISSION_URL?: string
  readonly VITE_JAPFINANCE_URL?: string
  /** Opcional: URL base da API do JAPReceive quando em serviço separado */
  readonly VITE_JAPRECEIVE_API_URL?: string
  readonly VITE_GOOGLE_CLIENT_ID?: string
  readonly VITE_ENVIRONMENT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

