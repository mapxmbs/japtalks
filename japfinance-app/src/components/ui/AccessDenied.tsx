import { redirectTo } from '@japhub/shared';
import { ShieldAlert } from 'lucide-react';
import { Button } from './Button';

interface AccessDeniedProps {
  message?: string;
}

export const AccessDenied = ({ message }: AccessDeniedProps) => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-japhub-gray-light px-6 text-center">
      <div className="relative max-w-xl space-y-4 rounded-3xl border border-neutral-200 bg-white px-10 py-12 shadow-2xl">
        <div className="inline-flex items-center justify-center rounded-full border border-error-200 bg-error-50 p-4 text-error-700 shadow-sm">
          <ShieldAlert className="h-7 w-7" strokeWidth={1.6} />
        </div>
        <h2 className="font-sans text-3xl font-semibold text-japhub-black">Acesso restrito ao JAPFinance</h2>
        <p className="text-sm text-japhub-gray-medium">
          {message ?? 'Solicite acesso ao módulo de Contas a Pagar para continuar. Estamos redirecionando você para o seletor de aplicações.'}
        </p>
        <Button onClick={() => redirectTo.apps('japfinance')} size="md">
          Ir para o JAPHub
        </Button>
      </div>
    </div>
  );
};

