import { Navigate } from 'react-router-dom';
import { getUser } from '@japhub/shared';

/**
 * Redireciona para a tela correta do módulo JAPReceive conforme o perfil:
 * - admin → /japreceive/admin
 * - usuário normal → /japreceive/user
 */
export function JapReceiveRedirect() {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  return <Navigate to={isAdmin ? '/japreceive/admin' : '/japreceive/user'} replace />;
}

/** Só renderiza a tela admin se o usuário for admin; senão redireciona para a tela do usuário. */
export function JapReceiveAdminGuard({ children }: { children: React.ReactNode }) {
  const user = getUser();
  if (user?.role !== 'admin') return <Navigate to="/japreceive/user" replace />;
  return <>{children}</>;
}

/** Só renderiza a tela do usuário se não for admin; senão redireciona para a tela admin. */
export function JapReceiveUserGuard({ children }: { children: React.ReactNode }) {
  const user = getUser();
  if (user?.role === 'admin') return <Navigate to="/japreceive/admin" replace />;
  return <>{children}</>;
}
