import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Mail, Plug, MessageSquare, TestTube, CheckCircle, XCircle, Loader2, Key, Edit } from 'lucide-react';
import { FormIntegration, IntegrationType, EmailIntegrationConfig, N8NIntegrationConfig, SlackIntegrationConfig } from '../../types/integration';
import { integrationService } from '../../services/integrationService';
import { sharedApiClient } from '../../services/sharedApiClient';
import { formService } from '../../services/formService';
import toast from 'react-hot-toast';

interface IntegrationsTabProps {
  formId: string;
  formFields?: any[]; // Campos do formulário (opcional, para quando estiver no FormBuilder)
}

export const IntegrationsTab: React.FC<IntegrationsTabProps> = ({ formId, formFields: propFormFields }) => {
  const [integrations, setIntegrations] = useState<FormIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState<FormIntegration | null>(null);
  const [selectedType, setSelectedType] = useState<IntegrationType | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [slackAuthorized, setSlackAuthorized] = useState<boolean | null>(null);
  const [slackTeamName, setSlackTeamName] = useState<string | null>(null);

  useEffect(() => {
    if (formId) {
      loadIntegrations();
      checkSlackStatus();
    }
  }, [formId]);

  const checkSlackStatus = async () => {
    try {
      const data = await sharedApiClient.get<{ authorized: boolean; teamId?: string; teamName?: string }>(
        '/integrations/slack/status'
      );
      // O ApiClient já extrai o campo 'data' da resposta
      if (data && typeof data === 'object') {
        setSlackAuthorized(data.authorized || false);
        setSlackTeamName(data.teamName || null);
      }
    } catch (error) {
      console.error('Erro ao verificar status do Slack:', error);
    }
  };

  const loadIntegrations = async () => {
    try {
      setLoading(true);
      const data = await integrationService.getFormIntegrations(formId);
      setIntegrations(data);
      
      const hasSlackWithoutToken = data.some(integration => {
        if (integration.type === 'slack') {
          const config = integration.config as any;
          return !config.botToken;
        }
        return false;
      });
      
      if (hasSlackWithoutToken) {
        checkSlackStatus();
      }
    } catch (error: any) {
      toast.error('Erro ao carregar integrações');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover esta integração?')) {
      return;
    }

    try {
      await integrationService.deleteIntegration(id);
      toast.success('Integração removida com sucesso');
      loadIntegrations();
    } catch (error: any) {
      toast.error('Erro ao remover integração');
      console.error(error);
    }
  };

  const handleToggleActive = async (integration: FormIntegration) => {
    try {
      await integrationService.updateIntegration(integration.id, {
        isActive: !integration.isActive
      });
      toast.success(`Integração ${!integration.isActive ? 'ativada' : 'desativada'}`);
      loadIntegrations();
    } catch (error: any) {
      toast.error('Erro ao atualizar integração');
      console.error(error);
    }
  };

  const handleTest = async (id: string) => {
    try {
      setTestingId(id);
      const result = await integrationService.testIntegration(id);
      if (result.success) {
        toast.success(result.message || 'Integração testada com sucesso');
      } else {
        toast.error(result.message || 'Erro ao testar integração');
      }
    } catch (error: any) {
      toast.error('Erro ao testar integração');
      console.error(error);
    } finally {
      setTestingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-japhub-gray-dark" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-zinc-50">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-zinc-900 tracking-tight">Integrações</h2>
            <p className="text-sm text-zinc-500 mt-0.5">
              Configure notificações e automações para submissões
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-japhub-gray-dark text-white rounded-xl text-sm font-medium hover:bg-japhub-gray-dark/90 transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Adicionar
          </button>
        </div>

        {/* Banner de Autorização Slack - mostra apenas quando não está autorizado */}
        {slackAuthorized === false && (
          <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4 mb-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare className="h-5 w-5 text-purple-600" />
                  <h3 className="text-xl font-semibold text-purple-900">Autorize o Slack (Uma vez apenas)</h3>
                </div>
                <p className="text-sm text-purple-700 mb-3">
                  Para usar integrações Slack OAuth, você precisa autorizar o app do JAPFORM no seu workspace do Slack. 
                  Esta autorização é feita apenas uma vez e será aplicada a todos os formulários.
                </p>
                {slackTeamName && (
                  <p className="text-sm text-purple-600 mb-3">
                    Workspace: <strong>{slackTeamName}</strong>
                  </p>
                )}
                <button
                  onClick={async () => {
                    try {
                      const returnUrl = encodeURIComponent(window.location.href);
                      const data = await sharedApiClient.get<{ authUrl: string }>(
                        `/integrations/oauth/slack/authorize?returnUrl=${returnUrl}`
                      );
                      if (data && data.authUrl) {
                        window.location.href = data.authUrl;
                      } else {
                        toast.error('Erro ao gerar URL de autorização');
                      }
                    } catch (error: any) {
                      toast.error('Erro ao autorizar Slack');
                      console.error(error);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Key className="h-4 w-4" />
                  Autorizar Slack
                </button>
              </div>
            </div>
          </div>
        )}

        {slackAuthorized === true && slackTeamName && (
          <div className="bg-green-50 border-2 border-green-200 rounded-lg p-3 mb-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <p className="text-sm text-green-800">
                <strong>Slack autorizado:</strong> {slackTeamName} - Você pode criar integrações Slack OAuth sem precisar autorizar novamente.
              </p>
            </div>
          </div>
        )}

        {/* Lista de Integrações */}
        {integrations.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card p-12 text-center">
            <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center mx-auto mb-4">
              <Plug className="h-7 w-7 text-zinc-400" />
            </div>
            <h3 className="text-sm font-semibold text-zinc-900 mb-1">Nenhuma integração configurada</h3>
            <p className="text-sm text-zinc-500 mb-6">
              Adicione integrações para receber notificações e automatizar ações quando formulários forem submetidos.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-black transition-colors"
            >
              <Plus className="h-5 w-5" />
              Adicionar Primeira Integração
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {integrations.map((integration) => (
              <IntegrationCard
                key={integration.id}
                integration={integration}
                onDelete={handleDelete}
                onToggleActive={handleToggleActive}
                onTest={handleTest}
                onEdit={setEditingIntegration}
                isTesting={testingId === integration.id}
              />
            ))}
          </div>
        )}

        {/* Modal de Adicionar Integração */}
        {showAddModal && (
          <AddIntegrationModal
            formId={formId}
            formFields={propFormFields}
            onClose={() => {
              setShowAddModal(false);
              setSelectedType(null);
            }}
            onSuccess={() => {
              setShowAddModal(false);
              setSelectedType(null);
              loadIntegrations();
              checkSlackStatus();
            }}
          />
        )}

        {/* Modal de Editar Integração */}
        {editingIntegration && (
          <IntegrationConfigForm
            formId={formId}
            type={editingIntegration.type}
            onClose={() => setEditingIntegration(null)}
            onBack={() => setEditingIntegration(null)}
            onSuccess={() => {
              setEditingIntegration(null);
              loadIntegrations();
              checkSlackStatus();
            }}
            existingIntegration={editingIntegration}
            formFields={propFormFields}
          />
        )}
      </div>
    </div>
  );
};

interface IntegrationCardProps {
  integration: FormIntegration;
  onDelete: (id: string) => void;
  onToggleActive: (integration: FormIntegration) => void;
  onTest: (id: string) => void;
  onEdit: (integration: FormIntegration) => void;
  isTesting: boolean;
}

const IntegrationCard: React.FC<IntegrationCardProps> = ({
  integration,
  onDelete,
  onToggleActive,
  onTest,
  onEdit,
  isTesting
}) => {
  const getIcon = (type: IntegrationType) => {
    switch (type) {
      case 'email':
        return <Mail className="h-5 w-5" />;
      case 'n8n':
        return <Plug className="h-5 w-5" />;
      case 'slack':
        return <MessageSquare className="h-5 w-5" />;
      default:
        return <Plug className="h-5 w-5" />;
    }
  };

  const getTypeName = (type: IntegrationType) => {
    switch (type) {
      case 'email':
        return 'Email';
      case 'n8n':
        return 'N8N';
      case 'slack':
        return 'Slack';
      case 'google_drive':
        return 'Google Drive';
      case 'google_sheets':
        return 'Google Sheets';
      case 'google_calendar':
        return 'Google Calendar';
      default:
        return type;
    }
  };

  const config = integration.config as any;

  return (
    <div className={`bg-white rounded-2xl shadow-card p-5 ${integration.isActive ? 'ring-2 ring-green-200' : ''}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4 flex-1">
          <div className={`p-3 rounded-lg ${integration.isActive ? 'bg-green-100 text-green-600' : 'bg-japhub-gray-light text-zinc-400'}`}>
            {getIcon(integration.type)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="text-xl font-semibold text-japhub-black">{getTypeName(integration.type)}</h3>
              <span className={`px-2 py-1 text-sm font-medium rounded-full ${
                integration.isActive
                  ? 'bg-green-100 text-green-700'
                  : 'bg-japhub-gray-light text-japhub-gray-medium'
              }`}>
                {integration.isActive ? 'Ativa' : 'Inativa'}
              </span>
            </div>
            
            {/* Mostrar configuração baseada no tipo */}
            {integration.type === 'email' && (
              <div className="text-sm text-japhub-gray-medium space-y-1">
                <p><strong>Destinatários:</strong> {(config as EmailIntegrationConfig).recipients?.join(', ') || 'Nenhum'}</p>
                <p><strong>Eventos:</strong> {(config as EmailIntegrationConfig).events?.join(', ') || 'Nenhum'}</p>
              </div>
            )}
            
            {integration.type === 'n8n' && (
              <div className="text-sm text-japhub-gray-medium space-y-1">
                <p><strong>Webhook URL:</strong> {(config as N8NIntegrationConfig).webhookUrl || 'Não configurado'}</p>
                <p><strong>Eventos:</strong> {(config as N8NIntegrationConfig).events?.join(', ') || 'Nenhum'}</p>
              </div>
            )}
            
            {integration.type === 'slack' && (() => {
              const slackConfig = config as SlackIntegrationConfig;
              const recipients = slackConfig.channels && slackConfig.channels.length > 0
                ? slackConfig.channels
                : slackConfig.channel ? [slackConfig.channel] : [];
              return (
                <div className="text-sm text-japhub-gray-medium space-y-1">
                  <p><strong>Método:</strong> OAuth Bot Token</p>
                  {slackConfig.teamName && (
                    <p><strong>Workspace:</strong> {slackConfig.teamName}</p>
                  )}
                  <p><strong>Bot Token:</strong> {slackConfig.botToken ? '✓ Configurado' : '✗ Não configurado'}</p>
                  {recipients.length > 0 ? (
                    <p><strong>Destinatários:</strong> {recipients.join(', ')}</p>
                  ) : (
                    <p><strong>Destinatários:</strong> <span className="text-yellow-600">Nenhum configurado (usará #general)</span></p>
                  )}
                  {slackConfig.selectedFields && slackConfig.selectedFields.length > 0 && (
                    <p><strong>Campos:</strong> {slackConfig.selectedFields.length} campo(s) selecionado(s)</p>
                  )}
                  <p><strong>Eventos:</strong> {slackConfig.events?.join(', ') || 'Nenhum'}</p>
                </div>
              );
            })()}
            
            {integration.type === 'google_calendar' && (
              <div className="text-sm text-japhub-gray-medium space-y-1">
                <p><strong>Modo:</strong> {config.mode === 'user_calendar' ? 'Calendário do Respondente' : 'Calendário do Admin'}</p>
                {config.mode === 'user_calendar' ? (
                  <>
                    <p><strong>Campo de data:</strong> {config.fieldMapping?.startDateField || 'Não configurado'}</p>
                    {config.fieldMapping?.endDateField && (
                      <p><strong>Campo de fim:</strong> {config.fieldMapping.endDateField}</p>
                    )}
                    {!config.fieldMapping?.endDateField && (
                      <p><strong>Duração:</strong> {config.defaultDuration || 60} minutos</p>
                    )}
                  </>
                ) : (
                  <p><strong>Calendário:</strong> {config.calendarId || 'Não configurado'}</p>
                )}
                <p><strong>Eventos:</strong> {config.events?.join(', ') || 'Nenhum'}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Botão de autorizar Google OAuth (não mostrar para google_calendar modo user_calendar) */}
          {(integration.type === 'google_drive' || integration.type === 'google_sheets' || (integration.type === 'google_calendar' && (integration.config as any).mode !== 'user_calendar')) && 
           !(integration.config as any).accessToken && (
            <button
              onClick={async () => {
                try {
                  const data = await sharedApiClient.get<{ success: boolean; authUrl?: string; message?: string }>(
                    `/integrations/oauth/google/authorize/${integration.id}`
                  );
                  if (data.success && data.authUrl) {
                    window.location.href = data.authUrl;
                  } else {
                    toast.error(data.message || 'Erro ao gerar URL de autorização');
                  }
                } catch (error: any) {
                  toast.error('Erro ao autorizar integração Google');
                  console.error(error);
                }
              }}
              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
              title="Autorizar Google"
            >
              <Key className="h-5 w-5" />
            </button>
          )}
          
          <button
            onClick={() => onEdit(integration)}
            className="p-2 text-japhub-gray-dark hover:bg-zinc-50 rounded-lg transition-colors"
            title="Editar integração"
          >
            <Edit className="h-5 w-5" />
          </button>
          <button
            onClick={() => onTest(integration.id)}
            disabled={isTesting}
            className="p-2 text-japhub-gray-dark hover:bg-japhub-gray-light rounded-lg transition-colors disabled:opacity-50"
            title="Testar integração"
          >
            {isTesting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <TestTube className="h-5 w-5" />
            )}
          </button>
          <button
            onClick={() => onToggleActive(integration)}
            className={`p-2 rounded-lg transition-colors ${
              integration.isActive
                ? 'text-green-600 hover:bg-green-50'
                : 'text-zinc-400 hover:bg-japhub-gray-light'
            }`}
            title={integration.isActive ? 'Desativar' : 'Ativar'}
          >
            {integration.isActive ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <XCircle className="h-5 w-5" />
            )}
          </button>
          <button
            onClick={() => onDelete(integration.id)}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Remover integração"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface AddIntegrationModalProps {
  formId: string;
  onClose: () => void;
  onSuccess: () => void;
  formFields?: any[]; // Campos do formulário (opcional)
}

const AddIntegrationModal: React.FC<AddIntegrationModalProps> = ({ formId, onClose, onSuccess, formFields }) => {
  const [selectedType, setSelectedType] = useState<IntegrationType | null>(null);
  const [saving, setSaving] = useState(false);

  const integrationTypes: { type: IntegrationType; name: string; icon: React.ReactNode; description: string }[] = [
    {
      type: 'email',
      name: 'Email',
      icon: <Mail className="h-6 w-6" />,
      description: 'Enviar notificações por email quando formulários forem submetidos ou aprovados'
    },
    {
      type: 'n8n',
      name: 'N8N',
      icon: <Plug className="h-6 w-6" />,
      description: 'Disparar webhooks N8N para automatizar workflows'
    },
    {
      type: 'slack',
      name: 'Slack',
      icon: <MessageSquare className="h-6 w-6" />,
      description: 'Enviar notificações para canais e usuários do Slack via OAuth'
    },
    {
      type: 'google_drive',
      name: 'Google Drive',
      icon: <Key className="h-6 w-6" />,
      description: 'Salvar submissões como arquivos no Google Drive (requer OAuth)'
    },
    {
      type: 'google_sheets',
      name: 'Google Sheets',
      icon: <Key className="h-6 w-6" />,
      description: 'Adicionar linhas em planilhas do Google Sheets (requer OAuth)'
    },
    {
      type: 'google_calendar',
      name: 'Google Calendar',
      icon: <Key className="h-6 w-6" />,
      description: 'Criar eventos no Google Calendar (requer OAuth)'
    }
  ];

  if (!selectedType) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div className="p-6 bg-zinc-50/80">
            <h3 className="text-xl font-bold text-zinc-900">Adicionar Integração</h3>
            <p className="text-sm text-zinc-500 mt-1">Selecione o tipo de integração que deseja adicionar</p>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {integrationTypes.map((item) => (
                <button
                  key={item.type}
                  onClick={() => setSelectedType(item.type)}
                  className="p-5 bg-zinc-50 rounded-2xl hover:bg-zinc-100 transition-all text-left shadow-sm hover:shadow-md"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-zinc-100 text-japhub-gray-dark rounded-lg">
                      {item.icon}
                    </div>
                    <h4 className="text-sm font-semibold text-zinc-900">{item.name}</h4>
                  </div>
                  <p className="text-sm text-zinc-500">{item.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 bg-zinc-50/60 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-zinc-700 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors text-sm font-medium"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <IntegrationConfigForm
      formId={formId}
      type={selectedType}
      onClose={onClose}
      onBack={() => setSelectedType(null)}
      onSuccess={onSuccess}
      formFields={formFields}
    />
  );
};

interface IntegrationConfigFormProps {
  formId: string;
  type: IntegrationType;
  onClose: () => void;
  onBack: () => void;
  onSuccess: () => void;
  existingIntegration?: FormIntegration; // Para edição
  formFields?: any[]; // Campos do formulário (opcional)
}

const IntegrationConfigForm: React.FC<IntegrationConfigFormProps> = ({
  formId,
  type,
  onClose,
  onBack,
  onSuccess,
  existingIntegration,
  formFields: propFormFields
}) => {
  const [saving, setSaving] = useState(false);
  const [formFields, setFormFields] = useState<any[]>([]);
  const [loadingFields, setLoadingFields] = useState(false);
  
  // Inicializar config com dados existentes se estiver editando
  const initialConfig = existingIntegration 
    ? { ...existingIntegration.config }
    : {
        type,
        events: ['submission'],
        ...(type === 'email' ? { recipients: [] } : {}),
        ...(type === 'n8n' ? { webhookUrl: '', method: 'POST' } : {}),
        ...(type === 'slack' ? { selectedFields: [] } : {}),
        ...(type === 'google_drive' ? { folderId: '' } : {}),
        ...(type === 'google_sheets' ? { spreadsheetId: '', sheetName: 'Sheet1' } : {}),
        ...(type === 'google_calendar' ? { calendarId: 'primary', mode: 'user_calendar', fieldMapping: { startDateField: '' }, defaultDuration: 60 } : {})
      };
  
  const [config, setConfig] = useState<any>(initialConfig);

  // Carregar campos do formulário quando for integração Slack ou Google Calendar (user_calendar)
  useEffect(() => {
    if (type === 'slack' || type === 'google_calendar') {
      if (propFormFields && propFormFields.length > 0) {
        setFormFields(propFormFields);
        setLoadingFields(false);
      } else if (formId) {
        loadFormFields();
      }
    }
  }, [formId, type, propFormFields]);

  const loadFormFields = async () => {
    try {
      setLoadingFields(true);
      const form = await formService.getForm(formId);
      if (form?.formSchema?.fields) {
        setFormFields(form.formSchema.fields);
      }
    } catch (error) {
      console.error('Erro ao carregar campos do formulário:', error);
    } finally {
      setLoadingFields(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      const cleanConfig = { ...config };
      if (cleanConfig.channels) {
        cleanConfig.channels = cleanConfig.channels.filter((line: string) => line.trim());
        if (cleanConfig.channels.length === 0) delete cleanConfig.channels;
      }
      if (existingIntegration) {
        await integrationService.updateIntegration(existingIntegration.id, { config: cleanConfig });
        toast.success('Integração atualizada com sucesso');
      } else {
        await integrationService.createIntegration(formId, type, cleanConfig);
        toast.success('Integração criada com sucesso');
      }
      onSuccess();
    } catch (error: any) {
      toast.error(existingIntegration ? 'Erro ao atualizar integração' : 'Erro ao criar integração');
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const toggleEvent = (event: string) => {
    const events = config.events || [];
    if (events.includes(event)) {
      setConfig({ ...config, events: events.filter((e: string) => e !== event) });
    } else {
      setConfig({ ...config, events: [...events, event] });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6 bg-zinc-50/80">
          <h3 className="text-xl font-bold text-zinc-900">
            {existingIntegration ? 'Editar' : 'Configurar'} Integração - {type.toUpperCase()}
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Eventos */}
          <div>
            <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
              Eventos a serem disparados
            </label>
            <div className="space-y-2">
              {['submission', 'approval', 'rejection', 'reminder'].map((event) => (
                <label key={event} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.events?.includes(event) || false}
                    onChange={() => toggleEvent(event)}
                    className="rounded border-zinc-200 text-japhub-gray-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                  <span className="text-sm text-japhub-gray-dark capitalize">{event}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Configurações específicas por tipo */}
          {type === 'email' && (
            <div>
              <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                Destinatários (emails separados por vírgula)
              </label>
              <textarea
                value={config.recipients?.join(', ') || ''}
                onChange={(e) => {
                  const emails = e.target.value.split(',').map(email => email.trim()).filter(Boolean);
                  setConfig({ ...config, recipients: emails });
                }}
                placeholder="email1@exemplo.com, email2@exemplo.com"
                className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                rows={3}
              />
            </div>
          )}

          {type === 'n8n' && (
            <>
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Webhook URL
                </label>
                <input
                  type="url"
                  value={config.webhookUrl || ''}
                  onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
                  placeholder="https://seu-n8n.com/webhook/..."
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Método HTTP
                </label>
                <select
                  value={config.method || 'POST'}
                  onChange={(e) => setConfig({ ...config, method: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                >
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                </select>
              </div>
            </>
          )}

          {type === 'slack' && (
            <>
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <p className="text-sm text-purple-800 mb-3">
                  <strong>Autenticação OAuth:</strong> Simples como no JOTFORM!
                </p>
                <p className="text-sm text-purple-700 mb-2">
                  Se o Slack ainda não foi autorizado, você verá um banner no topo da página de integrações para autorizar uma vez.
                </p>
                <p className="text-sm text-purple-700">
                  Após autorizar, todas as integrações Slack usarão automaticamente a mesma autorização. Você não precisa autorizar por formulário!
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Destinatários (Canais e/ou Usuários)
                </label>
                <textarea
                  value={config.channels?.join('\n') || config.channel || ''}
                  onChange={(e) => {
                    const lines = e.target.value.split('\n');
                    setConfig({ 
                      ...config, 
                      channels: lines,
                      channel: undefined
                    });
                  }}
                  placeholder="#geral
@usuario
C1234567890
U9876543210"
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 font-mono text-sm"
                  rows={4}
                />
                <div className="mt-2 space-y-1">
                  <p className="text-sm text-japhub-gray-medium">
                    <strong>Formato:</strong> Um destinatário por linha. Você pode enviar para múltiplos canais e/ou usuários.
                  </p>
                  <div className="text-sm text-japhub-gray-medium space-y-0.5">
                    <p>• <strong>Canais:</strong> <code className="bg-japhub-gray-light px-1 rounded">#geral</code> ou <code className="bg-japhub-gray-light px-1 rounded">C1234567890</code></p>
                    <p>• <strong>Usuários (DMs):</strong> <code className="bg-japhub-gray-light px-1 rounded">@usuario</code> ou <code className="bg-japhub-gray-light px-1 rounded">U9876543210</code></p>
                    <p className="mt-1 text-japhub-gray-medium">
                      <strong>Dica:</strong> Para obter o ID de um usuário, abra o perfil no Slack → Três pontos → "Copiar ID do membro"
                    </p>
                  </div>
                  <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded p-2">
                    <p className="text-sm text-yellow-800">
                      <strong>⚠ Canais privados:</strong> Para enviar mensagens em canais privados, o bot do JAPFORM precisa ser convidado para o canal. No Slack, abra o canal privado e digite <code className="bg-yellow-100 px-1 rounded">/invite @JAPFORM</code>. Recomendamos usar o ID do canal (ex: <code className="bg-yellow-100 px-1 rounded">C1234567890</code>) ao invés do nome.
                    </p>
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Campos para Incluir na Mensagem
                </label>
                {loadingFields ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="animate-spin h-5 w-5 text-zinc-500" />
                    <span className="ml-2 text-sm text-japhub-gray-medium">Carregando campos...</span>
                  </div>
                ) : formFields.length === 0 ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <p className="text-sm text-yellow-800">
                      Nenhum campo encontrado no formulário. Adicione campos ao formulário primeiro.
                    </p>
                  </div>
                ) : (
                  <div className="border border-zinc-200 rounded-lg p-4 max-h-64 overflow-y-auto">
                    <div className="space-y-2">
                      {formFields.map((field) => (
                        <label
                          key={field.id}
                          className="flex items-center space-x-2 p-2 hover:bg-japhub-gray-light rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={config.selectedFields?.includes(field.id) || false}
                            onChange={(e) => {
                              const currentFields = config.selectedFields || [];
                              if (e.target.checked) {
                                setConfig({
                                  ...config,
                                  selectedFields: [...currentFields, field.id]
                                });
                              } else {
                                setConfig({
                                  ...config,
                                  selectedFields: currentFields.filter((id: string) => id !== field.id)
                                });
                              }
                            }}
                            className="w-4 h-4 text-japhub-gray-dark border-zinc-200 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                          />
                          <span className="text-sm text-japhub-gray-dark">
                            {field.label || field.name || `Campo ${field.type}`}
                            {field.required && <span className="text-red-500 ml-1">*</span>}
                          </span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-3 pt-3 border-t border-zinc-200">
                      <button
                        type="button"
                        onClick={() => {
                          const allFieldIds = formFields.map(f => f.id);
                          setConfig({
                            ...config,
                            selectedFields: allFieldIds
                          });
                        }}
                        className="text-sm text-japhub-gray-dark hover:text-zinc-800 mr-4"
                      >
                        Selecionar Todos
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfig({
                            ...config,
                            selectedFields: []
                          });
                        }}
                        className="text-sm text-japhub-gray-medium hover:text-japhub-black"
                      >
                        Desmarcar Todos
                      </button>
                    </div>
                  </div>
                )}
                <p className="mt-2 text-sm text-japhub-gray-medium">
                  Selecione quais campos do formulário serão incluídos na mensagem do Slack. Se nenhum campo for selecionado, todos os campos serão incluídos.
                </p>
              </div>
            </>
          )}
          
          {(type === 'google_drive' || type === 'google_sheets') && (
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4">
              <p className="text-sm text-zinc-800 mb-3">
                <strong>Autenticação OAuth necessária:</strong> Esta integração requer autorização do Google.
              </p>
              <p className="text-sm text-japhub-gray-dark mb-4">
                Após salvar a integração, você precisará autorizar o acesso ao Google clicando no botão "Autorizar Google" que aparecerá na lista de integrações.
              </p>
              {type === 'google_drive' && (
                <div>
                  <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                    ID da Pasta do Google Drive
                  </label>
                  <input
                    type="text"
                    value={config.folderId || ''}
                    onChange={(e) => setConfig({ ...config, folderId: e.target.value })}
                    placeholder="1ABC123..."
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                    required
                  />
                  <p className="mt-1 text-sm text-japhub-gray-medium">
                    ID da pasta onde os arquivos serão salvos. Obtenha da URL da pasta no Google Drive.
                  </p>
                </div>
              )}
              {type === 'google_sheets' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                      ID da Planilha
                    </label>
                    <input
                      type="text"
                      value={config.spreadsheetId || ''}
                      onChange={(e) => setConfig({ ...config, spreadsheetId: e.target.value })}
                      placeholder="1ABC123..."
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                      required
                    />
                    <p className="mt-1 text-sm text-japhub-gray-medium">
                      ID da planilha. Obtenha da URL da planilha no Google Sheets.
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                      Nome da Aba (opcional)
                    </label>
                    <input
                      type="text"
                      value={config.sheetName || ''}
                      onChange={(e) => setConfig({ ...config, sheetName: e.target.value })}
                      placeholder="Sheet1"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {type === 'google_calendar' && (
            <div className="space-y-4">
              {/* Seleção de modo */}
              <div>
                <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                  Modo de operação
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, mode: 'user_calendar', fieldMapping: config.fieldMapping || { startDateField: '' }, defaultDuration: config.defaultDuration || 60 })}
                    className={`p-4 border-2 rounded-lg text-left transition-all ${
                      config.mode === 'user_calendar'
                        ? 'border-zinc-500 bg-zinc-50'
                        : 'border-zinc-200 hover:border-zinc-200'
                    }`}
                  >
                    <h4 className="font-semibold text-japhub-black text-sm">Calendário do Respondente</h4>
                    <p className="text-sm text-japhub-gray-medium mt-1">
                      Cria evento no Google Calendar de quem preencheu o formulário, usando os campos de data do formulário.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, mode: 'admin', calendarId: config.calendarId || 'primary' })}
                    className={`p-4 border-2 rounded-lg text-left transition-all ${
                      config.mode === 'admin'
                        ? 'border-zinc-500 bg-zinc-50'
                        : 'border-zinc-200 hover:border-zinc-200'
                    }`}
                  >
                    <h4 className="font-semibold text-japhub-black text-sm">Calendário do Admin</h4>
                    <p className="text-sm text-japhub-gray-medium mt-1">
                      Notificação no seu calendário quando alguém submeter o formulário. Requer OAuth.
                    </p>
                  </button>
                </div>
              </div>

              {/* Modo: Calendário do Respondente */}
              {config.mode === 'user_calendar' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-4">
                  <p className="text-sm text-green-800">
                    <strong>Calendário do Respondente:</strong> Quando alguém submeter este formulário, um evento será criado automaticamente no Google Calendar do respondente usando os campos de data mapeados abaixo.
                  </p>

                  {loadingFields ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="animate-spin h-5 w-5 text-zinc-500" />
                      <span className="ml-2 text-sm text-japhub-gray-medium">Carregando campos...</span>
                    </div>
                  ) : formFields.length === 0 ? (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                      <p className="text-sm text-yellow-800">
                        Nenhum campo encontrado no formulário. Adicione campos de data ao formulário primeiro.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Campo de Data Início (obrigatório) */}
                      <div>
                        <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                          Campo de Data/Hora de Início <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={config.fieldMapping?.startDateField || ''}
                          onChange={(e) => setConfig({
                            ...config,
                            fieldMapping: { ...config.fieldMapping, startDateField: e.target.value }
                          })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                          required
                        >
                          <option value="">Selecione o campo de data início</option>
                          {formFields.map((field) => (
                            <option key={field.id} value={field.name || field.id}>
                              {field.label || field.name || `Campo ${field.type}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Campo de Data Fim (opcional) */}
                      <div>
                        <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                          Campo de Data/Hora de Fim (opcional)
                        </label>
                        <select
                          value={config.fieldMapping?.endDateField || ''}
                          onChange={(e) => setConfig({
                            ...config,
                            fieldMapping: { ...config.fieldMapping, endDateField: e.target.value || undefined }
                          })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                        >
                          <option value="">Sem campo de fim (usar duração padrão)</option>
                          {formFields.map((field) => (
                            <option key={field.id} value={field.name || field.id}>
                              {field.label || field.name || `Campo ${field.type}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Duração padrão (quando não há campo de fim) */}
                      {!config.fieldMapping?.endDateField && (
                        <div>
                          <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                            Duração padrão (minutos)
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={480}
                            value={config.defaultDuration || 60}
                            onChange={(e) => setConfig({ ...config, defaultDuration: parseInt(e.target.value) || 60 })}
                            className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                          />
                        </div>
                      )}

                      {/* Campo de Título (opcional) */}
                      <div>
                        <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                          Campo para Título do Evento (opcional)
                        </label>
                        <select
                          value={config.fieldMapping?.titleField || ''}
                          onChange={(e) => setConfig({
                            ...config,
                            fieldMapping: { ...config.fieldMapping, titleField: e.target.value || undefined }
                          })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                        >
                          <option value="">Usar título automático (nome do formulário)</option>
                          {formFields.map((field) => (
                            <option key={field.id} value={field.name || field.id}>
                              {field.label || field.name || `Campo ${field.type}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Campo de Descrição (opcional) */}
                      <div>
                        <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                          Campo para Descrição do Evento (opcional)
                        </label>
                        <select
                          value={config.fieldMapping?.descriptionField || ''}
                          onChange={(e) => setConfig({
                            ...config,
                            fieldMapping: { ...config.fieldMapping, descriptionField: e.target.value || undefined }
                          })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                        >
                          <option value="">Usar descrição automática</option>
                          {formFields.map((field) => (
                            <option key={field.id} value={field.name || field.id}>
                              {field.label || field.name || `Campo ${field.type}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Campo de Localização (opcional) */}
                      <div>
                        <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                          Campo para Localização (opcional)
                        </label>
                        <select
                          value={config.fieldMapping?.locationField || ''}
                          onChange={(e) => setConfig({
                            ...config,
                            fieldMapping: { ...config.fieldMapping, locationField: e.target.value || undefined }
                          })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                        >
                          <option value="">Sem localização</option>
                          {formFields.map((field) => (
                            <option key={field.id} value={field.name || field.id}>
                              {field.label || field.name || `Campo ${field.type}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Fuso horário */}
                      <div>
                        <label className="block text-sm font-medium text-japhub-gray-dark mb-1">
                          Fuso Horário
                        </label>
                        <select
                          value={config.timeZone || 'America/Sao_Paulo'}
                          onChange={(e) => setConfig({ ...config, timeZone: e.target.value })}
                          className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                        >
                          <option value="America/Sao_Paulo">Brasília (GMT-3)</option>
                          <option value="America/Manaus">Manaus (GMT-4)</option>
                          <option value="America/Belem">Belém (GMT-3)</option>
                          <option value="America/Fortaleza">Fortaleza (GMT-3)</option>
                          <option value="America/Recife">Recife (GMT-3)</option>
                          <option value="America/Cuiaba">Cuiabá (GMT-4)</option>
                          <option value="America/Porto_Velho">Porto Velho (GMT-4)</option>
                          <option value="America/Rio_Branco">Rio Branco (GMT-5)</option>
                          <option value="America/Noronha">Fernando de Noronha (GMT-2)</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Modo: Calendário do Admin (legado) */}
              {config.mode === 'admin' && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 space-y-4">
                  <p className="text-sm text-zinc-800">
                    <strong>Calendário do Admin:</strong> Uma notificação será criada no seu calendário quando houver uma nova submissão. Requer autorização OAuth.
                  </p>
                  <div>
                    <label className="block text-sm font-medium text-japhub-gray-dark mb-2">
                      ID do Calendário
                    </label>
                    <input
                      type="text"
                      value={config.calendarId || ''}
                      onChange={(e) => setConfig({ ...config, calendarId: e.target.value })}
                      placeholder="primary ou email do calendário"
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
                      required
                    />
                    <p className="mt-1 text-sm text-japhub-gray-medium">
                      Use "primary" para o calendário principal ou o email do calendário compartilhado.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-japhub-gray-dark bg-japhub-gray-light rounded-lg hover:bg-zinc-200 transition-colors"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-japhub-gray-dark bg-japhub-gray-light rounded-lg hover:bg-zinc-200 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Salvando...' : 'Salvar Integração'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
