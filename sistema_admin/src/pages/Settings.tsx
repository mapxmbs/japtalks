import React, { useState } from 'react';
import clsx from 'clsx';
import { DesignTokens, PageToolbar, type PageToolbarProps } from '@japhub/shared';
import { User, Shield, Bell, Save, Check, X } from 'lucide-react';

type SettingsTab = 'profile' | 'security' | 'notifications';

const NOTIFICATION_LABELS: Record<string, { title: string; description: string }> = {
  emailNotifications: { title: 'Notificações por Email', description: 'Receber notificações por email' },
  pushNotifications: { title: 'Notificações Push', description: 'Receber notificações push no navegador' },
  weeklyReports: { title: 'Relatórios Semanais', description: 'Relatórios semanais por email' },
  formSubmissions: { title: 'Submissões de Formulários', description: 'Notificar sobre novas submissões' },
  systemUpdates: { title: 'Atualizações do Sistema', description: 'Notificar sobre atualizações do sistema' },
};

export const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  const [settings, setSettings] = useState({
    profile: {
      name: 'Administrador',
      email: 'admin@japhub.com',
      role: 'admin',
      avatar: '',
    },
    security: {
      requireTwoFactor: false,
      sessionTimeout: 30,
      passwordMinLength: 8,
      allowPasswordReset: true,
      maxLoginAttempts: 5,
    },
    notifications: {
      emailNotifications: true,
      pushNotifications: true,
      weeklyReports: true,
      formSubmissions: true,
      systemUpdates: true,
    },
  });

  const handleSettingChange = (category: string, key: string, value: any) => {
    setSettings((prev) => ({
      ...prev,
      [category]: {
        ...prev[category as keyof typeof prev],
        [key]: value,
      },
    }));
  };

  const handleSave = () => {
    console.log('Salvando configurações:', settings);
    alert('Configurações salvas com sucesso!');
  };

  const filterOptions: PageToolbarProps['filters'] = [
    { id: 'profile', label: 'Perfil', icon: User as any },
    { id: 'security', label: 'Segurança', icon: Shield as any },
    { id: 'notifications', label: 'Notificações', icon: Bell as any },
  ];

  const toggleBtnClass = (enabled: boolean) =>
    clsx(
      'flex h-10 w-10 items-center justify-center',
      DesignTokens.border.radius,
      DesignTokens.animation.transition,
      enabled
        ? 'bg-japhub-gray-dark text-white shadow-md'
        : 'bg-white ring-1 ring-zinc-300 text-zinc-600 shadow-sm hover:bg-zinc-50 hover:ring-zinc-400',
    );

  const toggleCardClass = (enabled: boolean) =>
    clsx(
      'flex items-center justify-between p-4 ring-1 shadow-sm cursor-pointer',
      DesignTokens.border.radius,
      DesignTokens.animation.transition,
      enabled
        ? 'ring-japhub-gray-dark bg-japhub-gray-dark/5 shadow-md'
        : 'ring-zinc-200/70 bg-white hover:ring-zinc-300 hover:shadow-md',
    );

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        filters={filterOptions}
        activeFilter={activeTab}
        onFilterChange={(id) => setActiveTab(id as SettingsTab)}
      />

      <section className={clsx(DesignTokens.japhub.card.base, DesignTokens.card.padding, 'min-w-0')}>
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <div>
              <h2 className={clsx(DesignTokens.typography.cardTitle, 'flex items-center gap-2.5')}>
                <span className={clsx('flex h-8 w-8 items-center justify-center bg-japhub-gray-dark/10', DesignTokens.border.radiusSmall)}>
                  <User className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                </span>
                Configurações do Perfil
              </h2>
              <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mt-1 ml-[2.625rem]')}>
                Gerencie suas informações pessoais e preferências de conta
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>Nome Completo</label>
                <input
                  type="text"
                  value={settings.profile.name}
                  onChange={(e) => handleSettingChange('profile', 'name', e.target.value)}
                  className={DesignTokens.japhub.form.control}
                />
              </div>

              <div>
                <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>Email</label>
                <input
                  type="email"
                  value={settings.profile.email}
                  onChange={(e) => handleSettingChange('profile', 'email', e.target.value)}
                  className={DesignTokens.japhub.form.control}
                />
              </div>

              <div>
                <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>Função</label>
                <select
                  value={settings.profile.role}
                  onChange={(e) => handleSettingChange('profile', 'role', e.target.value)}
                  className={DesignTokens.japhub.form.control}
                >
                  <option value="admin">Administrador</option>
                  <option value="user">Usuário</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6">
            <div>
              <h2 className={clsx(DesignTokens.typography.cardTitle, 'flex items-center gap-2.5')}>
                <span className={clsx('flex h-8 w-8 items-center justify-center bg-japhub-gray-dark/10', DesignTokens.border.radiusSmall)}>
                  <Shield className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                </span>
                Configurações de Segurança
              </h2>
              <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mt-1 ml-[2.625rem]')}>
                Controle de autenticação e políticas de acesso
              </p>
            </div>

            <div className="space-y-3">
              <label className={toggleCardClass(settings.security.requireTwoFactor)}>
                <div>
                  <p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Autenticação de Dois Fatores</p>
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Adicionar uma camada extra de segurança</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSettingChange('security', 'requireTwoFactor', !settings.security.requireTwoFactor)}
                  className={toggleBtnClass(settings.security.requireTwoFactor)}
                >
                  {settings.security.requireTwoFactor ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                </button>
              </label>

              <label className={toggleCardClass(settings.security.allowPasswordReset)}>
                <div>
                  <p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Permitir Redefinição de Senha</p>
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Usuários podem redefinir a senha por email</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSettingChange('security', 'allowPasswordReset', !settings.security.allowPasswordReset)}
                  className={toggleBtnClass(settings.security.allowPasswordReset)}
                >
                  {settings.security.allowPasswordReset ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                </button>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>Timeout da Sessão (min)</label>
                <input
                  type="number"
                  value={settings.security.sessionTimeout}
                  onChange={(e) => handleSettingChange('security', 'sessionTimeout', parseInt(e.target.value))}
                  className={DesignTokens.japhub.form.control}
                  min="5"
                  max="480"
                />
              </div>

              <div>
                <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>Tamanho Mínimo da Senha</label>
                <input
                  type="number"
                  value={settings.security.passwordMinLength}
                  onChange={(e) => handleSettingChange('security', 'passwordMinLength', parseInt(e.target.value))}
                  className={DesignTokens.japhub.form.control}
                  min="6"
                  max="32"
                />
              </div>

              <div>
                <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>Máx. Tentativas de Login</label>
                <input
                  type="number"
                  value={settings.security.maxLoginAttempts}
                  onChange={(e) => handleSettingChange('security', 'maxLoginAttempts', parseInt(e.target.value))}
                  className={DesignTokens.japhub.form.control}
                  min="1"
                  max="20"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <div>
              <h2 className={clsx(DesignTokens.typography.cardTitle, 'flex items-center gap-2.5')}>
                <span className={clsx('flex h-8 w-8 items-center justify-center bg-japhub-gray-dark/10', DesignTokens.border.radiusSmall)}>
                  <Bell className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                </span>
                Configurações de Notificações
              </h2>
              <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mt-1 ml-[2.625rem]')}>
                Escolha quais notificações deseja receber
              </p>
            </div>

            <div className="space-y-3">
              {Object.entries(settings.notifications).map(([key, value]) => {
                const meta = NOTIFICATION_LABELS[key];
                return (
                  <label key={key} className={toggleCardClass(value)}>
                    <div>
                      <p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{meta.title}</p>
                      <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>{meta.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSettingChange('notifications', key, !value)}
                      className={toggleBtnClass(value)}
                    >
                      {value ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                    </button>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="pt-2">
        <button
          type="button"
          onClick={handleSave}
          className={clsx(DesignTokens.japhub.button.primary, 'w-full')}
        >
          <Save className="h-4 w-4" strokeWidth={2} />
          <span>Salvar Alterações</span>
        </button>
      </div>
    </div>
  );
};
