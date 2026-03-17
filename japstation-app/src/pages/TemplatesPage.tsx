import React from 'react';
import { FileStack, Plus } from 'lucide-react';

export const TemplatesPage = () => {
  return (
    <div className="space-y-6 md:space-y-8">
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-japhub-text mb-4">Templates de projeto</h2>
        <p className="text-sm text-japhub-gray-medium mb-6">
          Ao criar um projeto a partir de um template, a estrutura (milestones, tarefas, campos customizados e dependências) é copiada.
          Ajuste apenas datas e responsáveis. Templates podem ser padrão por categoria.
        </p>

        <div className="mb-6">
          <h3 className="text-sm font-semibold text-japhub-text mb-2">Tipos de campos customizados</h3>
          <div className="flex flex-wrap gap-2">
            {[
              'Texto curto',
              'Texto longo',
              'Número',
              'Moeda (R$)',
              'Percentual',
              'Data',
              'Select',
              'Multi-select',
              'Checkbox',
              'URL',
              'User picker',
              'Fórmula simples',
            ].map((t) => (
              <span
                key={t}
                className="px-3 py-1.5 rounded-lg bg-japhub-gray-light text-japhub-gray-dark text-xs font-medium"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="min-h-[260px] rounded-xl border border-dashed border-gray-200 flex items-center justify-center bg-japhub-gray-light/50">
          <div className="text-center text-japhub-gray-medium">
            <FileStack className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm font-medium mb-1">Lista de templates</p>
            <p className="text-xs">Criar template e campos globais ou por projeto.</p>
            <button
              type="button"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark text-sm font-medium hover:bg-gray-50"
            >
              <Plus className="w-4 h-4" />
              Novo template
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
