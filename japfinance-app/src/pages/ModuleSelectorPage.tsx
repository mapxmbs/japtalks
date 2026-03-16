import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, Building2 } from 'lucide-react';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { LoadingSpinner } from '@japhub/shared';

const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  jappay: Wallet,
  'cost-centers': Building2,
};

const MODULE_COLORS: Record<string, { bg: string; border: string }> = {
  jappay: {
    bg: 'bg-japhub-gray-dark',
    border: 'border-japhub-gray-dark',
  },
  'cost-centers': {
    bg: 'bg-japhub-gray-dark',
    border: 'border-japhub-gray-dark',
  },
};

const MODULE_DESCRIPTIONS: Record<string, string> = {
  jappay: 'Fluxo integrado de contas a pagar, compliance e dashboard financeiro.',
  'cost-centers': 'Visão do gestor por departamento, saldos e orçamentos.',
};

export const ModuleSelectorPage: React.FC = () => {
  const navigate = useNavigate();
  const { filteredModules, getFirstAvailableRoute, isLoading } = useModuleSidebar();

  const handleModuleClick = (moduleId: string) => {
    const module = filteredModules.find((m) => m.id === moduleId);
    if (module) {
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
          <Wallet className="w-7 h-7 text-japhub-gray-medium" />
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
      {/* Título da seção — padrão design system (H2 seção) */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-japhub-text">
          Selecione um módulo
        </h2>
        <p className="text-sm text-japhub-gray-medium mt-0.5">
          Escolha o módulo que deseja acessar
        </p>
      </div>

      {/* Cards de módulos — padrão JAPForm: rounded-xl, border-gray-200, shadow-sm */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filteredModules.map((module) => {
          const Icon = MODULE_ICONS[module.id] || Wallet;
          const colors = MODULE_COLORS[module.id] || MODULE_COLORS.jappay;
          const description = MODULE_DESCRIPTIONS[module.id] || '';

          return (
            <button
              key={module.id}
              type="button"
              onClick={() => handleModuleClick(module.id)}
              className="flex flex-col items-center text-center rounded-xl border-2 border-gray-200 bg-[#ffffff] p-5 sm:p-6 shadow-card transition-all duration-200 hover:border-japhub-gray-dark hover:bg-japhub-gray-light/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:ring-offset-2"
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${colors.bg} shadow-sm`}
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
