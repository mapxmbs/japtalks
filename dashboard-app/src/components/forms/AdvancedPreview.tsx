import React, { useState } from 'react';
import { FormField } from '../../types/form';
import { FormFieldComponent } from './FormFieldComponent';
import { useConditionalLogic } from '../../hooks/useConditionalLogic';
import { 
  X, 
  Monitor, 
  Smartphone, 
  Tablet, 
  RotateCcw, 
  Send,
  CheckCircle,
  AlertCircle,
  Info
} from 'lucide-react';

interface AdvancedPreviewProps {
  title: string;
  description: string;
  fields: FormField[];
  isOpen: boolean;
  onClose: () => void;
}

type ViewMode = 'desktop' | 'tablet' | 'mobile';

export const AdvancedPreview: React.FC<AdvancedPreviewProps> = ({
  title,
  description,
  fields,
  isOpen,
  onClose
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('desktop');
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  const { visibleFields, updateFieldValue } = useConditionalLogic(fields);

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }));
    updateFieldValue(fieldId, value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // Simular envio
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Validar campos obrigatórios
      const missingFields = visibleFields.filter(field => 
        field.required && (!formData[field.id] || formData[field.id] === '')
      );
      
      if (missingFields.length > 0) {
        setSubmitStatus('error');
        return;
      }
      
      setSubmitStatus('success');
      console.log('Form data:', formData);
    } catch (error) {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({});
    setSubmitStatus('idle');
  };

  const getViewModeClasses = () => {
    switch (viewMode) {
      case 'mobile':
        return 'max-w-sm mx-auto';
      case 'tablet':
        return 'max-w-2xl mx-auto';
      case 'desktop':
      default:
        return 'max-w-4xl mx-auto';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Overlay */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative flex flex-col h-full bg-white">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-japhub-gray-light">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-japhub-black">
              Visualização Avançada
            </h2>
            
            {/* View Mode Selector */}
            <div className="flex bg-japhub-gray-light rounded-lg p-1">
              <button
                onClick={() => setViewMode('desktop')}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  viewMode === 'desktop'
                    ? 'bg-white text-japhub-black shadow-sm'
                    : 'text-japhub-gray-medium hover:text-japhub-gray-dark'
                }`}
              >
                <Monitor className="h-4 w-4 mr-1 inline" />
                Desktop
              </button>
              <button
                onClick={() => setViewMode('tablet')}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  viewMode === 'tablet'
                    ? 'bg-white text-japhub-black shadow-sm'
                    : 'text-japhub-gray-medium hover:text-japhub-gray-dark'
                }`}
              >
                <Tablet className="h-4 w-4 mr-1 inline" />
                Tablet
              </button>
              <button
                onClick={() => setViewMode('mobile')}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  viewMode === 'mobile'
                    ? 'bg-white text-japhub-black shadow-sm'
                    : 'text-japhub-gray-medium hover:text-japhub-gray-dark'
                }`}
              >
                <Smartphone className="h-4 w-4 mr-1 inline" />
                Mobile
              </button>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleReset}
              className="flex items-center space-x-1 px-3 py-1 text-sm text-japhub-gray-medium bg-japhub-gray-light rounded-md hover:bg-gray-200 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Resetar</span>
            </button>
            
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-japhub-gray-medium transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-japhub-gray-light p-6">
          <div className={getViewModeClasses()}>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Form Header */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h1 className="text-2xl font-bold text-japhub-black mb-2">{title}</h1>
                {description && (
                  <p className="text-japhub-gray-medium">{description}</p>
                )}
                
                {/* Form Stats */}
                <div className="mt-4 flex items-center space-x-4 text-sm text-japhub-gray-medium">
                  <span>{visibleFields.length} campo{visibleFields.length !== 1 ? 's' : ''}</span>
                  <span>•</span>
                  <span>{visibleFields.filter(f => f.required).length} obrigatório{visibleFields.filter(f => f.required).length !== 1 ? 's' : ''}</span>
                </div>
              </div>

              {/* Form Fields */}
              {visibleFields.length === 0 ? (
                <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                  <div className="mx-auto w-16 h-16 bg-japhub-gray-light rounded-full flex items-center justify-center mb-4">
                    <Info className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-base font-medium text-japhub-black mb-2">
                    Nenhum campo visível
                  </h3>
                  <p className="text-japhub-gray-medium">
                    Adicione campos ao formulário ou ajuste as regras condicionais
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleFields.map((field) => (
                    <div key={field.id} className="bg-white rounded-lg border border-gray-200 p-6">
                      <FormFieldComponent
                        field={field}
                        isPreview={true}
                        onChange={(value) => handleFieldChange(field.id, value)}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Submit Section */}
              {visibleFields.length > 0 && (
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-japhub-gray-medium">
                      {Object.keys(formData).length} campo{Object.keys(formData).length !== 1 ? 's' : ''} preenchido{Object.keys(formData).length !== 1 ? 's' : ''}
                    </div>
                    
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                        isSubmitting
                          ? 'bg-gray-300 text-japhub-gray-medium cursor-not-allowed'
                          : 'bg-japhub-gray-dark text-white hover:bg-black'
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Enviar Formulário</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Status Messages */}
              {submitStatus === 'success' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="text-green-800 font-medium">Formulário enviado com sucesso!</span>
                  </div>
                  <p className="text-green-700 text-sm mt-1">
                    Os dados foram processados e salvos no sistema.
                  </p>
                </div>
              )}

              {submitStatus === 'error' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                    <span className="text-red-800 font-medium">Erro ao enviar formulário</span>
                  </div>
                  <p className="text-red-700 text-sm mt-1">
                    Verifique se todos os campos obrigatórios foram preenchidos.
                  </p>
                </div>
              )}

              {/* Form Data Debug */}
              {Object.keys(formData).length > 0 && (
                <div className="bg-japhub-gray-light rounded-lg p-4">
                  <h4 className="text-sm font-medium text-japhub-black mb-2">
                    Dados do Formulário (Debug)
                  </h4>
                  <pre className="text-sm text-japhub-gray-medium overflow-auto bg-white p-3 rounded border">
                    {JSON.stringify(formData, null, 2)}
                  </pre>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
