import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Package, Wallet } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useModuleSidebar } from '../hooks/useModuleSidebar';

const MODULE_ICONS: Record<string, React.ComponentType<any>> = {
  jappay: Wallet,
  'cost-centers': Building2,
  japreceive: Package,
};

const MODULE_DESCRIPTIONS: Record<string, string> = {
  jappay: 'Fluxo integrado de contas a pagar, compliance e dashboard financeiro.',
  'cost-centers': 'Visão do gestor por departamento, saldos e orçamentos.',
  japreceive: 'Gestão de cobrança, metas e desempenho de colaboradores.',
};

const MODULE_THEME: Record<string, { iconBg: string; iconText: string; border: string; accent: string }> = {
  jappay: {
    iconBg: 'bg-fuchsia-100',
    iconText: 'text-fuchsia-700',
    border: 'border-fuchsia-200',
    accent: 'text-fuchsia-600',
  },
  'cost-centers': {
    iconBg: 'bg-blue-100',
    iconText: 'text-blue-700',
    border: 'border-blue-200',
    accent: 'text-blue-600',
  },
  japreceive: {
    iconBg: 'bg-emerald-100',
    iconText: 'text-emerald-700',
    border: 'border-emerald-200',
    accent: 'text-emerald-600',
  },
};

export const ModuleSelectorPage: React.FC = () => {
  const navigate = useNavigate();
  const { filteredModules, getFirstAvailableRoute, isLoading } = useModuleSidebar();

  const handleModuleClick = (moduleId: string, event: React.MouseEvent<HTMLButtonElement>) => {
    const colors = {
      jappay: ['#C00074', '#8E3B72', '#099268'],
      'cost-centers': ['#2563EB', '#1E40AF', '#3B82F6'],
      japreceive: ['#059669', '#047857', '#10B981'],
    };
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;
    confetti({
      particleCount: 34,
      spread: 56,
      origin: { x, y },
      colors: colors[moduleId as keyof typeof colors] || colors.jappay,
      ticks: 170,
      gravity: 1,
      decay: 0.93,
      startVelocity: 24,
    });

    const targetModule = filteredModules.find((m) => m.id === moduleId);
    if (!targetModule) return;
    const firstRoute = getFirstAvailableRoute(targetModule);
    setTimeout(() => navigate(firstRoute), 180);
  };

  if (isLoading) {
    return (
      <section className="space-y-4">
        <div>
          <h2 className="text-[34px] leading-tight font-extrabold tracking-tight text-japhub-black">Selecione um módulo</h2>
          <p className="text-sm text-japhub-gray-medium mt-1">Escolha o módulo que deseja acessar</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-card">
          <p className="text-sm text-japhub-gray-medium">Carregando módulos...</p>
        </div>
      </section>
    );
  }

  if (filteredModules.length === 0) {
    return (
      <section className="space-y-4">
        <div>
          <h2 className="text-[34px] leading-tight font-extrabold tracking-tight text-japhub-black">Selecione um módulo</h2>
          <p className="text-sm text-japhub-gray-medium mt-1">Escolha o módulo que deseja acessar</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-card">
          <p className="text-base font-semibold text-japhub-black">Sem acesso aos módulos</p>
          <p className="text-sm text-japhub-gray-medium mt-1">Entre em contato com o administrador para liberar permissões.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-[34px] leading-tight font-extrabold tracking-tight text-japhub-black">Selecione um módulo</h2>
        <p className="text-sm text-japhub-gray-medium mt-1">Escolha o módulo que deseja acessar</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredModules.map((module) => {
          const Icon = MODULE_ICONS[module.id] || Wallet;
          const theme = MODULE_THEME[module.id] || MODULE_THEME.jappay;
          const description = MODULE_DESCRIPTIONS[module.id] || '';
          const sectionsCount = module.routes.filter((route) => route.hasAccess !== false).length;

          return (
            <button
              key={module.id}
              type="button"
              onClick={(e) => handleModuleClick(module.id, e)}
              className={`group w-full text-left rounded-2xl border ${theme.border} bg-white p-5 shadow-card hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme.iconBg}`}>
                  <Icon className={`w-5 h-5 ${theme.iconText}`} />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-japhub-gray-medium">Acessar</span>
              </div>

              <h3 className="text-[32px] leading-none font-extrabold tracking-tight text-japhub-black mb-2">{module.label}</h3>
              <p className="text-sm text-japhub-gray-medium min-h-[42px]">{description}</p>

              <div className="mt-4">
                <span className={`text-xs font-semibold ${theme.accent}`}>
                  {sectionsCount} {sectionsCount === 1 ? 'seção' : 'seções'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};









