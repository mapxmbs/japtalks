import React from 'react';
import type { JapProject } from '@/types/japstation';
import type { MockCustomField } from '@/data/mockConfiguracoes';
import { useConfig, getFieldsForProject } from '@/context/ConfigContext';

const TYPE_LABELS: Record<MockCustomField['type'], string> = {
  text: 'Texto',
  number: 'Número',
  date: 'Data',
  select: 'Lista (select)',
  checkbox: 'Sim/Não',
};

/** Protótipo: usuário atual como HEAD (admin) para poder editar quando canEdit incluir HEAD */
const CURRENT_USER_ROLE = 'HEAD';

interface CamposCustomizadosTabProps {
  project: JapProject;
}

export function CamposCustomizadosTab({ project }: CamposCustomizadosTabProps) {
  const { customFields, projectFieldValues, setProjectFieldValue } = useConfig();
  const fields = getFieldsForProject(customFields, project.id);
  const values = projectFieldValues[project.id] ?? {};

  if (fields.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center">
        <p className="text-zinc-600">Nenhum campo customizado designado para este projeto.</p>
        <p className="text-sm text-zinc-500 mt-1">Configure em Configurações → Campos customizados globais.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white shadow-card overflow-hidden">
      <div className="p-6 space-y-4">
        {fields.map((f) => {
          const canEdit = f.canEdit.includes(CURRENT_USER_ROLE);
          const value = values[f.id];
          const displayValue = value !== undefined && value !== '' ? String(value) : null;

          return (
            <div key={f.id} className="border-b border-zinc-100 last:border-0 pb-4 last:pb-0">
              <label className="block text-sm font-medium text-zinc-700 mb-1">
                {f.name}
                {f.required && <span className="text-red-500 ml-0.5">*</span>}
                <span className="text-zinc-400 font-normal ml-1">({TYPE_LABELS[f.type]})</span>
              </label>
              {f.type === 'text' && (
                <input
                  type="text"
                  value={displayValue ?? ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value)}
                  disabled={!canEdit}
                  className="w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm disabled:bg-zinc-50 disabled:text-zinc-500"
                  placeholder="Preencha o texto"
                />
              )}
              {f.type === 'number' && (
                <input
                  type="number"
                  value={displayValue ?? ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value === '' ? '' : Number(e.target.value))}
                  disabled={!canEdit}
                  className="w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm disabled:bg-zinc-50 disabled:text-zinc-500"
                  placeholder="0"
                />
              )}
              {f.type === 'date' && (
                <input
                  type="date"
                  value={typeof value === 'string' && value ? value : ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value)}
                  disabled={!canEdit}
                  className="w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm disabled:bg-zinc-50 disabled:text-zinc-500"
                />
              )}
              {f.type === 'select' && (
                <select
                  value={displayValue ?? ''}
                  onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.value)}
                  disabled={!canEdit}
                  className="w-full rounded-xl border-2 border-zinc-300 px-3 py-2 text-sm bg-white disabled:bg-zinc-50 disabled:text-zinc-500"
                >
                  <option value="">Selecione</option>
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Baixa</option>
                </select>
              )}
              {f.type === 'checkbox' && (
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={value === true}
                    onChange={(e) => setProjectFieldValue(project.id, f.id, e.target.checked)}
                    disabled={!canEdit}
                    className="rounded border-zinc-300"
                  />
                  <span className="text-sm text-zinc-700">Sim</span>
                </label>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
