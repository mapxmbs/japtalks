import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Package, Ship, Truck } from 'lucide-react';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { LoadingSpinner } from '@japhub/shared';

const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  japfleet: Car,
  japdistribution: Package,
  japdock: Ship,
  japload: Truck,
};

const MODULE_COLORS: Record<string, { bg: string; border: string }> = {
  japfleet: {
    bg: 'bg-japhub-gray-dark',
    border: 'border-japhub-gray-dark',
  },
  japdistribution: {
    bg: 'bg-japhub-gray-dark',
    border: 'border-japhub-gray-dark',
  },
  japdock: {
    bg: 'bg-japhub-gray-dark',
    border: 'border-japhub-gray-dark',
  },
  japload: {
    bg: 'bg-japhub-gray-dark',
    border: 'border-japhub-gray-dark',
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
    return (
      <div className="flex items-center justify-center min-h-[280px] bg-japhub-gray-light rounded-xl border border-gray-200">
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="md" color="gray" />
          <p className="text-sm font-medium text-japhub-gray-medium">
            Carregando módulos...
          </p>
        </div>
      </div>
    );
  }

  if (filteredModules.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-[#ffffff] shadow-card p-8 sm:p-10 text-center">
        <div className="w-14 h-14 rounded-xl bg-japhub-gray-light border border-gray-200 flex items-center justify-center mx-auto mb-4">
          <Car className="w-7 h-7 text-japhub-gray-medium" />
        </div>
        <h2 className="text-xl font-bold text-japhub-text mb-2">
          Sem acesso aos módulos
        </h2>
        <p className="text-sm text-japhub-gray-medium max-w-md mx-auto">
          Você não tem permissão para acessar nenhum módulo. Entre em contato com o administrador do sistema.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-japhub-text">
          Selecione um módulo
        </h2>
        <p className="text-sm text-japhub-gray-medium mt-0.5">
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
                className="flex flex-col items-center text-center rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-md opacity-50 cursor-not-allowed"
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-japhub-gray-light border border-gray-200">
                  <Icon className="w-6 h-6 text-japhub-gray-medium" strokeWidth={2} />
                </div>
                <h3 className="text-lg font-semibold text-japhub-text mb-1">
                  {module.label}
                </h3>
                <p className="text-sm text-japhub-gray-medium leading-relaxed">
                  {description}
                </p>
                <span className="mt-2 text-xs font-medium text-japhub-gray-medium bg-japhub-gray-light px-2.5 py-0.5 rounded-full">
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
              className="flex flex-col items-center text-center rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-md transition-all duration-200 hover:border-japhub-gray-dark/30 hover:bg-japhub-gray-light/60 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:ring-offset-2"
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${colors.bg} border border-japhub-gray-dark/20`}
              >
                <Icon className="w-6 h-6 text-white" strokeWidth={2} />
              </div>
              <h3 className="text-lg font-semibold text-japhub-text mb-1">
                {module.label}
              </h3>
              <p className="text-sm text-japhub-gray-medium leading-relaxed">
                {description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
