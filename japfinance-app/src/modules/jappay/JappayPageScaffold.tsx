import { type ReactNode } from 'react';
import clsx from 'clsx';
import { jappayPageRoot } from './jappayUi';

export type JappayPageScaffoldProps = {
  /** PageToolbar */
  toolbar: ReactNode;
  /** AdvancedFilters (pode renderizar vazio quando fechado) */
  filters?: ReactNode;
  /** Aviso de permissão / contexto */
  notice?: ReactNode;
  /** Grelha de MetricCard ou stat tiles — envolver em `<section className={jappayMetricGrid3}>` no pai */
  metrics?: ReactNode;
  /** Texto ou controles entre métricas e lista (ex.: compliance “Mostrando apenas…”) */
  afterMetrics?: ReactNode;
  /** Ordenação, chips, filtros secundários */
  secondaryBar?: ReactNode;
  /**
   * Lista principal: envolver em `jappayListBlock` quando houver banner + cards + paginação.
   * Estados vazios, skeletons e modais ficam fora ou dentro conforme a página.
   */
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/**
 * Estrutura única das telas JAPPay (toolbar → filtros → avisos → métricas → lista).
 * Garante a mesma ordem e `space-y-5` entre blocos de topo.
 */
export function JappayPageScaffold({
  toolbar,
  filters,
  notice,
  metrics,
  afterMetrics,
  secondaryBar,
  children,
  footer,
  className,
}: JappayPageScaffoldProps) {
  return (
    <div className={clsx(jappayPageRoot, className)}>
      {toolbar}
      {filters}
      {notice}
      {metrics != null && <div className="min-w-0">{metrics}</div>}
      {afterMetrics}
      {secondaryBar}
      {children}
      {footer}
    </div>
  );
}
