import React from 'react';
import { ReactComponent as SloganIcon } from '../../assets/slogan-horizontal.svg';

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera';

export const Footer: React.FC = () => {
  return (
    <footer className="flex-shrink-0 border-t border-gray-200/60 bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-6">
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        <SloganIcon
          className="h-12 w-auto max-w-[320px] opacity-90"
          aria-label={SLOGAN_TEXT}
          role="img"
        />
      </div>
    </footer>
  );
};
