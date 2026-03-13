/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'jap-black': '#000000',
        'jap-dark': '#3E3F40',
        'jap-gray': '#827F7F',
        'jap-silver': '#C8C6C5',
        'jap-offwhite': '#F0EFEE',
        // Legacy aliases for compatibility
        japhub: {
          black: '#000000',
          'gray-dark': '#3E3F40',
          'gray-medium': '#827F7F',
          white: '#FFFFFF',
          'gray-light': '#F0EFEE',
        },
      },
      fontFamily: {
        bebas: ['"Bebas Neue"', 'sans-serif'],
        dm: ['"DM Sans"', 'sans-serif'],
        mono: ['"DM Mono"', 'monospace'],
        sans: ['Inter', 'DM Sans', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
