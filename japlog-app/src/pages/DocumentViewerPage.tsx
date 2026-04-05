import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { vehicleApi } from '@/services/vehicleApi';

/**
 * Página mínima que abre em nova aba ao clicar em "Visualizar".
 * Mostra "Abrindo documento..." na hora e busca a URL (ou blob) em background,
 * depois redireciona para o documento. Assim a aba abre instantaneamente.
 */
export const DocumentViewerPage: React.FC = () => {
  const { fileId } = useParams<{ fileId: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileId) {
      setError('ID do documento não informado.');
      return;
    }

    let revoked = false;

    vehicleApi
      .loadDocumentAndRedirect(fileId)
      .catch((e) => {
        if (!revoked) setError(e?.message || 'Erro ao abrir documento');
      });

    return () => {
      revoked = true;
    };
  }, [fileId]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="text-center">
          <p className="text-red-600 font-medium">{error}</p>
          <button
            type="button"
            onClick={() => window.close()}
            className="mt-4 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm font-medium"
          >
            Fechar aba
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="text-center">
        <div className="inline-block w-10 h-10 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mb-4" />
        <p className="text-gray-700 font-medium">Abrindo documento...</p>
      </div>
    </div>
  );
};
