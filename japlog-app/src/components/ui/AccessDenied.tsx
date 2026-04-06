import React from 'react';
import { ShieldX, ArrowLeft } from 'lucide-react';
import { redirectTo } from '@japhub/shared';

interface AccessDeniedProps {
  message?: string;
}

export const AccessDenied: React.FC<AccessDeniedProps> = ({
  message = 'Você não tem permissão para acessar este recurso.'
}) => {
  return (
    <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border-0 shadow-card p-8 max-w-md w-full text-center">
        <div className="w-14 h-14 bg-red-50 rounded-xl flex items-center justify-center mx-auto mb-4">
          <ShieldX className="w-7 h-7 text-red-600" />
        </div>
        <h1 className="text-lg font-semibold text-zinc-900 mb-2">Acesso Negado</h1>
        <p className="text-sm text-zinc-500 mb-6">{message}</p>
        <button
          onClick={() => redirectTo.apps()}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-colors font-medium text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Apps
        </button>
      </div>
    </div>
  );
};
