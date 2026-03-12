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
    <div className="min-h-screen bg-[#F0EFEE] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldX className="w-8 h-8 text-red-600" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Acesso Negado</h1>
        <p className="text-gray-600 mb-6">{message}</p>
        <button
          onClick={() => redirectTo.apps()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Apps
        </button>
      </div>
    </div>
  );
};
