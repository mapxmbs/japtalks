import React from 'react';
import { ShieldX, ArrowLeft } from 'lucide-react';
import { redirectTo } from '@japhub/shared';

interface AccessDeniedProps {
  message?: string;
}

export const AccessDenied: React.FC<AccessDeniedProps> = ({
  message = 'Você não tem permissão para acessar o JapStation.',
}) => {
  return (
    <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-100">
          <ShieldX className="w-8 h-8 text-red-600" />
        </div>
        <h1 className="text-xl font-bold text-japhub-text mb-2">Acesso negado</h1>
        <p className="text-japhub-gray-medium mb-6">{message}</p>
        <p className="text-xs text-gray-500 mb-4">Redirecionando para o seletor de aplicativos...</p>
        <button
          onClick={() => redirectTo.apps('japstation')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-japhub-gray-dark text-white rounded-xl hover:bg-japhub-black transition-colors font-medium text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Apps
        </button>
      </div>
    </div>
  );
};
