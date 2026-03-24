import React from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { redirectTo } from '@japhub/shared';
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
  useLocation();

  if (isLoading) {
    return <TransitionOverlay />;
  }

  if (!isAuthenticated) {
    redirectTo.loginWithRedirect(window.location.href);
    return <TransitionOverlay />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Acesso Negado
          </h1>
          <p className="text-gray-600 mb-4">
            Você não tem permissão para acessar esta página.
          </p>
          <button
            onClick={() => window.history.back()}
            className="btn btn-primary inline-flex items-center justify-center p-2.5 rounded-lg"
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
