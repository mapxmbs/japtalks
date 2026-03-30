import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { JapHubLoadingView } from '@japhub/shared';
import { icons } from '@/config/icons';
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
    <JapHubLoadingView
      variant="fullscreen"
      logoSrc={icons.logoJaphub}
      message="Abrindo documento..."
      className="min-h-screen bg-gray-50"
      textClassName="text-gray-700 font-medium"
    />
  );
};
