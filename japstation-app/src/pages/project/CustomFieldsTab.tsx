import React from 'react';
import { Plus, Settings } from 'lucide-react';

export const CustomFieldsTab: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-japhub-text">Campos customizados do projeto</h3>
        <button
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-text text-sm font-medium hover:bg-gray-50"
        >
          <Settings className="w-4 h-4" />
          Gerenciar campos
        </button>
      </div>
      <p className="text-sm text-japhub-gray-medium mb-6">
        Campos extras específicos deste projeto. Tipos: texto curto/longo, número, moeda, percentual, data, select, multi-select, checkbox, URL, user picker, fórmula.
      </p>
      <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-japhub-gray-medium">
        <Plus className="w-10 h-10 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Nenhum campo customizado ainda.</p>
        <button
          type="button"
          className="mt-3 text-sm font-medium text-japhub-gray-dark hover:underline"
        >
          Adicionar campo
        </button>
      </div>
    </div>
  );
};
