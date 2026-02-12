import { Navigate } from 'react-router-dom';
import { getUser } from '@japhub/shared';
import { useModulePermissionsForSidebar } from '../../../hooks/useModulePermissionsForSidebar';
import { LoadingView } from '../../../components/ui/LoadingView';

/**
 * Redireciona para a tela correta do módulo JAPReceive conforme permissão no Sistema Admin:
 * - Administrador do JAPReceive (canAccessJapReceiveAdmin) ou admin global → /japreceive/admin
 * - Cobrador (apenas canAccessJapReceive) → /japreceive/user
 */
export function JapReceiveRedirect() {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const { japfinance, isLoading } = useModulePermissionsForSidebar();

  if (isLoading) return <LoadingView />;
  const canAccess = (japfinance?.canAccessJapReceive ?? false) || (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  if (canAccess) return <Navigate to="/japreceive" replace />;
  return <Navigate to="/" replace />;
}

/** Só renderiza a tela admin se o usuário tiver permissão de administrador do JAPReceive (ou for admin global). */
export function JapReceiveAdminGuard({ children }: { children: React.ReactNode }) {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const { japfinance, isLoading } = useModulePermissionsForSidebar();

  if (isLoading) return <LoadingView />;
  const canAccessAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  if (!canAccessAdmin) return <Navigate to="/japreceive/user" replace />;
  return <>{children}</>;
}

/** Renderiza a tela do cobrador para quem tem acesso ao JAPReceive (cobrador ou admin do módulo). */
export function JapReceiveUserGuard({ children }: { children: React.ReactNode }) {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const { japfinance, isLoading } = useModulePermissionsForSidebar();

  if (isLoading) return <LoadingView />;
  const canAccess = (japfinance?.canAccessJapReceive ?? false) || isAdmin;
  if (!canAccess) return <Navigate to="/japreceive" replace />;
  return <>{children}</>;
}

/** Só permite ver tela de outro cobrador (view as) para admin ou canAccessJapReceiveAdmin. */
export function JapReceiveViewAsGuard({ children }: { children: React.ReactNode }) {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const { japfinance, isLoading } = useModulePermissionsForSidebar();

  if (isLoading) return <LoadingView />;
  const canViewAs = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  if (!canViewAs) return <Navigate to="/japreceive/user" replace />;
  return <>{children}</>;
}
