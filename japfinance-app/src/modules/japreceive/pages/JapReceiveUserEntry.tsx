import { Navigate } from 'react-router-dom';
import { getUser } from '@japhub/shared';
import { useModulePermissionsForSidebar } from '../../../hooks/useModulePermissionsForSidebar';
import { LoadingView } from '../../../components/ui/LoadingView';
import { JapReceiveUserSelectorPage } from './JapReceiveUserSelectorPage';

/**
 * Ponto de entrada para "Área do usuário":
 * - Cobrador (só canAccessJapReceive): redireciona direto para a própria tela (/japreceive/user/me).
 * - Admin (ou quem tem canAccessJapReceiveAdmin): abre o painel de seleção de cobrador.
 */
export function JapReceiveUserEntry() {
  const { japfinance, isLoading } = useModulePermissionsForSidebar();
  const user = getUser();
  const isAdmin = user?.role === 'admin';
  const canAccessAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
  const canAccessUser = (japfinance?.canAccessJapReceive ?? false) || isAdmin;

  if (isLoading) return <LoadingView />;
  if (!canAccessUser) return <Navigate to="/japreceive" replace />;

  if (canAccessAdmin) {
    return <JapReceiveUserSelectorPage />;
  }
  return <Navigate to="/japreceive/user/me" replace />;
}
