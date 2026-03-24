import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FormBuilder as FormBuilderComponent } from '../../components/forms/FormBuilder';
import { Form } from '../../types/form';
import { LoadingSpinner } from '@japhub/shared';
import { formService } from '../../services/formService';
import { useAuth } from '../../contexts/AuthContext';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import toast from 'react-hot-toast';

export const FormBuilder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialTab, setInitialTab] = useState<string | undefined>(undefined);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const authorized = searchParams.get('integration_authorized');
    const integrationError = searchParams.get('integration_error');

    if (authorized) {
      toast.success(`Integração ${authorized === 'slack' ? 'Slack' : authorized} autorizada com sucesso!`);
      setInitialTab('integrations');
      searchParams.delete('integration_authorized');
      setSearchParams(searchParams, { replace: true });
    } else if (integrationError) {
      toast.error(`Erro na autorização: ${integrationError}`);
      setInitialTab('integrations');
      searchParams.delete('integration_error');
      setSearchParams(searchParams, { replace: true });
    }
  }, []);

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

  const pageTitle = id && form ? (form.title || 'Editar Formulário') : 'Criar Formulário';
  const pageDescription = id && form ? 'Edite campos, lógica e configurações do formulário' : 'Crie um novo formulário com campos, lógica e integrações';

  if (loading) {
    return (
      <DashboardLayout
        user={user}
        fullWidthContent
        header={
          <PageHeader variant="screen" title={id ? 'Carregando...' : 'Criar Formulário'} description={pageDescription} />
        }
      >
        <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout
        user={user}
        fullWidthContent
        header={
          <PageHeader variant="screen" title="Erro" description={pageDescription} />
        }
      >
        <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-semibold text-red-600 mb-2">Erro ao carregar formulário</h2>
            <p className="text-japhub-gray-medium mb-4">{error}</p>
            <button
              onClick={() => navigate('/forms/manage')}
              className="px-4 py-2 bg-japhub-gray-dark text-white rounded-xl hover:bg-japhub-black"
            >
              Voltar para Lista
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      user={user}
      fullWidthContent
      header={
        <PageHeader variant="screen" title={pageTitle} description={pageDescription} />
      }
    >
      <div className="min-h-screen flex flex-col bg-japhub-gray-light">
        <main className="flex-1 min-h-0 p-1 sm:p-2">
          <div
            className={`flex flex-1 min-h-0 flex-col transition-[border-radius] ${
              isFullscreen ? 'fixed inset-0 z-50 p-1 sm:p-2 bg-japhub-gray-light' : ''
            }`}
          >
            <div className="flex-1 min-h-0 rounded-2xl border border-gray-200 overflow-hidden bg-white shadow-xl flex flex-col">
              <FormBuilderComponent
                initialForm={form || undefined}
                onSave={handleSave}
                onBack={handleBack}
                initialTab={initialTab as any}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => setIsFullscreen((v) => !v)}
              />
            </div>
          </div>
        </main>
      </div>
    </DashboardLayout>
  );
};

