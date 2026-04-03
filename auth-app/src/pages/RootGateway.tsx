import { useLayoutEffect } from 'react'
import { Navigate, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { TransitionOverlay } from '../components/layout/TransitionOverlay'

/**
 * Consome `?auth=` na raiz (ex.: redirect incorreto para / em vez de /admin/).
 * Evita perder o token e melhora o fluxo no proxy 5175.
 */
function ConsumeAuthFromQuery({ authParam }: { authParam: string }) {
  const navigate = useNavigate()
  const location = useLocation()

  useLayoutEffect(() => {
    let token: string | null = null
    let user: string | null = null
    let refreshToken: string | null = null
    try {
      const decoded = decodeURIComponent(authParam)
      if (/^[A-Za-z0-9+/=]+$/.test(decoded) && decoded.length > 50) {
        const payload = JSON.parse(decodeURIComponent(escape(atob(decoded))))
        token = payload.token ?? null
        user =
          typeof payload.user === 'string'
            ? payload.user
            : payload.user
              ? JSON.stringify(payload.user)
              : null
        refreshToken = payload.refreshToken ?? null
      }
      if (token && user) {
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_user', user)
        if (refreshToken) {
          localStorage.setItem('japhub_refresh_token', refreshToken)
        }
        window.history.replaceState({}, document.title, window.location.pathname)
        // SSO para sub-apps: manter rota (ex.: /japdaily/) para o proxy Vite 5175 repassar ao app correto
        const path = location.pathname || ''
        if (path.startsWith('/japdaily')) {
          window.location.replace(`${window.location.origin}${path}`)
          return
        }
        navigate('/apps', { replace: true })
        return
      }
    } catch {
      /* fallthrough */
    }
    navigate('/login', { replace: true })
  }, [authParam, navigate, location.pathname])

  return <TransitionOverlay />
}

export function RootGateway() {
  const [searchParams] = useSearchParams()
  const authParam = searchParams.get('auth')
  const hasSession =
    !!localStorage.getItem('japhub_token') && !!localStorage.getItem('japhub_user')

  if (authParam) {
    return <ConsumeAuthFromQuery authParam={authParam} />
  }

  return <Navigate to={hasSession ? '/apps' : '/login'} replace />
}
