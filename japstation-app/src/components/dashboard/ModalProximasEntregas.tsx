import React, { useState, useEffect } from 'react';
import { X, CheckSquare, FolderKanban, Layers, Calendar } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { DesignTokens } from '@/constants/designTokens';
import clsx from 'clsx';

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
}

export function ModalProximasEntregas({ open, onClose }: ModalProximasEntregasProps) {
  const [entregas, setEntregas] = useState<EntregaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    
    setLoading(true);
    // Buscar entregas do mês vigente
    const hoje = new Date();
    const primeiroDiaMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const ultimoDiaMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
    
    // TODO: Substituir por chamada real à API
    // Por enquanto, usando dados mockados
    setTimeout(() => {
      const mockAll: EntregaItem[] = [
        {
          id: 't1',
          tipo: 'tarefa',
          titulo: 'Implementar autenticação JWT',
          projeto: 'API de Pagamentos',
          prazo: new Date(hoje.getFullYear(), hoje.getMonth(), 15).toISOString().split('T')[0],
          responsavel: 'João Santos',
        },
        {
          id: 'p1',
          tipo: 'projeto',
          titulo: 'Portal do Cliente V2',
          prazo: new Date(hoje.getFullYear(), hoje.getMonth(), 20).toISOString().split('T')[0],
        },
        {
          id: 'm1',
          tipo: 'modulo',
          titulo: 'Módulo de Dashboard',
          projeto: 'App Mobile V2',
          prazo: new Date(hoje.getFullYear(), hoje.getMonth(), 25).toISOString().split('T')[0],
        },
      ];
      const mockEntregas = mockAll.filter((e) => {
        const prazoDate = new Date(e.prazo);
        return prazoDate >= primeiroDiaMes && prazoDate <= ultimoDiaMes;
      });

      setEntregas(mockEntregas);
      setLoading(false);
    }, 300);
  }, [open]);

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
        return 'Módulo';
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
            {mesAtual.charAt(0).toUpperCase() + mesAtual.slice(1)}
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
        {loading ? (
          <div className={clsx('flex items-center justify-center py-12')}>
            <div className={clsx(DesignTokens.typography.body, DesignTokens.text.tertiary)}>Carregando...</div>
          </div>
        ) : entregas.length === 0 ? (
          <div className={clsx('flex flex-col items-center justify-center py-12 text-center')}>
            <Calendar className={clsx('w-12 h-12', DesignTokens.text.muted, 'mb-3')} />
            <p className={clsx(DesignTokens.typography.sectionTitle, 'mb-2')}>
              Nenhuma entrega no mês atual
            </p>
            <p className={clsx(DesignTokens.typography.bodySecondary, 'max-w-md')}>
              Não há tarefas, projetos ou módulos com prazo de entrega no mês vigente.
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
                        {new Date(entrega.prazo).toLocaleDateString('pt-BR')}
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
