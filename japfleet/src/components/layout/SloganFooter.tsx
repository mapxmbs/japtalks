import { useState } from 'react';
import { icons } from '../../config/icons';

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera';

export const SloganFooter = () => {
  const [imgError, setImgError] = useState(false);
  return (
    <footer
      className="flex-shrink-0 border-t bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]"
      style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}
    >
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        {imgError ? (
          <p className="text-sm font-medium text-japhub-gray-medium tracking-wide">{SLOGAN_TEXT}</p>
        ) : (
          <img
            src={icons.sloganHorizontal}
            alt={SLOGAN_TEXT}
            className="h-11 w-auto max-w-[300px] object-contain object-center opacity-90"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </footer>
  );
};
