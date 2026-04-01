import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { redirectTo, DesignTokens } from '@japhub/shared';
import { useAuth } from '../../contexts/AuthContext';
import { TransitionOverlay } from '../layout/TransitionOverlay';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
}) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      redirectTo.loginWithRedirect(window.location.href);
    }
  }, [isAuthenticated, isLoading, location.key]);

  if (isLoading) {
    return <TransitionOverlay />;
  }

  if (!isAuthenticated) {
    return <TransitionOverlay />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🚫</div>
          <h1 className={`${DesignTokens.typography.pageTitle} mb-2`}>
            Acesso Negado
          </h1>
          <p className="text-zinc-600 mb-4">
            Você não tem permissão para acessar esta página.
          </p>
          <button
            onClick={() => window.history.back()}
            className={DesignTokens.japhub.button.primary}
            title="Voltar"
            aria-label="Voltar"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
