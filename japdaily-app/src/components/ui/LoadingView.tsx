import { icons } from '../../config/icons';

interface LoadingViewProps {
  inline?: boolean;
  message?: string;
}

export const LoadingView = ({ inline, message = 'Carregando...' }: LoadingViewProps) => (
  <div
    className={`flex flex-col items-center justify-center px-6 font-sans ${
      inline ? 'min-h-[400px]' : 'min-h-screen bg-neutral-100'
    }`}
    role="status"
    aria-live="polite"
    aria-label={message}
  >
    <div className="text-center">
      <img
        src={icons.logoJaphub}
        alt=""
        className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
        aria-hidden
      />
      <p className="text-sm font-medium text-zinc-600">{message}</p>
    </div>
  </div>
);
