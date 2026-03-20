import React from 'react';
import { FolderKanban, Plus, History } from 'lucide-react';
import clsx from 'clsx';
import type { JapProject, JapProjectModuleRef, JapProjectStatus, JapProjectSaude } from '@/types/japstation';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';

// Estilos padronizados
const STYLES = {
  // Container principal de seção
  section: 'rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl transition-all duration-200',
  // Título de seção (h2)
  sectionTitle: 'text-lg font-semibold text-zinc-900 mb-4',
  // Subtítulo (h3)
  subtitle: 'text-base font-semibold text-zinc-800',
  // Label/categoria
  label: 'text-sm font-medium text-zinc-500',
  // Texto corrido
  body: 'text-sm text-zinc-700 leading-relaxed',
  // Texto secundário
  muted: 'text-sm text-zinc-500',
  // Texto pequeno
  small: 'text-xs text-zinc-500',
  // Card interno vazio (dashed)
  emptyState: 'rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/50 p-6 flex flex-col items-center justify-center gap-3 transition-all duration-200',
  // Card de módulo
  moduleCard: 'rounded-xl border p-4 border-l-4 shadow-md transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer text-left',
  // Botão de criar (card dashed)
  createCard: 'rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/50 p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-200 hover:bg-zinc-100 hover:border-zinc-400 hover:shadow-md min-h-[140px]',
};

const CARD_COLOR_CLASSES: Record<string, { bg: string; border: string }> = {
  yellow: { bg: 'bg-amber-50', border: 'border-amber-200' },
  green: { bg: 'bg-emerald-50', border: 'border-emerald-200' },
  blue: { bg: 'bg-sky-50', border: 'border-sky-200' },
  red: { bg: 'bg-red-50', border: 'border-red-200' },
  purple: { bg: 'bg-violet-50', border: 'border-violet-200' },
  pink: { bg: 'bg-pink-50', border: 'border-pink-200' },
  orange: { bg: 'bg-orange-50', border: 'border-orange-200' },
};

function getCardBgClass(corCard?: string | null): string {
  if (!corCard) return 'bg-white';
  return CARD_COLOR_CLASSES[corCard]?.bg ?? 'bg-white';
}

function getCardBorderClass(corCard?: string | null): string {
  if (!corCard) return 'border-zinc-200';
  return CARD_COLOR_CLASSES[corCard]?.border ?? 'border-zinc-200';
}

function statusBadgeVariant(status: JapProjectStatus): 'default' | 'success' | 'warning' | 'danger' | 'neutral' {
  switch (status) {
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

  const criterios = Array.isArray(project.criteriosSucesso) ? project.criteriosSucesso : [];
  const riscos = project.riscos != null
    ? (Array.isArray(project.riscos) ? project.riscos as { descricao?: string; nivel?: string }[] : [])
    : [];

  return (
    <div className="space-y-6">
      {/* Seção Módulos */}
      {modulos.length >= 0 && !project.projetoPaiId && (
        <section className={STYLES.section}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={STYLES.sectionTitle}>Módulos</h2>
            {onShowHistory && (
              <button
                onClick={onShowHistory}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                title="Ver histórico de alterações"
              >
                <History className="h-4 w-4" />
              </button>
            )}
          </div>
          {modulos.length === 0 ? (
            <div className={STYLES.emptyState}>
              <FolderKanban className="h-10 w-10 text-zinc-400" />
              <p className={STYLES.muted}>Nenhum módulo ainda.</p>
              {canCreateModulo && onCriarModulo && (
                <button
                  type="button"
                  onClick={onCriarModulo}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-zinc-400 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-all duration-200 hover:bg-zinc-50 hover:shadow-md"
                >
                  <Plus className="h-4 w-4" />
                  Criar módulo
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {modulos.map((m) => (
                <div
                  key={m.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onNavigateModulo?.(m.id)}
                  onKeyDown={(e) => e.key === 'Enter' && onNavigateModulo?.(m.id)}
                  className={clsx(
                    STYLES.moduleCard,
                    getCardBgClass(m.corCard),
                    getCardBorderClass(m.corCard),
                    'border-l-zinc-400'
                  )}
                >
                  <h3 className={STYLES.subtitle}>{m.nome}</h3>
                  <p className={clsx(STYLES.small, 'mt-0.5')}>{m.codigoInterno}</p>
                  <div className="mt-3">
                    <ProgressBar value={moduleProgress(m)} max={100} showLabel />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Avatar
                      src={null}
                      initials={m.pm?.name?.slice(0, 2).toUpperCase() ?? '?'}
                      size="sm"
                      className="flex-shrink-0"
                    />
                    <span className={clsx(STYLES.small, 'truncate flex-1 min-w-0')}>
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
                  className={STYLES.createCard}
                >
                  <Plus className="h-8 w-8 text-zinc-400" />
                  <span className="text-sm font-medium text-zinc-600">Criar módulo</span>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Seção Escopo */}
      <section className={STYLES.section}>
        <h2 className={STYLES.sectionTitle}>Escopo</h2>
        <div className="space-y-5">
          {project.objetivo && (
            <div>
              <p className={STYLES.label}>Objetivo principal</p>
              <p className={clsx(STYLES.body, 'mt-1')}>{project.objetivo}</p>
            </div>
          )}
          {project.okrVinculado && (
            <div>
              <p className={STYLES.label}>OKR vinculado</p>
              <p className={clsx(STYLES.body, 'mt-1')}>{project.okrVinculado}</p>
            </div>
          )}
          {criterios.length > 0 && (
            <div>
              <p className={clsx(STYLES.label, 'mb-2')}>Critérios de sucesso</p>
              <ul className="space-y-2">
                {criterios.map((c, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-zinc-300 bg-white text-zinc-400 flex-shrink-0" />
                    <span className={STYLES.body}>{typeof c === 'string' ? c : (c as { label?: string }).label ?? String(c)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {riscos.length > 0 && (
            <div>
              <p className={clsx(STYLES.label, 'mb-2')}>Riscos</p>
              <ul className="space-y-2">
                {riscos.map((r, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className={STYLES.body}>{r.descricao ?? JSON.stringify(r)}</span>
                    <Badge variant={r.nivel === 'alto' ? 'danger' : r.nivel === 'médio' ? 'warning' : 'neutral'}>
                      {r.nivel ?? '—'}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!project.objetivo && !project.okrVinculado && criterios.length === 0 && riscos.length === 0 && (
            <p className={STYLES.muted}>Nenhum escopo definido ainda.</p>
          )}
        </div>
      </section>
    </div>
  );
}
