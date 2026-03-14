import { createRequire } from 'module'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

const uiPresetPath = resolve(__dirname, '../packages/ui/tailwind.preset.js')

/** @type {import('tailwindcss').Config} */
export default {
  presets: [require(uiPresetPath)],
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
          'gray-dark': '#202121',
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

