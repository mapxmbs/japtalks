/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_AUTH_URL?: string
  readonly VITE_FRONTEND_URL?: string
  readonly VITE_DASHBOARD_URL?: string
  readonly VITE_SUBMISSION_URL?: string
  readonly VITE_ENVIRONMENT?: string
  readonly VITE_GOOGLE_CLIENT_ID?: string
  [key: string]: string | undefined
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

