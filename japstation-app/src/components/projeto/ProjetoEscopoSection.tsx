import clsx from 'clsx';
import { Target } from 'lucide-react';
import type { JapProject } from '@/types/japstation';
import { Badge } from '@/components/ui/Badge';
import { DesignTokens } from '@/constants/designTokens';

interface ProjetoEscopoSectionProps {
  project: JapProject;
  /** Menos espaço vertical quando embutido no card da Visão Geral */
  compact?: boolean;
}

/** Conteúdo de escopo (objetivo, OKR, critérios, riscos) — reutilizável no card da Visão Geral */
export function ProjetoEscopoSection({ project, compact }: ProjetoEscopoSectionProps) {
  const criterios = Array.isArray(project.criteriosSucesso) ? project.criteriosSucesso : [];
  const riscos =
    project.riscos != null
      ? (Array.isArray(project.riscos) ? (project.riscos as { descricao?: string; nivel?: string }[]) : [])
      : [];

  const spacing = compact ? DesignTokens.spacing.section : DesignTokens.spacing.sectionLarge;

  return (
    <div className={spacing}>
      {project.objetivo && (
        <div>
          <p className={DesignTokens.typography.cardSubtitle}>Objetivo principal</p>
          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, 'mt-1')}>{project.objetivo}</p>
        </div>
      )}
      {project.okrVinculado && (
        <div>
          <p className={DesignTokens.typography.cardSubtitle}>OKR vinculado</p>
          <p className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, 'mt-1')}>{project.okrVinculado}</p>
        </div>
      )}
      {criterios.length > 0 && (
        <div>
          <p className={clsx(DesignTokens.typography.cardSubtitle, 'mb-2')}>Critérios de sucesso</p>
          <ul className={DesignTokens.spacing.section}>
            {criterios.map((c, i) => (
              <li key={i} className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                <span
                  className={clsx(
                    'inline-flex h-5 w-5 items-center justify-center rounded',
                    DesignTokens.border.default,
                    DesignTokens.bg.primary,
                    DesignTokens.text.muted,
                    'flex-shrink-0'
                  )}
                />
                <span className={DesignTokens.typography.body}>
                  {typeof c === 'string' ? c : (c as { label?: string }).label ?? String(c)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {riscos.length > 0 && (
        <div>
          <p className={clsx(DesignTokens.typography.cardSubtitle, 'mb-2')}>Riscos</p>
          <ul className={DesignTokens.spacing.section}>
            {riscos.map((r, i) => (
              <li key={i} className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                <span className={DesignTokens.typography.body}>{r.descricao ?? JSON.stringify(r)}</span>
                <Badge variant={r.nivel === 'alto' ? 'danger' : r.nivel === 'médio' ? 'warning' : 'neutral'}>
                  {r.nivel ?? '—'}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!project.objetivo && !project.okrVinculado && criterios.length === 0 && riscos.length === 0 && (
        <div className={DesignTokens.projectOverview.emptyScope}>
          <Target className={clsx('h-8 w-8 mx-auto mb-2', DesignTokens.text.muted)} aria-hidden />
          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
            Nenhum escopo definido ainda.
          </p>
          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-1 max-w-sm mx-auto')}>
            Defina objetivo, OKR e critérios ao editar o projeto.
          </p>
        </div>
      )}
    </div>
  );
}
