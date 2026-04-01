import React, { useMemo } from 'react';
import { X, CheckSquare, FolderKanban, Layers, Calendar } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { DesignTokens } from '@/constants/designTokens';
import { formatDateBR } from '@/utils/formatDate';
import clsx from 'clsx';
import type { DashboardMarco } from '@/services/inicio.service';

interface EntregaItem {
  id: string;
  tipo: 'tarefa' | 'projeto' | 'modulo';
  titulo: string;
  projeto?: string;
  prazo: string;
  responsavel?: string;
}

interface ModalProximasEntregasProps {
  open: boolean;
  onClose: () => void;
  /** Marcos vindos do GET /dashboard (próximos 14 dias); sem dados fictícios */
  marcos?: DashboardMarco[];
}

export function ModalProximasEntregas({ open, onClose, marcos = [] }: ModalProximasEntregasProps) {
  const entregas = useMemo<EntregaItem[]>(() => {
    if (!open) return [];
    return marcos
      .filter((m) => m.dataFim)
      .map((m) => {
        const raw = m.dataFim!;
        const prazo = raw.includes('T') ? raw.split('T')[0] : raw;
        return {
          id: m.id,
          tipo: 'modulo' as const,
          titulo: m.nome,
          projeto: m.projeto?.nome ?? m.projetoId,
          prazo,
        };
      })
      .sort((a, b) => new Date(a.prazo).getTime() - new Date(b.prazo).getTime());
  }, [open, marcos]);

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'tarefa':
        return <CheckSquare className="w-5 h-5" />;
      case 'projeto':
        return <FolderKanban className="w-5 h-5" />;
      case 'modulo':
        return <Layers className="w-5 h-5" />;
      default:
        return null;
    }
  };

  const getTipoLabel = (tipo: string) => {
    switch (tipo) {
      case 'tarefa':
        return 'Tarefa';
      case 'projeto':
        return 'Projeto';
      case 'modulo':
        return 'Marco';
      default:
        return '';
    }
  };

  const getTipoColor = (tipo: string) => {
    switch (tipo) {
      case 'tarefa':
        return 'text-violet-600 bg-violet-50';
      case 'projeto':
        return 'text-blue-600 bg-blue-50';
      case 'modulo':
        return 'text-emerald-600 bg-emerald-50';
      default:
        return 'text-zinc-600 bg-zinc-50';
    }
  };

  const hoje = new Date();
  const mesAtual = hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <Modal open={open} onClose={onClose}>
      <div className={clsx('flex items-center justify-between pb-3 mb-4')}>
        <div>
          <h2 className={DesignTokens.typography.modalTitle}>Próximas Entregas</h2>
          <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-0.5')}>
            Marcos do painel (próx. 14 dias) · {mesAtual.charAt(0).toUpperCase() + mesAtual.slice(1)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={clsx(DesignTokens.button.icon, 'outline-none focus:outline-none focus-visible:outline-none')}
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className={DesignTokens.modal.body}>
        {entregas.length === 0 ? (
          <div className={clsx('flex flex-col items-center justify-center py-12 text-center')}>
            <Calendar className={clsx('w-12 h-12', DesignTokens.text.muted, 'mb-3')} />
            <p className={clsx(DesignTokens.typography.sectionTitle, 'mb-2')}>
              Nenhum marco com prazo neste período
            </p>
            <p className={clsx(DesignTokens.typography.bodySecondary, 'max-w-md')}>
              O painel lista marcos com data de fim entre hoje e os próximos 14 dias.
            </p>
          </div>
        ) : (
          <div className={clsx('space-y-1.5')}>
            {entregas.map((entrega) => (
              <div
                key={entrega.id}
                className={clsx(
                  'flex items-start gap-2 p-2', DesignTokens.border.radiusSmall, DesignTokens.border.default, DesignTokens.bg.primary, 'hover:shadow-md',
                  DesignTokens.animation.transition, 'outline-none'
                )}
              >
                <div className={clsx('p-1.5', DesignTokens.border.radiusSmall, 'flex-shrink-0', getTipoColor(entrega.tipo))}>
                  {getTipoIcon(entrega.tipo)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={clsx('flex items-start justify-between gap-2')}>
                    <div className="flex-1 min-w-0">
                      <div className={clsx('flex items-center gap-1.5 mb-0.5')}>
                        <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium px-1.5 py-0.5 rounded', getTipoColor(entrega.tipo))}>
                          {getTipoLabel(entrega.tipo)}
                        </span>
                        <p className={clsx('text-base font-semibold text-zinc-900', 'truncate')}>
                          {entrega.titulo}
                        </p>
                      </div>
                      {entrega.projeto && (
                        <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mb-0.5')}>
                          Projeto: {entrega.projeto}
                        </p>
                      )}
                      {entrega.responsavel && (
                        <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
                          Responsável: {entrega.responsavel}
                        </p>
                      )}
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.primary)}>
                        Prazo
                      </p>
                      <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
                        {formatDateBR(entrega.prazo)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
