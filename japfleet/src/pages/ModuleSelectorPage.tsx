import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { LucideProps } from 'lucide-react';
import { Car, Package, Ship, Truck } from 'lucide-react';
import clsx from 'clsx';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { DesignTokens } from '@japhub/shared';
import { LoadingView } from '../components/ui/LoadingView';

const MODULE_ICONS: Record<string, React.ComponentType<LucideProps>> = {
  japfleet: Car,
  japdistribution: Package,
  japdock: Ship,
  japload: Truck,
};

const MODULE_COLORS: Record<string, { bg: string; border: string }> = {
  japfleet: {
    bg: 'bg-zinc-900',
    border: 'border-zinc-900',
  },
  japdistribution: {
    bg: 'bg-zinc-900',
    border: 'border-zinc-900',
  },
  japdock: {
    bg: 'bg-zinc-900',
    border: 'border-zinc-900',
  },
  japload: {
    bg: 'bg-zinc-900',
    border: 'border-zinc-900',
  },
};

const MODULE_DESCRIPTIONS: Record<string, string> = {
  japfleet: 'Gestão de frotas, manutenção preventiva e controle de veículos.',
  japdistribution: 'Módulo em desenvolvimento. Em breve.',
  japdock: 'Módulo em desenvolvimento. Em breve.',
  japload: 'Módulo em desenvolvimento. Em breve.',
};

export const ModuleSelectorPage: React.FC = () => {
  const navigate = useNavigate();
  const { filteredModules, getFirstAvailableRoute, isLoading } = useModuleSidebar();

  const handleModuleClick = (moduleId: string) => {
    const module = filteredModules.find((m) => m.id === moduleId);
    if (module && module.enabled) {
      navigate(getFirstAvailableRoute(module));
    }
  };

  if (isLoading) {
    return <LoadingView />;
  }

  if (filteredModules.length === 0) {
    return (
      <div className="rounded-xl border-0 bg-white shadow-card p-8 sm:p-10 text-center">
        <div className="w-14 h-14 rounded-xl bg-zinc-100 border-0 flex items-center justify-center mx-auto mb-4">
          <Car className="w-7 h-7 text-zinc-500" />
        </div>
        <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-2 text-zinc-900')}>Sem acesso aos módulos</h2>
        <p className={clsx(DesignTokens.typography.bodySmall, 'mx-auto max-w-md text-zinc-500')}>
          Você não tem permissão para acessar nenhum módulo. Entre em contato com o administrador do sistema.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className={clsx(DesignTokens.typography.pageTitle, 'text-zinc-900')}>Selecione um módulo</h2>
        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 text-zinc-500')}>
          Escolha o módulo que deseja acessar
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filteredModules.map((module) => {
          const Icon = MODULE_ICONS[module.id] || Car;
          const colors = MODULE_COLORS[module.id] || MODULE_COLORS.japfleet;
          const description = MODULE_DESCRIPTIONS[module.id] || '';
          const enabled = module.enabled;

          if (!enabled) {
            return (
              <div
                key={module.id}
                className="flex flex-col items-center text-center rounded-2xl border-0 bg-white p-5 sm:p-6 shadow-card opacity-60 cursor-not-allowed"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-zinc-100 border-0">
                  <Icon className="w-6 h-6 text-zinc-500" strokeWidth={2} />
                </div>
                <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1 text-zinc-900')}>{module.label}</h3>
                <p className={clsx(DesignTokens.typography.bodySmall, 'leading-relaxed text-zinc-500')}>
                  {description}
                </p>
                <span
                  className={clsx(
                    DesignTokens.typography.label,
                    'mt-2 rounded-full bg-zinc-100 px-2.5 py-0.5 text-zinc-500',
                  )}
                >
                  Em breve
                </span>
              </div>
            );
          }

          return (
            <button
              key={module.id}
              type="button"
              onClick={() => handleModuleClick(module.id)}
              className="flex flex-col items-center text-center rounded-2xl border-0 bg-white p-5 sm:p-6 shadow-card transition-all duration-200 hover:border-zinc-900/30 hover:bg-zinc-50/60 hover:shadow-card-hover focus:outline-none focus:ring-2 focus:ring-zinc-900/30 focus:ring-offset-2"
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${colors.bg} border border-zinc-900/20`}
              >
                <Icon className="w-6 h-6 text-white" strokeWidth={2} />
              </div>
              <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1 text-zinc-900')}>{module.label}</h3>
              <p className={clsx(DesignTokens.typography.bodySmall, 'leading-relaxed text-zinc-500')}>
                {description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
