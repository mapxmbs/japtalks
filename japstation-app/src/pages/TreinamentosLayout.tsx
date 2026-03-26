import { Outlet } from 'react-router-dom';

/** Rotas filhas trazem a barra unificada (abas + filtros) via PageToolbar.leadingSlot */
export function TreinamentosLayout() {
  return <Outlet />;
}
