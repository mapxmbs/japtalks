import type { Preview } from '@storybook/react';
import '../src/styles/tailwind.css';
import '../src/styles/globals.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    layout: 'centered',
    backgrounds: {
      default: 'light',
      values: [
        { name: 'light', value: '#F0EFEE' },
        { name: 'white', value: '#ffffff' },
      ],
    },
  },
};

export default preview;
