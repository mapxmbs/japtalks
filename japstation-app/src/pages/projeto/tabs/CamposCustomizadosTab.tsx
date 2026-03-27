import React from 'react';
import { Link } from 'react-router-dom';
import { Settings, Plus, Info, History } from 'lucide-react';
import clsx from 'clsx';
import type { JapProject } from '@/types/japstation';
import type { MockCustomField } from '@/data/mockConfiguracoes';
import { useConfig, getFieldsForProject } from '@/context/ConfigContext';
import { DesignTokens } from '@/constants/designTokens';
import { ProjectTabCard, ProjectTabToolbar } from '@/components/layout/ProjectTabToolbar';

const STYLES = {
  section: clsx(DesignTokens.border.radiusLarge, 'border-0', DesignTokens.bg.primary, DesignTokens.card.padding, 'shadow-xl', DesignTokens.animation.transition),
  label: clsx(DesignTokens.typography.label, DesignTokens.text.secondary),
  body: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'leading-relaxed'),
  muted: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  small: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary),
  input: clsx('w-full', DesignTokens.border.radius, DesignTokens.border.strong, 'border-zinc-300 px-3 py-2.5', DesignTokens.typography.bodySmall, DesignTokens.animation.transitionSlow, 'focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-200 disabled:bg-zinc-50', DesignTokens.text.tertiary),
};

const TYPE_LABELS: Record<MockCustomField['type'], string> = {
  text: 'Texto',
  number: 'Número',
  date: 'Data',
  select: 'Lista (select)',
  checkbox: 'Sim/Não',
};

const TYPE_ICONS: Record<MockCustomField['type'], string> = {
  text: 'Aa',
  number: '#',
  date: '📅',
  select: '▼',
  checkbox: '☑',
};

const CURRENT_USER_ROLE = 'HEAD';

interface CamposCustomizadosTabProps {
  project: JapProject;
  onShowHistory?: () => void;
}

export function CamposCustomizadosTab({ project, onShowHistory }: CamposCustomizadosTabProps) {
  const { customFields, projectFieldValues, setProjectFieldValue } = useConfig();
  const fields = getFieldsForProject(customFields, project.id);
  const values = projectFieldValues[project.id] ?? {};
  const pt = DesignTokens.projectTab;

  if (fields.length === 0) {
    return (
      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding)}>
        <div className="text-center py-12">
          <Settings className={clsx('h-12 w-12', DesignTokens.text.muted, 'mx-auto mb-3')} />
          <p className={DesignTokens.typography.bodySecondary}>Nenhum campo customizado designado para este projeto.</p>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2')}>
            Configure em <span className="font-semibold">Configurações → Campos customizados globais</span>
          </p>
          <Link
            to="/configuracoes/campos"
            className={clsx('mt-4', DesignTokens.button.secondary, 'inline-flex items-center gap-2')}
          >
            <Plus className="h-4 w-4" />
            Configurar campos
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={DesignTokens.spacing.section}>
      <ProjectTabCard>
        <ProjectTabToolbar
          trailing={
            <>
              <div
                className={clsx(
                  'inline-flex h-10 max-w-full items-center gap-2 rounded-lg border-0 bg-zinc-50 px-3 text-sm font-medium text-zinc-600 shadow-sm'
                )}
              >
                <Info className="h-4 w-4 shrink-0" />
                <span className="truncate">{fields.length} campo(s) configurado(s)</span>
              </div>
              {onShowHistory ? (
                <button
                  type="button"
                  onClick={onShowHistory}
                  className={pt.iconBtn}
                  title="Ver histórico de alterações"
                  aria-label="Ver histórico de alterações"
                >
                  <History className="h-4 w-4" />
                </button>
              ) : null}
              <button
                type="button"
                className={pt.iconBtnPrimary}
                title="Adicionar campo (em breve)"
                aria-label="Adicionar campo"
              >
                <Plus className="h-4 w-4" />
              </button>
            </>
          }
        />

      {/* Campos */}
      <div className={DesignTokens.spacing.section}>
        {fields.map((f) => {
          const canEdit = f.canEdit.includes(CURRENT_USER_ROLE);
          const value = values[f.id];
          const displayValue = value !== undefined && value !== '' ? String(value) : null;

          return (
            <div key={f.id} className={clsx('pb-6 border-b border-zinc-100 last:border-0 last:pb-0')}>
              <div className={clsx('flex items-center mb-3', DesignTokens.spacing.gapSmall)}>
                <span className={clsx('w-7 h-7', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, 'flex items-center justify-center', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.secondary)}>
                  {TYPE_ICONS[f.type]}
                </span>
                <label className={STYLES.label}>
                  {f.name}
                  {f.required && <span className={clsx(DesignTokens.text.error, 'ml-0.5')}>*</span>}
                </label>
                <span className={clsx(STYLES.small, 'px-2 py-0.5 rounded-full', DesignTokens.bg.tertiary)}>
                  {TYPE_LABELS[f.type]}
                </span>
              </div>

              {f.type === 'text' && (
                <input
                  type="text"
                  value={displayValue ?? ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value)}
                  disabled={!canEdit}
                  className={STYLES.input}
                  placeholder="Digite o texto..."
                />
              )}

              {f.type === 'number' && (
                <input
                  type="number"
                  value={displayValue ?? ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value === '' ? '' : Number(e.target.value))}
                  disabled={!canEdit}
                  className={STYLES.input}
                  placeholder="0"
                />
              )}

              {f.type === 'date' && (
                <input
                  type="date"
                  value={typeof value === 'string' && value ? value : ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value)}
                  disabled={!canEdit}
                  className={STYLES.input}
                />
              )}

              {f.type === 'select' && (
                <select
                  value={displayValue ?? ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value)}
                  disabled={!canEdit}
                  className={clsx(STYLES.input, 'bg-white')}
                >
                  <option value="">Selecione uma opção</option>
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Baixa</option>
                </select>
              )}

              {f.type === 'checkbox' && (
                <label className="inline-flex items-center gap-3 cursor-pointer">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={value === true}
                      onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.checked)}
                      disabled={!canEdit}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-zinc-200 rounded-full peer peer-checked:bg-zinc-900 transition-colors"></div>
                    <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow peer-checked:translate-x-5 transition-transform"></div>
                  </div>
                  <span className={STYLES.body}>{value === true ? 'Ativado' : 'Desativado'}</span>
                </label>
              )}

              {!canEdit && (
                <p className={clsx(STYLES.small, 'mt-2', DesignTokens.text.warning)}>
                  Você não tem permissão para editar este campo.
                </p>
              )}
            </div>
          );
        })}
      </div>
      </ProjectTabCard>
    </div>
  );
}
