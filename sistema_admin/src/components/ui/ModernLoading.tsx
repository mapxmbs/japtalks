import React from 'react';
import { Loader2 } from 'lucide-react';

interface ModernLoadingProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  text?: string;
  fullScreen?: boolean;
}

const sizeMap = {
  sm: { spinner: 'h-8 w-8', text: 'text-sm', dots: 'h-2 w-2' },
  md: { spinner: 'h-12 w-12', text: 'text-base', dots: 'h-2.5 w-2.5' },
  lg: { spinner: 'h-16 w-16', text: 'text-lg', dots: 'h-3 w-3' },
  xl: { spinner: 'h-20 w-20', text: 'text-xl', dots: 'h-4 w-4' }
};

export const ModernLoading: React.FC<ModernLoadingProps> = ({
  size = 'lg',
  text = 'Carregando...',
  fullScreen = true
}) => {
  const sizes = sizeMap[size];

  const content = (
    <div className="flex flex-col items-center justify-center gap-6">
      {/* Logo/Icon com Gradiente */}
      <div className="relative">
        {/* Círculo de fundo com pulso */}
        <div className={`absolute inset-0 ${sizes.spinner} bg-gradient-to-br from-blue-500 to-purple-500 rounded-full opacity-20 animate-ping`}></div>
        
        {/* Círculo principal com gradiente */}
        <div className={`relative ${sizes.spinner} bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center shadow-xl`}>
          <Loader2 className="h-1/2 w-1/2 text-white animate-spin" style={{ animationDuration: '1s' }} />
        </div>
      </div>

      {/* Texto com animação */}
      <div className="flex flex-col items-center gap-3">
        <p className={`${sizes.text} font-semibold text-japhub-text animate-pulse`}>
          {text}
        </p>
        
        {/* Dots animados */}
        <div className="flex gap-2">
          <div className={`${sizes.dots} bg-blue-600 rounded-full animate-bounce`} style={{ animationDelay: '0ms', animationDuration: '1s' }}></div>
          <div className={`${sizes.dots} bg-purple-600 rounded-full animate-bounce`} style={{ animationDelay: '150ms', animationDuration: '1s' }}></div>
          <div className={`${sizes.dots} bg-pink-600 rounded-full animate-bounce`} style={{ animationDelay: '300ms', animationDuration: '1s' }}></div>
        </div>
      </div>

      {/* Texto secundário */}
      <p className="text-sm text-gray-500 animate-pulse">
        Aguarde um momento...
      </p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center" style={{ backgroundColor: '#F0EFEE' }}>
        {content}
      </div>
    );
  }

  return content;
};

// Variante inline para uso em componentes
export const InlineLoading: React.FC<{ text?: string }> = ({ text = 'Carregando...' }) => {
  return (
    <div className="flex items-center justify-center gap-3 py-8">
      <div className="relative">
        <div className="h-8 w-8 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
      <span className="text-sm text-gray-600 animate-pulse">{text}</span>
    </div>
  );
};

// Skeleton Loading para listas
export const SkeletonCard: React.FC = () => {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
      <div className="flex items-center gap-4 mb-4">
        <div className="h-12 w-12 bg-gray-200 rounded-lg"></div>
        <div className="flex-1">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-3/4"></div>
        </div>
      </div>
      <div className="space-y-3">
        <div className="h-3 bg-gray-200 rounded"></div>
        <div className="h-3 bg-gray-200 rounded w-5/6"></div>
      </div>
    </div>
  );
};

// Loading com progresso
interface ProgressLoadingProps {
  progress: number;
  text?: string;
}

export const ProgressLoading: React.FC<ProgressLoadingProps> = ({ progress, text = 'Carregando...' }) => {
  return (
    <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center" style={{ backgroundColor: '#F0EFEE' }}>
      <div className="flex flex-col items-center gap-6 max-w-md w-full px-6">
        {/* Ícone */}
        <div className="h-16 w-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center shadow-xl">
          <Loader2 className="h-8 w-8 text-white animate-spin" />
        </div>

        {/* Texto */}
        <p className="text-lg font-semibold text-japhub-text">{text}</p>

        {/* Barra de Progresso */}
        <div className="w-full">
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-600 to-purple-600 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${Math.min(progress, 100)}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-600 text-center mt-2">{Math.round(progress)}%</p>
        </div>
      </div>
    </div>
  );
};


