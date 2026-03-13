import React, { useState, useEffect } from 'react';
import {
  Settings,
  FileText,
  CheckCircle2,
  Globe,
  Shield,
  RefreshCw,
  ExternalLink,
  Eye,
  Sparkles,
  Copy,
  Monitor,
  MessageSquare,
  Loader2,
  ChevronRight,
  Type,
  AlignLeft,
  Send,
  PartyPopper,
  Link2,
  BarChart3,
  Lock,
  Repeat,
  FolderOpen,
  MapPin,
} from 'lucide-react';
import { Form } from '../../types/form';
import { sectorService, Sector } from '../../services/sectorService';
import { ESTADOS_BR } from '../../constants/estados';

// Interface para as configurações do formulário
interface FormSettings {
  title: string;
  description: string;
  status: 'PUBLISHED' | 'DRAFT';
  thankYouMessage: string;
  submitButtonText: string;
  allowMultipleSubmissions: boolean;
  requireAuthentication: boolean;
  showProgressBar: boolean;
  redirectUrl: string;
  successPageTitle: string;
  successPageDescription: string;
  sectorId: string;
  stateIds: string[];
}

interface FormSettingsPanelProps {
  settings: FormSettings;
  updateSetting: (key: keyof FormSettings, value: any) => void;
  handlePublishToggle: () => void;
  isSaving: boolean;
  initialForm?: Form;
}

type SettingsSection = 'publication' | 'basic' | 'success' | 'behavior' | 'redirect';

const sectionConfig = [
  { id: 'publication' as const, label: 'Publicação', icon: Globe, color: 'emerald' },
  { id: 'basic' as const, label: 'Informações', icon: FileText, color: 'blue' },
  { id: 'success' as const, label: 'Página de Sucesso', icon: PartyPopper, color: 'violet' },
  { id: 'behavior' as const, label: 'Comportamento', icon: Settings, color: 'orange' },
  { id: 'redirect' as const, label: 'Redirecionamento', icon: ExternalLink, color: 'cyan' },
];

// Toggle switch component
const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
}> = ({ checked, onChange, label, description, icon: Icon, iconColor = 'text-gray-400' }) => (
  <label className="group flex items-center gap-3 p-3 rounded-lg cursor-pointer hover:bg-japhub-gray-light transition-all duration-150">
    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
      checked ? 'bg-blue-50' : 'bg-japhub-gray-light group-hover:bg-gray-200'
    }`}>
      <Icon className={`h-4 w-4 transition-colors ${checked ? 'text-japhub-gray-dark' : iconColor}`} />
    </div>
    <div className="flex-1 min-w-0">
      <span className="text-sm font-medium text-japhub-black block">{label}</span>
      <span className="text-xs text-japhub-gray-medium leading-tight">{description}</span>
    </div>
    <div className="relative flex-shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div className="w-10 h-[22px] bg-gray-300 rounded-full peer-checked:bg-japhub-gray-dark transition-colors duration-200"></div>
      <div className="absolute top-[3px] left-[3px] w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-[18px] transition-transform duration-200"></div>
    </div>
  </label>
);

// Input field component
const SettingsInput: React.FC<{
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  helpText?: string;
  icon?: React.ComponentType<{ className?: string }>;
  maxLength?: number;
}> = ({ label, required, value, onChange, placeholder, type = 'text', helpText, icon: Icon, maxLength }) => (
  <div className="space-y-1.5">
    <label className="flex items-center gap-1.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider">
      {Icon && <Icon className="h-3 w-3" />}
      {label}
      {required && <span className="text-red-500 text-xs">*</span>}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      maxLength={maxLength}
      className="w-full px-3 py-2.5 text-sm bg-japhub-gray-light border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-400 focus:bg-white transition-all placeholder:text-gray-400"
      placeholder={placeholder}
    />
    <div className="flex items-center justify-between">
      {helpText && <p className="text-xs text-gray-400">{helpText}</p>}
      {maxLength && (
        <p className={`text-xs ml-auto ${value.length > maxLength * 0.9 ? 'text-amber-500' : 'text-gray-400'}`}>
          {value.length}/{maxLength}
        </p>
      )}
    </div>
  </div>
);

// Textarea component
const SettingsTextarea: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  helpText?: string;
  icon?: React.ComponentType<{ className?: string }>;
  maxLength?: number;
}> = ({ label, value, onChange, placeholder, rows = 2, helpText, icon: Icon, maxLength }) => (
  <div className="space-y-1.5">
    <label className="flex items-center gap-1.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider">
      {Icon && <Icon className="h-3 w-3" />}
      {label}
    </label>
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      maxLength={maxLength}
      className="w-full px-3 py-2.5 text-sm bg-japhub-gray-light border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-400 focus:bg-white transition-all resize-none placeholder:text-gray-400"
      rows={rows}
      placeholder={placeholder}
    />
    <div className="flex items-center justify-between">
      {helpText && <p className="text-xs text-gray-400">{helpText}</p>}
      {maxLength && (
        <p className={`text-xs ml-auto ${value.length > maxLength * 0.9 ? 'text-amber-500' : 'text-gray-400'}`}>
          {value.length}/{maxLength}
        </p>
      )}
    </div>
  </div>
);

export const FormSettingsPanel: React.FC<FormSettingsPanelProps> = ({
  settings,
  updateSetting,
  handlePublishToggle,
  isSaving,
  initialForm,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>(
    initialForm?.id ? 'publication' : 'basic'
  );
  const [showSuccessPreview, setShowSuccessPreview] = useState(false);
  const [sectors, setSectors] = useState<Sector[]>([]);

  useEffect(() => {
    sectorService.getSectors().then(setSectors).catch(() => {});
  }, []);

  const scrollToSection = (sectionId: SettingsSection) => {
    setActiveSection(sectionId);
    const el = document.getElementById(`settings-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Filtrar seções se não tem form salvo
  const visibleSections = initialForm?.id
    ? sectionConfig
    : sectionConfig.filter(s => s.id !== 'publication');

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Sidebar de navegação */}
      <div className="w-48 flex-shrink-0 border-r border-gray-200 bg-white py-4 px-2 overflow-y-auto hidden lg:block">
        <div className="space-y-0.5">
          {visibleSections.map((section) => {
            const isActive = activeSection === section.id;
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() => scrollToSection(section.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-blue-50 text-japhub-gray-dark font-medium'
                    : 'text-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black'
                }`}
              >
                <Icon className={`h-4 w-4 flex-shrink-0 ${
                  isActive ? 'text-japhub-gray-dark' : 'text-gray-400'
                }`} />
                <span className="truncate">{section.label}</span>
                {isActive && (
                  <ChevronRight className="h-3.5 w-3.5 ml-auto text-blue-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Info card */}
        <div className="mt-6 mx-2 p-3 bg-japhub-gray-light rounded-lg border border-gray-100">
          <p className="text-xs text-japhub-gray-medium leading-relaxed">
            As configurações são salvas junto com o formulário ao clicar em <strong>Salvar</strong>.
          </p>
        </div>
      </div>

      {/* Conteúdo principal */}
      <div className="flex-1 overflow-y-auto formbuilder-scroll bg-japhub-gray-light/50">
        <div className="max-w-2xl mx-auto py-6 px-6 space-y-6">

          {/* ═══ PUBLICAÇÃO ═══ */}
          {initialForm?.id && (
            <section id="settings-publication" className="scroll-mt-6">
              <div className={`rounded-xl border overflow-hidden transition-all ${
                settings.status === 'PUBLISHED'
                  ? 'border-emerald-200 bg-gradient-to-r from-emerald-50 to-white'
                  : 'border-gray-200 bg-white'
              }`}>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                        settings.status === 'PUBLISHED'
                          ? 'bg-emerald-100'
                          : 'bg-japhub-gray-light'
                      }`}>
                        {settings.status === 'PUBLISHED' ? (
                          <Globe className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Eye className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-japhub-black">
                            {settings.status === 'PUBLISHED' ? 'Publicado' : 'Rascunho'}
                          </h3>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                            settings.status === 'PUBLISHED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-gray-200 text-japhub-gray-medium'
                          }`}>
                            {settings.status === 'PUBLISHED' ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                        <p className="text-xs text-japhub-gray-medium mt-0.5">
                          {settings.status === 'PUBLISHED'
                            ? 'Visível e recebendo submissões'
                            : 'Não visível para usuários externos'
                          }
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handlePublishToggle}
                      disabled={isSaving}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        settings.status === 'PUBLISHED'
                          ? 'bg-white border border-gray-200 text-japhub-gray-dark hover:bg-japhub-gray-light hover:border-gray-200 shadow-sm'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-200'
                      }`}
                    >
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : settings.status === 'PUBLISHED' ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Despublicar
                        </>
                      ) : (
                        <>
                          <Globe className="h-3.5 w-3.5" />
                          Publicar
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Barra de URL do formulário */}
                {settings.status === 'PUBLISHED' && initialForm?.id && (
                  <div className="border-t border-emerald-100 bg-emerald-50/50 px-5 py-3 flex items-center gap-2">
                    <Link2 className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0" />
                    <code className="text-xs text-emerald-700 bg-emerald-100/60 px-2 py-1 rounded flex-1 truncate font-mono">
                      {window.location.origin}/form/{initialForm.id}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/form/${initialForm.id}`);
                      }}
                      className="p-1.5 rounded-md hover:bg-emerald-100 text-emerald-600 transition-colors"
                      title="Copiar link"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ═══ INFORMAÇÕES BÁSICAS ═══ */}
          <section id="settings-basic" className="scroll-mt-6">
            <SectionHeader icon={FileText} title="Informações Básicas" color="blue" />
            <div className="bg-white rounded-xl border border-gray-200 p-5 mt-2 space-y-4">
              <SettingsInput
                label="Título do Formulário"
                required
                value={settings.title}
                onChange={(v) => updateSetting('title', v)}
                placeholder="Ex: Formulário de Solicitação"
                icon={Type}
                maxLength={120}
              />
              <SettingsTextarea
                label="Descrição"
                value={settings.description}
                onChange={(v) => updateSetting('description', v)}
                placeholder="Descreva brevemente a finalidade deste formulário..."
                icon={AlignLeft}
                rows={3}
                maxLength={500}
              />
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider">
                  <MapPin className="h-3 w-3" />
                  Estado(s) <span className="text-red-500">*</span>
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  Selecione ao menos um estado. Obrigatório para manter a organização por filtros.
                </p>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 bg-japhub-gray-light p-3 space-y-2 main-scroll-clean">
                  {ESTADOS_BR.map((estado) => {
                    const checked = settings.stateIds.includes(estado.id);
                    return (
                      <label
                        key={estado.id}
                        className="flex items-center gap-2 cursor-pointer hover:bg-white/60 rounded px-2 py-1.5 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...settings.stateIds, estado.id]
                              : settings.stateIds.filter((id) => id !== estado.id);
                            updateSetting('stateIds', next);
                          }}
                          className="rounded border-gray-300 text-japhub-gray-dark focus:ring-japhub-gray-dark/20"
                        />
                        <span className="text-sm text-japhub-gray-dark">{estado.name}</span>
                      </label>
                    );
                  })}
                </div>
                {settings.stateIds.length === 0 && (
                  <p className="text-xs text-amber-600 font-medium mt-1">
                    Selecione pelo menos um estado para salvar o formulário.
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider">
                  <FolderOpen className="h-3 w-3" />
                  Setor <span className="text-red-500">*</span>
                </label>
                <select
                  value={settings.sectorId}
                  onChange={(e) => updateSetting('sectorId', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-japhub-gray-light border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-400 focus:bg-white transition-all"
                >
                  <option value="">Selecione um setor</option>
                  {sectors.map((sector) => (
                    <option key={sector.id} value={sector.id}>
                      {sector.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-400">
                  Obrigatório para organizar formulários por setor.
                </p>
                {!settings.sectorId && (
                  <p className="text-xs text-amber-600 font-medium mt-1">
                    Selecione um setor para salvar o formulário.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ═══ PÁGINA DE SUCESSO ═══ */}
          <section id="settings-success" className="scroll-mt-6">
            <SectionHeader icon={PartyPopper} title="Página de Sucesso" color="violet" />
            <div className="bg-white rounded-xl border border-gray-200 mt-2 overflow-hidden">
              <div className="p-5 space-y-4">
                <SettingsInput
                  label="Título da Página"
                  value={settings.successPageTitle}
                  onChange={(v) => updateSetting('successPageTitle', v)}
                  placeholder="Formulário Enviado!"
                  icon={Sparkles}
                  maxLength={80}
                />
                <SettingsTextarea
                  label="Mensagem de Confirmação"
                  value={settings.thankYouMessage}
                  onChange={(v) => updateSetting('thankYouMessage', v)}
                  placeholder="Obrigado! Seu formulário foi enviado com sucesso."
                  icon={MessageSquare}
                  rows={2}
                  maxLength={300}
                />
                <SettingsInput
                  label="Texto do Botão de Envio"
                  value={settings.submitButtonText}
                  onChange={(v) => updateSetting('submitButtonText', v)}
                  placeholder="Enviar"
                  icon={Send}
                  maxLength={30}
                />
              </div>

              {/* Preview Toggle */}
              <div className="border-t border-gray-100">
                <button
                  onClick={() => setShowSuccessPreview(!showSuccessPreview)}
                  className="w-full flex items-center justify-between px-5 py-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-japhub-gray-light transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Monitor className="h-3.5 w-3.5" />
                    Pré-visualizar página de sucesso
                  </span>
                  <ChevronRight className={`h-3.5 w-3.5 transition-transform duration-200 ${showSuccessPreview ? 'rotate-90' : ''}`} />
                </button>

                {showSuccessPreview && (
                  <div className="px-5 pb-5">
                    <div className="bg-gradient-to-b from-gray-50 to-white border border-gray-200 rounded-xl p-8 text-center">
                      <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-emerald-100 flex items-center justify-center">
                        <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                      </div>
                      <h3 className="text-lg font-semibold text-japhub-black">
                        {settings.successPageTitle || 'Formulário Enviado'}
                      </h3>
                      <p className="text-sm text-japhub-gray-medium mt-2 max-w-sm mx-auto">
                        {settings.thankYouMessage || 'Obrigado! Seu formulário foi enviado com sucesso.'}
                      </p>
                      <div className="mt-6">
                        <span className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-japhub-gray-dark text-white text-sm font-medium rounded-lg shadow-sm">
                          <Send className="h-3.5 w-3.5" />
                          {settings.submitButtonText || 'Enviar'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ═══ COMPORTAMENTO ═══ */}
          <section id="settings-behavior" className="scroll-mt-6">
            <SectionHeader icon={Settings} title="Comportamento" color="orange" />
            <div className="bg-white rounded-xl border border-gray-200 mt-2 p-2">
              <ToggleSwitch
                checked={settings.allowMultipleSubmissions}
                onChange={(v) => updateSetting('allowMultipleSubmissions', v)}
                label="Múltiplas submissões"
                description="Permitir que o mesmo usuário envie mais de uma vez"
                icon={Repeat}
                iconColor="text-gray-400"
              />
              <div className="border-t border-gray-100 mx-3" />
              <ToggleSwitch
                checked={settings.requireAuthentication}
                onChange={(v) => updateSetting('requireAuthentication', v)}
                label="Exigir autenticação"
                description="Apenas usuários logados podem enviar"
                icon={Lock}
                iconColor="text-gray-400"
              />
              <div className="border-t border-gray-100 mx-3" />
              <ToggleSwitch
                checked={settings.showProgressBar}
                onChange={(v) => updateSetting('showProgressBar', v)}
                label="Barra de progresso"
                description="Mostrar progresso de preenchimento no topo"
                icon={BarChart3}
                iconColor="text-gray-400"
              />
            </div>
          </section>

          {/* ═══ REDIRECIONAMENTO ═══ */}
          <section id="settings-redirect" className="scroll-mt-6">
            <SectionHeader icon={ExternalLink} title="Redirecionamento" color="cyan" />
            <div className="bg-white rounded-xl border border-gray-200 p-5 mt-2">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider">
                  <Link2 className="h-3 w-3" />
                  URL após envio
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Globe className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="url"
                    value={settings.redirectUrl}
                    onChange={(e) => updateSetting('redirectUrl', e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-japhub-gray-light border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-400 focus:bg-white transition-all placeholder:text-gray-400 font-mono text-xs"
                    placeholder="https://exemplo.com/obrigado"
                  />
                </div>
                <p className="text-xs text-gray-400 flex items-center gap-1">
                  <RefreshCw className="h-3 w-3" />
                  Redirecionar automaticamente após o envio do formulário (opcional)
                </p>
                {settings.redirectUrl && !settings.redirectUrl.startsWith('http') && (
                  <p className="text-xs text-amber-600 flex items-center gap-1 mt-1">
                    <Shield className="h-3 w-3" />
                    A URL deve começar com http:// ou https://
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Spacer bottom */}
          <div className="h-8" />
        </div>
      </div>
    </div>
  );
};

// Componente auxiliar de header de seção
const SectionHeader: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  color: string;
}> = ({ icon: Icon, title, color }) => {
  const colorMap: Record<string, string> = {
    blue: 'text-japhub-gray-dark',
    emerald: 'text-emerald-600',
    violet: 'text-violet-600',
    orange: 'text-orange-600',
    cyan: 'text-cyan-600',
  };

  return (
    <div className="flex items-center gap-2">
      <Icon className={`h-4 w-4 ${colorMap[color] || 'text-japhub-gray-medium'}`} />
      <h3 className="text-sm font-semibold text-japhub-black">{title}</h3>
    </div>
  );
};

export default FormSettingsPanel;
