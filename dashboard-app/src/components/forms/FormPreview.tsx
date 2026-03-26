import React, { useState } from 'react';
import clsx from 'clsx';
import { FormField } from '../../types/form';
import { FormFieldComponent } from './FormFieldComponent';
import { Eye, Smartphone, Monitor, Send } from 'lucide-react';
import { useConditionalLogic } from '../../hooks/useConditionalLogic';
import { DesignTokens } from '@japhub/shared';

interface FormPreviewProps {
  title: string;
  description: string;
  fields: FormField[];
}

export const FormPreview: React.FC<FormPreviewProps> = ({
  title,
  description,
  fields,
}) => {
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const { visibleFields, updateFieldValue } = useConditionalLogic(fields);

  const handleFieldChange = (fieldId: string, value: any) => {
    updateFieldValue(fieldId, value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form data:', visibleFields);
    alert('Formulário enviado! (Dados no console)');
  };

  return (
    <div className="py-6 px-6">
      <div className="max-w-3xl mx-auto mb-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 tracking-tight">Pré-visualização</h2>
            <p className="text-sm text-zinc-500 mt-0.5">
              Como o formulário aparecerá para os usuários
            </p>
          </div>

          <div className={DesignTokens.projectTab.viewSegment}>
            <button
              onClick={() => setViewMode('desktop')}
              className={clsx(
                DesignTokens.projectTab.viewSegmentBtn,
                'gap-1.5',
                viewMode === 'desktop'
                  ? DesignTokens.projectTab.viewSegmentBtnActive
                  : DesignTokens.projectTab.viewSegmentBtnIdle
              )}
            >
              <Monitor className="h-4 w-4" />
              Desktop
            </button>
            <button
              onClick={() => setViewMode('mobile')}
              className={clsx(
                DesignTokens.projectTab.viewSegmentBtn,
                'gap-1.5',
                viewMode === 'mobile'
                  ? DesignTokens.projectTab.viewSegmentBtnActive
                  : DesignTokens.projectTab.viewSegmentBtnIdle
              )}
            >
              <Smartphone className="h-4 w-4" />
              Mobile
            </button>
          </div>
        </div>
      </div>

      <div className={`mx-auto ${viewMode === 'mobile' ? 'max-w-sm' : 'max-w-3xl'}`}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="bg-white rounded-2xl shadow-card p-5">
            <h1 className="text-xl font-bold text-zinc-900 tracking-tight">
              {title || 'Título do Formulário'}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              {description || 'Descrição do formulário'}
            </p>
          </div>

          {fields.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-card py-14 text-center">
              <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                <Eye className="h-7 w-7 text-zinc-400" />
              </div>
              <h3 className="text-sm font-semibold text-zinc-900 mb-1">
                Nenhum campo para visualizar
              </h3>
              <p className="text-sm text-zinc-500">
                Adicione campos no modo de construção para vê-los aqui
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {visibleFields.map((field: FormField, index: number) => (
                <div
                  key={field.id}
                  className={
                    field.type === 'header'
                      ? 'bg-transparent border-0 shadow-none p-0 sm:px-1'
                      : 'bg-white rounded-2xl shadow-card p-5'
                  }
                >
                  <FormFieldComponent
                    field={field}
                    isPreview={true}
                    isFirstFieldInCanvas={index === 0}
                    onChange={(value) => handleFieldChange(field.id, value)}
                  />
                </div>
              ))}
            </div>
          )}

          {visibleFields.length > 0 && (
            <div className="bg-white rounded-2xl shadow-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-500">
                  {visibleFields.length} campo{visibleFields.length !== 1 ? 's' : ''}
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm"
                >
                  <Send className="h-4 w-4" />
                  Enviar Formulário
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
