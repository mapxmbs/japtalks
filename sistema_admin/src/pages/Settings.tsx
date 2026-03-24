import React, { useState } from 'react';
import clsx from 'clsx';
import { DesignTokens, PageToolbar } from '@japhub/shared';
import { Settings as SettingsIcon, User, Shield, Bell, Save } from 'lucide-react';

export const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'system' | 'security' | 'notifications'>('profile');
  
  // Estado das configurações
  const [settings, setSettings] = useState({
    profile: {
      name: 'Administrador',
      email: 'admin@japhub.com',
      role: 'admin',
      avatar: ''
    },
    system: {
      siteName: 'JAPHub',
      siteDescription: 'Sistema de Gestão de Formulários',
      primaryColor: '#3b82f6',
      logo: '',
      timezone: 'America/Sao_Paulo',
      language: 'pt-BR'
    },
    security: {
      requireTwoFactor: false,
      sessionTimeout: 30,
      passwordMinLength: 8,
      allowPasswordReset: true,
      maxLoginAttempts: 5
    },
    notifications: {
      emailNotifications: true,
      pushNotifications: true,
      weeklyReports: true,
      formSubmissions: true,
      systemUpdates: true
    }
  });

  const handleSettingChange = (category: string, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category as keyof typeof prev],
        [key]: value
      }
    }));
  };

  const handleSave = () => {
    // Implementar salvamento das configurações
    console.log('Salvando configurações:', settings);
    alert('Configurações salvas com sucesso!');
  };

  const tabs = [
    { id: 'profile', label: 'Perfil', icon: User },
    { id: 'system', label: 'Sistema', icon: SettingsIcon },
    { id: 'security', label: 'Segurança', icon: Shield },
    { id: 'notifications', label: 'Notificações', icon: Bell }
  ];

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
        <PageToolbar
          primaryActionIcon={Save as any}
          primaryActionLabel="Salvar Alterações"
          onPrimaryAction={handleSave}
          showPrimaryAction
        />

        <div className="flex flex-col lg:flex-row gap-4">
          <nav className="lg:w-56 flex-shrink-0">
            <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-2')}>
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={clsx(
                      DesignTokens.animation.transition,
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-inset',
                      isActive ? 'bg-japhub-gray-dark text-white' : 'text-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black'
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.padding, 'flex-1 min-w-0')}>
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-base !text-japhub-black flex items-center gap-2')}>
                <User className="h-5 w-5 text-japhub-gray-dark" strokeWidth={2} />
                Configurações do Perfil
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={settings.profile.email}
                    onChange={(e) => handleSettingChange('profile', 'email', e.target.value)}
                    className={DesignTokens.japhub.form.control}
                  />
                </div>
                
                <div>
                  <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                    Função
                  </label>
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

          {activeTab === 'system' && (
            <div className="space-y-6">
              <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-base !text-japhub-black flex items-center gap-2')}>
                <SettingsIcon className="h-5 w-5 text-japhub-gray-dark" strokeWidth={2} />
                Configurações do Sistema
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>Nome do Site</label>
                  <input
                    type="text"
                    value={settings.system.siteName}
                    onChange={(e) => handleSettingChange('system', 'siteName', e.target.value)}
                    className={DesignTokens.japhub.form.control}
                  />
                </div>
                
                <div>
                  <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                    Fuso Horário
                  </label>
                  <select
                    value={settings.system.timezone}
                    onChange={(e) => handleSettingChange('system', 'timezone', e.target.value)}
                    className={DesignTokens.japhub.form.control}
                  >
                    <option value="America/Sao_Paulo">São Paulo (GMT-3)</option>
                    <option value="America/New_York">Nova York (GMT-5)</option>
                    <option value="Europe/London">Londres (GMT+0)</option>
                    <option value="Asia/Tokyo">Tóquio (GMT+9)</option>
                  </select>
                </div>
                
                <div>
                  <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                    Idioma
                  </label>
                  <select
                    value={settings.system.language}
                    onChange={(e) => handleSettingChange('system', 'language', e.target.value)}
                    className={DesignTokens.japhub.form.control}
                  >
                    <option value="pt-BR">Português (Brasil)</option>
                    <option value="en-US">English (US)</option>
                    <option value="es-ES">Español</option>
                  </select>
                </div>
                
                <div>
                  <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                    Cor Primária
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="color"
                      value={settings.system.primaryColor}
                      onChange={(e) => handleSettingChange('system', 'primaryColor', e.target.value)}
                      className={clsx('w-12 h-10 border border-gray-300', DesignTokens.border.radiusSmall)}
                    />
                    <input
                      type="text"
                      value={settings.system.primaryColor}
                      onChange={(e) => handleSettingChange('system', 'primaryColor', e.target.value)}
                      className={clsx(DesignTokens.japhub.form.control, 'flex-1')}
                    />
                  </div>
                </div>
              </div>
              
              <div>
                <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                  Descrição do Site
                </label>
                <textarea
                  value={settings.system.siteDescription}
                  onChange={(e) => handleSettingChange('system', 'siteDescription', e.target.value)}
                  className={DesignTokens.japhub.form.control}
                  rows={3}
                />
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-base !text-japhub-black flex items-center gap-2')}>
                <Shield className="h-5 w-5 text-japhub-gray-dark" strokeWidth={2} />
                Configurações de Segurança
              </h2>
              <div className="space-y-4">
                <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall, 'flex items-center justify-between')}>
                  <div>
                    <h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Autenticação de Dois Fatores</h3>
                    <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Adicionar uma camada extra de segurança</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.security.requireTwoFactor}
                    onChange={(e) => handleSettingChange('security', 'requireTwoFactor', e.target.checked)}
                    className="h-4 w-4 rounded-lg border-gray-300 text-japhub-gray-dark accent-japhub-gray-dark focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                      Timeout da Sessão (minutos)
                    </label>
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
                    <label className={clsx(DesignTokens.typography.label, '!text-japhub-black block mb-2')}>
                      Tamanho Mínimo da Senha
                    </label>
                    <input
                      type="number"
                      value={settings.security.passwordMinLength}
                      onChange={(e) => handleSettingChange('security', 'passwordMinLength', parseInt(e.target.value))}
                      className={DesignTokens.japhub.form.control}
                      min="6"
                      max="32"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-base !text-japhub-black flex items-center gap-2')}>
                <Bell className="h-5 w-5 text-japhub-gray-dark" strokeWidth={2} />
                Configurações de Notificações
              </h2>
              <div className="space-y-4">
                {Object.entries(settings.notifications).map(([key, value]) => (
                  <div key={key} className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall, 'flex items-center justify-between')}>
                    <div>
                      <h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black capitalize')}>{key.replace(/([A-Z])/g, ' $1').toLowerCase()}</h3>
                      <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                        {key === 'emailNotifications' && 'Receber notificações por email'}
                        {key === 'pushNotifications' && 'Receber notificações push no navegador'}
                        {key === 'weeklyReports' && 'Relatórios semanais por email'}
                        {key === 'formSubmissions' && 'Notificar sobre novas submissões'}
                        {key === 'systemUpdates' && 'Notificar sobre atualizações do sistema'}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={value as boolean}
                      onChange={(e) => handleSettingChange('notifications', key, e.target.checked)}
                      className="h-4 w-4 rounded-lg border-gray-300 text-japhub-gray-dark accent-japhub-gray-dark focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        </div>
    </div>
  );
};
