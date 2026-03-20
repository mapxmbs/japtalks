import React from 'react';
import { Settings, Plus, Info, History } from 'lucide-react';
import clsx from 'clsx';
import type { JapProject } from '@/types/japstation';
import type { MockCustomField } from '@/data/mockConfiguracoes';
import { useConfig, getFieldsForProject } from '@/context/ConfigContext';

const STYLES = {
  section: 'rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl transition-all duration-200',
  label: 'text-sm font-semibold text-zinc-700',
  body: 'text-sm text-zinc-700 leading-relaxed',
  muted: 'text-sm text-zinc-500',
  small: 'text-xs text-zinc-600',
  input: 'w-full rounded-xl border-2 border-zinc-300 px-3 py-2.5 text-sm transition-all duration-200 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-200 disabled:bg-zinc-50 disabled:text-zinc-500',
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

  if (fields.length === 0) {
    return (
      <div className={STYLES.section}>
        <div className="text-center py-12">
          <Settings className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
          <p className={STYLES.muted}>Nenhum campo customizado designado para este projeto.</p>
          <p className={clsx(STYLES.small, 'mt-2')}>
            Configure em <span className="font-semibold">Configurações → Campos customizados globais</span>
          </p>
          <button className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-zinc-400 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
            <Plus className="h-4 w-4" />
            Configurar campos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={STYLES.section}>
      {/* Header inline */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-100">
        <div className="flex items-center gap-2 text-zinc-600">
          <Info className="h-4 w-4" />
          <span className={STYLES.small}>{fields.length} campo(s) configurado(s)</span>
        </div>
        <div className="flex items-center gap-2">
          {onShowHistory && (
            <button
              onClick={onShowHistory}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
              title="Ver histórico de alterações"
            >
              <History className="h-4 w-4" />
            </button>
          )}
          <button className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-100 transition-colors">
            <Plus className="h-4 w-4" />
            Adicionar campo
          </button>
        </div>
      </div>

      {/* Campos */}
      <div className="space-y-6">
        {fields.map((f) => {
          const canEdit = f.canEdit.includes(CURRENT_USER_ROLE);
          const value = values[f.id];
          const displayValue = value !== undefined && value !== '' ? String(value) : null;

          return (
            <div key={f.id} className="pb-6 border-b border-zinc-100 last:border-0 last:pb-0">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-7 h-7 rounded-lg bg-zinc-100 flex items-center justify-center text-sm font-medium text-zinc-600">
                  {TYPE_ICONS[f.type]}
                </span>
                <label className={STYLES.label}>
                  {f.name}
                  {f.required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                <span className={clsx(STYLES.small, 'px-2 py-0.5 rounded-full bg-zinc-100')}>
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
                <p className={clsx(STYLES.small, 'mt-2 text-amber-600')}>
                  Você não tem permissão para editar este campo.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
