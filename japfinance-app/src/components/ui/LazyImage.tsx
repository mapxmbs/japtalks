import { useState, useEffect, useRef, ImgHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

interface LazyImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  placeholder?: string;
  rootMargin?: string;
  threshold?: number;
  className?: string;
}

/**
 * LazyImage - Componente de imagem com lazy loading
 * 
 * Carrega a imagem apenas quando ela entra no viewport usando Intersection Observer.
 * Mostra um placeholder enquanto carrega.
 * 
 * @example
 * ```tsx
 * <LazyImage
 *   src="/path/to/image.jpg"
 *   alt="Description"
 *   className="w-full h-48 object-cover"
 * />
 * ```
 */
export const LazyImage = ({
  src,
  alt,
  placeholder,
  rootMargin = '50px', // Carregar 50px antes de entrar em view
  threshold = 0.1,
  className = '',
  ...imgProps
}: LazyImageProps) => {
  const [isInView, setIsInView] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin,
        threshold,
      }
    );

    const currentRef = containerRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
      observer.disconnect();
    };
  }, [rootMargin, threshold]);

  const handleLoad = () => {
    setIsLoaded(true);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoaded(true); // Para esconder o loader mesmo em caso de erro
  };

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      {/* Placeholder ou loading */}
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-neutral-50 to-neutral-100">
          {placeholder ? (
            <img
              src={placeholder}
              alt=""
              className="w-full h-full object-cover opacity-50"
              aria-hidden="true"
            />
          ) : (
            <Loader2 className="h-6 w-6 animate-spin text-japhub-gray-medium" />
          )}
        </div>
      )}

      {/* Imagem real */}
      {isInView && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          onLoad={handleLoad}
          onError={handleError}
          className={`transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${hasError ? 'hidden' : ''} ${className}`}
          loading="lazy" // Fallback nativo do browser
          {...imgProps}
        />
      )}

      {/* Erro ao carregar */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-neutral-100">
          <div className="text-center p-4">
            <p className="text-sm text-japhub-gray-medium">Erro ao carregar imagem</p>
          </div>
        </div>
      )}
    </div>
  );
};

