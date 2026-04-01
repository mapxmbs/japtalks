import { icons } from '../../config/icons';

interface LoadingViewProps {
  /** Usa altura do container em vez de tela cheia (para dentro de layouts). */
  inline?: boolean;
}

/** Tela de carregamento padronizada JAPHub: cubinho/logo girando. */
export const LoadingView = ({ inline }: LoadingViewProps = {}) => (
  <div
    className={`flex flex-col items-center justify-center px-4 font-sans ${
      inline ? 'min-h-[400px]' : 'min-h-screen bg-japhub-gray-light'
    }`}
    role="status"
    aria-live="polite"
    aria-label="Carregando aplicação"
  >
    <div className="text-center">
      <img
        src={icons.logoJaphub}
        alt=""
        className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
        aria-hidden
      />
      <p className="text-japhub-text text-sm font-medium">Carregando...</p>
    </div>
  </div>
);
