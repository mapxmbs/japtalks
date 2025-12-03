import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FormBuilder as FormBuilderComponent } from '../../components/forms/FormBuilder';
import { Form } from '../../types/form';
import { LoadingSpinner } from '@japhub/shared';
import { formService } from '../../services/formService';

export const FormBuilder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Carregar dados do formulário se for edição
  useEffect(() => {
    if (id) {
      const loadForm = async () => {
        try {
          setLoading(true);
          setError(null);
          // ✅ Usa formService que inclui autenticação automaticamente
          const formData = await formService.getForm(id);
          setForm(formData);
        } catch (err: any) {
          console.error('Erro ao carregar formulário:', err);
          setError(err?.message || 'Erro ao carregar formulário');
        } finally {
          setLoading(false);
        }
      };

      loadForm();
    }
  }, [id]);

  const handleSave = () => {
    // Redirecionar para lista de formulários após salvar
    navigate('/forms/manage');
  };

  const handleBack = () => {
    // Voltar para lista de formulários
    navigate('/forms/manage');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Erro ao carregar formulário</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/forms/manage')}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Voltar para Lista
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <FormBuilderComponent 
        initialForm={form || undefined}
        onSave={handleSave}
        onBack={handleBack}
      />
    </div>
  );
};

