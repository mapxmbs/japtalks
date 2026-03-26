import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FormBuilder as FormBuilderComponent } from '../../components/forms/FormBuilder';
import { Form } from '../../types/form';
import { LoadingSpinner, PageToolbar } from '@japhub/shared';
import { formService } from '../../services/formService';
import { useAuth } from '../../contexts/AuthContext';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { PageTransition } from '../../components/ui';
import toast from 'react-hot-toast';
import {
  Save,
  Loader2,
  LayoutGrid,
  Eye,
  GitBranch,
  Plug,
  Users,
  Settings,
  Table2,
  Inbox,
} from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

type ActiveTab = 'build' | 'preview' | 'logic' | 'integrations' | 'workflow' | 'settings';

const TAB_FILTERS = [
  { id: 'build', label: 'Construir', icon: LayoutGrid as any },
  { id: 'preview', label: 'Visualizar', icon: Eye as any },
  { id: 'logic', label: 'Lógica', icon: GitBranch as any },
  { id: 'integrations', label: 'Integrações', icon: Plug as any },
  { id: 'workflow', label: 'Workflow', icon: Users as any },
  { id: 'settings', label: 'Config.', icon: Settings as any },
];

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
  const [activeTab, setActiveTab] = useState<ActiveTab>('build');
  const [saveState, setSaveState] = useState<{ isSaving: boolean; hasUnsaved: boolean }>({ isSaving: false, hasUnsaved: false });
  const saveRef = React.useRef<(() => void) | null>(null);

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
      <PageTransition>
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
      </PageTransition>
    );
  }

  if (error) {
    return (
      <PageTransition>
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
      </PageTransition>
    );
  }

  return (
    <PageTransition>
    <DashboardLayout
      user={user}
      fullWidthContent
      header={
        <PageHeader variant="screen" title={pageTitle} description={pageDescription} />
      }
    >
      <div className="flex flex-col min-h-0 h-[calc(100vh-7.5rem)] sm:h-[calc(100vh-8rem)] max-h-[calc(100vh-7.5rem)] sm:max-h-[calc(100vh-8rem)] bg-japhub-gray-light">
        <PageToolbar
          filters={[
            ...TAB_FILTERS,
            { id: '__save__', label: saveState.isSaving ? 'Salvando...' : 'Salvar', icon: (saveState.isSaving ? Loader2 : Save) as any },
          ]}
          activeFilter={activeTab}
          onFilterChange={(filterId) => {
            if (filterId === '__save__') {
              saveRef.current?.();
            } else {
              setActiveTab(filterId as ActiveTab);
            }
          }}
          onSearchChange={() => {}}
          rightActions={id ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(`/forms/${id}/table`)}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                title="Ver tabela de respostas"
              >
                <Table2 className="w-4 h-4 flex-shrink-0 text-zinc-600" strokeWidth={2} />
                <span className="hidden sm:inline">Tabela</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/forms/${id}/inbox`)}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                title="Ver inbox de respostas"
              >
                <Inbox className="w-4 h-4 flex-shrink-0 text-zinc-600" strokeWidth={2} />
                <span className="hidden sm:inline">Inbox</span>
              </button>
            </div>
          ) : undefined}
        />
        <main className="flex-1 min-h-0 flex flex-col p-1 sm:p-2 overflow-hidden">
          <div
            className={`flex flex-1 min-h-0 flex-col transition-[border-radius] ${
              isFullscreen ? 'fixed inset-0 z-50 p-1 sm:p-2 bg-japhub-gray-light' : ''
            }`}
          >
            <div className="flex-1 min-h-0 rounded-2xl border border-zinc-200 overflow-hidden bg-white shadow-xl flex flex-col">
              <FormBuilderComponent
                initialForm={form || undefined}
                onSave={handleSave}
                onBack={handleBack}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => setIsFullscreen((v) => !v)}
                onSaveStateChange={setSaveState}
                saveRef={saveRef}
              />
            </div>
          </div>
        </main>
      </div>
    </DashboardLayout>
    </PageTransition>
  );
};

