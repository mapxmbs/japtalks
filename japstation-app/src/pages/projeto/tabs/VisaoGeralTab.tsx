import React from 'react';
import { FolderKanban, Plus, History } from 'lucide-react';
import clsx from 'clsx';
import type { JapProject, JapProjectModuleRef, JapProjectStatus, JapProjectSaude } from '@/types/japstation';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';

const CARD_COLOR_CLASSES: Record<string, { bg: string; border: string; borderLeft: string }> = {
  blue:    { bg: '!bg-blue-100/95',    border: 'border-blue-200',    borderLeft: 'border-l-blue-400' },
  violet:  { bg: '!bg-violet-100/95',  border: 'border-violet-200',  borderLeft: 'border-l-violet-400' },
  emerald: { bg: '!bg-emerald-100/95', border: 'border-emerald-200', borderLeft: 'border-l-emerald-400' },
  amber:   { bg: '!bg-amber-100/95',   border: 'border-amber-200',   borderLeft: 'border-l-amber-400' },
  red:     { bg: '!bg-red-100/95',     border: 'border-red-200',     borderLeft: 'border-l-red-400' },
  orange:  { bg: '!bg-orange-100/95',  border: 'border-orange-200',  borderLeft: 'border-l-orange-400' },
  slate:   { bg: '!bg-slate-100/95',   border: 'border-slate-200',   borderLeft: 'border-l-slate-400' },
  zinc:    { bg: '!bg-zinc-100/95',    border: 'border-zinc-200',    borderLeft: 'border-l-zinc-400' },
};

function getCardBgClass(corCard?: string | null): string {
  if (!corCard) return '';
  return CARD_COLOR_CLASSES[corCard]?.bg ?? '';
}

function getCardBorderClass(corCard?: string | null): string {
  if (!corCard) return 'border-zinc-200';
  return CARD_COLOR_CLASSES[corCard]?.border ?? 'border-zinc-200';
}

function getCardBorderLeftClass(corCard?: string | null): string {
  if (corCard && CARD_COLOR_CLASSES[corCard]) {
    return CARD_COLOR_CLASSES[corCard].borderLeft;
  }
  return 'border-l-zinc-300';
}

function statusBadgeVariant(status: JapProjectStatus): 'default' | 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
    case 'CONCLUIDO':
    case 'MONITORAMENTO_MELHORIAS':
      return 'success';
    case 'DEPLOY':
    case 'TESTES':
    case 'CODE_REVIEW':
      return 'default';
    case 'PAUSADO':
      return 'warning';
    case 'CANCELADO':
      return 'danger';
    default:
      return 'neutral';
  }
}

const STATUS_LABELS: Record<JapProjectStatus, string> = {
  BACKLOG_IDEIAS: 'Backlog de Ideias',
  ANALISE_MAPEAMENTO_DOR: 'Análise/Mapeamento',
  ARQUITETURA_SOLUCAO: 'Arquitetura',
  DESIGN_UX_PROTOTIPACAO: 'Design/UX',
  PLANEJAMENTO_TECNICO: 'Planejamento',
  DESENVOLVIMENTO: 'Desenvolvimento',
  AUTOMACOES_INTEGRACOES: 'Automações',
  CODE_REVIEW: 'Code Review',
  TESTES: 'Testes',
  DEPLOY: 'Deploy',
  MONITORAMENTO_MELHORIAS: 'Monitoramento',
  CONCLUIDO: 'Concluído',
  PAUSADO: 'Pausado',
  CANCELADO: 'Cancelado',
};

function saudeColor(saude: JapProjectSaude): string {
  switch (saude) {
    case 'NO_TRILHO':
      return 'bg-emerald-500';
    case 'ATENCAO':
      return 'bg-amber-500';
    case 'EM_RISCO':
      return 'bg-red-500';
    default:
      return 'bg-zinc-400';
  }
}

interface VisaoGeralTabProps {
  project: JapProject;
  canCreateModulo?: boolean;
  onCriarModulo?: () => void;
  onNavigateModulo?: (moduleId: string) => void;
  onShowHistory?: () => void;
}

function moduleProgress(m: JapProjectModuleRef): number {
  const t = m.tarefas ?? [];
  const total = t.length;
  if (!total) return 0;
  const done = t.filter((x) => x.status === 'CONCLUIDA').length;
  return Math.round((done / total) * 100);
}

export function VisaoGeralTab({ project, canCreateModulo, onCriarModulo, onNavigateModulo, onShowHistory }: VisaoGeralTabProps) {
  const modulos = project.modulos ?? [];

  return (
    <div className={DesignTokens.spacing.section}>
      {/* Módulos + Escopo no mesmo card (projeto raiz) */}
      {modulos.length >= 0 && !project.projetoPaiId && (
        <section className={clsx(DesignTokens.card.base, DesignTokens.card.padding, DesignTokens.animation.transition)}>
          <div className={clsx('flex items-center justify-between mb-4')}>
            <h2 className={DesignTokens.typography.sectionTitle}>Módulos</h2>
            {onShowHistory && (
              <button
                onClick={onShowHistory}
                className={clsx(DesignTokens.button.secondary, 'inline-flex items-center gap-2')}
                title="Ver histórico de alterações"
              >
                <History className="h-4 w-4" />
              </button>
            )}
          </div>
          {modulos.length === 0 ? (
            <div className={clsx(DesignTokens.border.radius, DesignTokens.border.strong, 'border-dashed border-zinc-300', DesignTokens.bg.secondary, DesignTokens.card.padding, 'flex flex-col items-center justify-center', DesignTokens.spacing.gapSmall, DesignTokens.animation.transition)}>
              <FolderKanban className={clsx('h-10 w-10', DesignTokens.text.muted)} />
              <p className={DesignTokens.typography.bodySecondary}>Nenhum módulo ainda.</p>
              {canCreateModulo && onCriarModulo && (
                <button
                  type="button"
                  onClick={onCriarModulo}
                  className={clsx(DesignTokens.button.secondary, 'inline-flex items-center gap-2', DesignTokens.animation.transition, 'hover:shadow-md')}
                >
                  <Plus className="h-4 w-4" />
                  Criar módulo
                </button>
              )}
            </div>
          ) : (
            <div className={clsx('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', DesignTokens.spacing.gap)}>
              {modulos.map((m) => (
                <div
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onNavigateModulo?.(m.id)}
                  onKeyDown={(e) => e.key === 'Enter' && onNavigateModulo?.(m.id)}
                  className={clsx(
                    DesignTokens.card.base,
                    DesignTokens.card.paddingSmall,
                    'border-l-4',
                    DesignTokens.animation.transition,
                    'hover:shadow-lg hover:-translate-y-0.5 cursor-pointer text-left',
                    getCardBgClass(m.corCard),
                    getCardBorderClass(m.corCard),
                    getCardBorderLeftClass(m.corCard)
                  )}
                >
                  <h3 className={DesignTokens.typography.cardTitle}>{m.nome}</h3>
                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5')}>{m.codigoInterno}</p>
                  <div className="mt-3">
                    <ProgressBar value={moduleProgress(m)} max={100} showLabel />
                  </div>
                  <div className={clsx('mt-3 flex flex-wrap items-center', DesignTokens.spacing.gapSmall)}>
                    <Avatar
                      src={null}
                      initials={m.pm?.name?.slice(0, 2).toUpperCase() ?? '?'}
                      size="sm"
                      className="flex-shrink-0"
                    />
                    <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'truncate flex-1 min-w-0')}>
                      {m.pm?.name ?? 'Sem PM'}
                    </span>
                    <Badge variant={statusBadgeVariant(m.status)}>{STATUS_LABELS[m.status] ?? m.status}</Badge>
                    <span className={clsx('w-2 h-2 rounded-full flex-shrink-0', saudeColor(m.saude))} title={m.saude} />
                  </div>
                </div>
              ))}
              {canCreateModulo && onCriarModulo && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={onCriarModulo}
                  onKeyDown={(e) => e.key === 'Enter' && onCriarModulo()}
                  className={clsx(DesignTokens.border.radius, 'border-2 border-dashed border-zinc-300', DesignTokens.bg.secondary, DesignTokens.card.paddingSmall, 'flex flex-col items-center justify-center gap-2 cursor-pointer', DesignTokens.animation.transition, 'hover:bg-zinc-100 hover:border-zinc-400 hover:shadow-md min-h-[140px]')}
                >
                  <Plus className={clsx('h-8 w-8', DesignTokens.text.muted)} />
                  <span className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, 'font-medium')}>Criar módulo</span>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
