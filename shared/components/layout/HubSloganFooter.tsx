import { useState, type CSSProperties } from 'react';

const footerBarClass =
  'flex-shrink-0 border-t bg-japhub-gray-light px-6 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.04)] lg:px-8 xl:px-10';
const footerBarStyle: CSSProperties = {
  borderTopWidth: '1px',
  borderTopColor: 'rgba(32, 33, 33, 0.2)',
};

export interface HubSloganFooterProps {
  sloganText: string;
  /** Imagem do slogan horizontal (opcional — muitos apps usam rodapé local em vez disto). */
  horizontalImageSrc?: string;
  /** Máscara decorativa + texto (ex.: JAPFinance). */
  maskImageSrc?: string;
}

export function HubSloganFooter({ sloganText, horizontalImageSrc, maskImageSrc }: HubSloganFooterProps) {
  const [imgError, setImgError] = useState(false);

  if (horizontalImageSrc) {
    return (
      <footer className={footerBarClass} style={footerBarStyle}>
        <div className="mx-auto flex max-w-screen-2xl justify-center">
          {imgError ? (
            <p className="text-base font-medium tracking-wide text-japhub-gray-medium">{sloganText}</p>
          ) : (
            <img
              src={horizontalImageSrc}
              alt={sloganText}
              className="h-11 w-auto max-w-[300px] object-contain object-center opacity-90"
              loading="lazy"
              onError={() => setImgError(true)}
            />
          )}
        </div>
      </footer>
    );
  }

  if (maskImageSrc) {
    return (
      <footer className={footerBarClass} style={footerBarStyle}>
        <div className="mx-auto flex max-w-screen-2xl items-center justify-center gap-4">
          <div
            className="h-10 w-10 shrink-0 bg-japhub-gray-medium/35"
            style={{
              maskImage: `url(${maskImageSrc})`,
              WebkitMaskImage: `url(${maskImageSrc})`,
              maskRepeat: 'no-repeat',
              maskPosition: 'center',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              WebkitMaskSize: 'contain',
            }}
            aria-hidden
          />
          <p className="text-center text-base font-medium tracking-wide text-japhub-gray-medium">{sloganText}</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className={footerBarClass} style={footerBarStyle}>
      <div className="mx-auto flex max-w-screen-2xl justify-center">
        <p className="text-base font-medium tracking-wide text-japhub-gray-medium">{sloganText}</p>
      </div>
    </footer>
  );
}
