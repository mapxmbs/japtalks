import { createRequire } from 'module'
const require = createRequire(import.meta.url)

/** @type {import('tailwindcss').Config} */
export default {
  presets: [require('@japhub/ui/tailwind.preset.js')],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@japhub/ui/dist/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        japhub: {
          black: '#000000',
          'gray-dark': '#3E3F40',
          'gray-medium': '#827F7F',
          white: '#FFFFFF',
          'gray-light': '#F0EFEE',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

