import React from 'react';
import { ExternalLink, DollarSign } from 'lucide-react';
import { APP_CONFIG } from '@japhub/shared';

export const AppsJapfinance: React.FC = () => {
  const japfinanceUrl = APP_CONFIG.JAPFINANCE_URL || 'http://localhost:5176';

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-white" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-japhub-black">JAPFinance Admin</h1>
            <p className="text-sm text-japhub-gray-medium">Contas a pagar, compliance e dashboard financeiro</p>
          </div>
        </div>
        <p className="text-sm text-japhub-gray-medium mb-6">
          Painel de configurações e administração do JAPFinance. Acesse o aplicativo para gestão financeira, orçamentos e módulos relacionados.
        </p>
        <a
          href={japfinanceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <ExternalLink className="w-4 h-4" />
          Abrir JAPFinance
        </a>
      </div>
    </div>
  );
};
