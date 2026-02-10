import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Package, Ship, Truck, ArrowLeft } from 'lucide-react';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { redirectTo } from '@japhub/shared';

const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  japfleet: Car,
  japdistribution: Package,
  japdock: Ship,
  japload: Truck,
};

const MODULE_COLORS: Record<string, { gradient: string; border: string; bar: string }> = {
  japfleet: {
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    border: '#F59E0B',
    bar: '#F59E0B',
  },
  japdistribution: {
    gradient: 'linear-gradient(135deg, #6B7280 0%, #4B5563 100%)',
    border: '#9CA3AF',
    bar: '#6B7280',
  },
  japdock: {
    gradient: 'linear-gradient(135deg, #6B7280 0%, #4B5563 100%)',
    border: '#9CA3AF',
    bar: '#6B7280',
  },
  japload: {
    gradient: 'linear-gradient(135deg, #6B7280 0%, #4B5563 100%)',
    border: '#9CA3AF',
    bar: '#6B7280',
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
  const { filteredModules, getFirstAvailableRoute } = useModuleSidebar();

  const handleModuleClick = (moduleId: string, event: React.MouseEvent<HTMLButtonElement>) => {
    const module = filteredModules.find((m) => m.id === moduleId);
    if (!module) return;
    const firstRoute = getFirstAvailableRoute(module);
    navigate(firstRoute);
  };

  const handleReturnToApps = () => {
    redirectTo.apps('vehicle');
  };

  return (
    <div className="min-h-screen p-8 bg-gradient-to-b from-japhub-gray-light to-white">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 px-6 py-4 rounded-lg flex items-center justify-between bg-white border border-neutral-200">
          <button
            onClick={handleReturnToApps}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <ArrowLeft className="w-5 h-5 text-japhub-gray-medium" />
            <span className="text-japhub-gray-medium">Voltar para seleção de aplicativos</span>
          </button>
        </div>
        <div className="mb-12">
          <h1 className="text-5xl font-bold mb-2 text-japhub-black">Selecione um Módulo</h1>
          <p className="text-lg text-japhub-gray-medium">Escolha o módulo que deseja acessar</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {filteredModules.map((module, index) => {
            const Icon = MODULE_ICONS[module.id] ?? Car;
            const colors = MODULE_COLORS[module.id] ?? MODULE_COLORS.japfleet;
            const description = MODULE_DESCRIPTIONS[module.id] ?? '';
            const enabled = module.enabled;

            return (
              <button
                key={module.id}
                onClick={(e) => enabled && handleModuleClick(module.id, e)}
                disabled={!enabled}
                className={`relative bg-white rounded-2xl shadow-lg p-8 text-center transition-all duration-200 flex flex-col items-center ${
                  enabled
                    ? 'hover:shadow-2xl hover:-translate-y-1 cursor-pointer border-2'
                    : 'opacity-70 cursor-not-allowed border-2 border-neutral-200'
                }`}
                style={enabled ? { borderColor: colors.border } : undefined}
              >
                <div
                  className="w-20 h-20 rounded-xl flex items-center justify-center mb-6 shadow-md"
                  style={{ background: colors.gradient }}
                >
                  <Icon className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-2 text-japhub-black">{module.label}</h3>
                <p className="text-base text-japhub-gray-medium">{description}</p>
                {!enabled && (
                  <span className="mt-3 text-xs font-semibold text-japhub-gray-medium bg-japhub-gray-light px-3 py-1 rounded-full">
                    Em breve
                  </span>
                )}
                {enabled && (
                  <div
                    className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl"
                    style={{ backgroundColor: colors.bar }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
