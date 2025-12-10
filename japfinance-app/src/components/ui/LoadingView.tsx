interface LoadingViewProps {
  message?: string;
}

export const LoadingView = ({ message = 'Carregando JAPFinance...' }: LoadingViewProps) => {
  return (
    <div 
      className="flex min-h-screen flex-col items-center justify-center gap-6 bg-japhub-gray-light px-4"
      role="status"
      aria-live="polite"
      aria-label="Carregando aplicação"
    >
      <div className="relative h-20 w-20">
        <div 
          className="absolute inset-0 animate-[spin_1.8s_linear_infinite] rounded-full border-[3px] border-japhub-gray-light border-t-japhub-gray-dark"
          aria-hidden="true"
        />
        <div 
          className="absolute inset-4 animate-[spin_2.4s_linear_infinite_reverse] rounded-full border-[3px] border-neutral-200 border-t-neutral-400"
          aria-hidden="true"
        />
      </div>
      <div className="text-center space-y-2">
        <h2 className="font-sans text-2xl font-semibold text-japhub-black">
          Sistema Integrado de Contas a Pagar
        </h2>
        <p className="max-w-md text-sm text-japhub-gray-medium mx-auto">{message}</p>
      </div>
    </div>
  );
};

