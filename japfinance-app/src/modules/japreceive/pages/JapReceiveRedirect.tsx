import { Navigate } from 'react-router-dom';
import { getUser } from '@japhub/shared';
import { useModulePermissionsForSidebar } from '../../../hooks/useModulePermissionsForSidebar';
import { LoadingView } from '../../../components/ui/LoadingView';

/** Só permite ver tela de outro cobrador (view as) para admin ou canAccessJapReceiveAdmin. */
export function JapReceiveViewAsGuard({ children }: { children: React.ReactNode }) {
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const { japreceive, isLoading } = useModulePermissionsForSidebar();

  if (isLoading) return <LoadingView />;
  const canViewAs = (japreceive?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  if (!canViewAs) return <Navigate to="/japreceive" replace />;
  return <>{children}</>;
}
