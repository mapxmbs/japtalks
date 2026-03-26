import React, { useState } from 'react';
import { FormField } from '../../types/form';
import { FormFieldComponent } from './FormFieldComponent';
import { Eye, Smartphone, Monitor } from 'lucide-react';
import { useConditionalLogic } from '../../hooks/useConditionalLogic';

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
    <div className="max-w-4xl mx-auto">
      {/* Preview Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-japhub-black">
            Visualização do Formulário
          </h2>
          
          <div className="flex bg-japhub-gray-light rounded-lg p-1">
            <button
              onClick={() => setViewMode('desktop')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'desktop'
                  ? 'bg-white text-japhub-black shadow-sm'
                  : 'text-japhub-gray-medium hover:text-japhub-gray-dark'
              }`}
            >
              <Monitor className="h-4 w-4 mr-2 inline" />
              Desktop
            </button>
            <button
              onClick={() => setViewMode('mobile')}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'mobile'
                  ? 'bg-white text-japhub-black shadow-sm'
                  : 'text-japhub-gray-medium hover:text-japhub-gray-dark'
              }`}
            >
              <Smartphone className="h-4 w-4 mr-2 inline" />
              Mobile
            </button>
          </div>
        </div>
        
        <div className="bg-blue-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-start">
            <Eye className="h-5 w-5 text-blue-500 mr-3 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-blue-900">
                Modo de Visualização
              </h3>
              <p className="text-sm text-japhub-gray-dark mt-1">
                Esta é uma prévia de como o formulário aparecerá para os usuários. 
                Você pode testar todos os campos e funcionalidades.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Form Preview */}
      <div className={`mx-auto ${viewMode === 'mobile' ? 'max-w-sm' : 'max-w-2xl'}`}>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Form Header */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h1 className="text-2xl font-bold text-japhub-black mb-2">
              {title || 'Título do Formulário'}
            </h1>
            <p className="text-japhub-gray-medium">
              {description || 'Descrição do formulário'}
            </p>
          </div>

          {/* Form Fields */}
          {fields.length === 0 ? (
            <div className="bg-japhub-gray-light border-2 border-dashed border-gray-200 rounded-lg p-12 text-center">
              <Eye className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-japhub-black mb-2">
                Nenhum campo para visualizar
              </h3>
              <p className="text-japhub-gray-medium">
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
                      : 'bg-white rounded-lg border border-gray-200 p-6'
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

          {/* Form Footer */}
          {visibleFields.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-japhub-gray-medium">
                  {visibleFields.length} campo{visibleFields.length !== 1 ? 's' : ''}
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                >
                  Enviar Formulário
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Form Data Debug */}
      {visibleFields.length > 0 && (
        <div className="mt-8 bg-japhub-gray-light rounded-lg p-4">
          <h4 className="text-sm font-medium text-japhub-black mb-2">
            Campos Visíveis (Debug)
          </h4>
          <pre className="text-xs text-japhub-gray-medium overflow-auto">
            {JSON.stringify(visibleFields.map((f: FormField) => ({ id: f.id, label: f.label, type: f.type })), null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
