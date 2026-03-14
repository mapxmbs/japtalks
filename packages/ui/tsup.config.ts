import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  external: ['react', 'react-dom', 'framer-motion', 'lucide-react'],
  sourcemap: true,
  clean: true,
  treeshake: true,
  esbuildOptions(options) {
    options.keepNames = true;
  },
});
