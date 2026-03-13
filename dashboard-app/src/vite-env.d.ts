/// <reference types="vite/client" />

declare module '*.svg?url' {
  const src: string
  export default src
}

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_GOOGLE_CLIENT_ID: string
  readonly VITE_GOOGLE_REDIRECT_URI: string
  readonly VITE_ENVIRONMENT: string
  readonly VITE_BACKEND_SIMPLE: string
  /** Se "true", não redireciona para login; usa usuário mock para editar design sem backend */
  readonly VITE_DEV_DESIGN_MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Declaração global para Google Identity Services
declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: any) => void
          prompt: () => void
          disableAutoSelect: () => void
        }
      }
    }
  }
}

export {}

