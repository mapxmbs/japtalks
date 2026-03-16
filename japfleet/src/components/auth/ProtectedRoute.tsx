import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useCan } from '../../context/PermissionContext';
import { AccessDenied } from '../ui/AccessDenied';

/**
 * Protege a rota pela permissão indicada.
 * Se não tiver permissão, exibe AccessDenied (ou redireciona para /japfleet se preferir).
 */
export function ProtectedRoute({
  permission,
  children,
  fallbackTo = '/japfleet',
}: {
  permission: string;
  children: React.ReactNode;
  /** Rota para onde redirecionar se sem permissão (default: /japfleet). Se 'deny', mostra AccessDenied. */
  fallbackTo?: string;
}) {
  const location = useLocation();
  const { can, loading } = useCan(permission);

  if (loading) {
    return null; // ou um spinner; o layout já pode mostrar loading
  }

  if (!can) {
    if (fallbackTo === 'deny') {
      return (
        <AccessDenied message="Você não tem permissão para acessar esta seção." />
      );
    }
    return <Navigate to={fallbackTo} state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
