import React, { useState } from 'react';
import { icons } from '../../config/icons';

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera';

export const Footer: React.FC = () => {
  const [imgError, setImgError] = useState(false);

  return (
    <footer className="flex-shrink-0 border-t border-gray-200/60 bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-6">
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        {imgError ? (
          <p className="text-sm font-medium text-japhub-gray-medium tracking-wide">{SLOGAN_TEXT}</p>
        ) : (
          <img
            src={icons.sloganHorizontal}
            alt={SLOGAN_TEXT}
            className="max-w-xs w-full h-auto opacity-80"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </footer>
  );
};
