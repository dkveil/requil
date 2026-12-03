import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { blueprintPlugin } from './src/server';

const DEFAULT_PORT = 4310;

const toolRoot = fileURLToPath(new URL('.', import.meta.url));
const layer = (name: string) => fileURLToPath(new URL(`./src/${name}`, import.meta.url));
const port = Number(process.env.BLUEPRINT_PORT) || DEFAULT_PORT;

export default defineConfig({
  root: toolRoot,
  plugins: [react(), blueprintPlugin({ toolRoot })],
  resolve: {
    alias: {
      '@core': layer('core'),
      '@server': layer('server'),
      '@cli': layer('cli'),
      '@widgets': layer('widgets'),
      '@features': layer('features'),
      '@entities': layer('entities'),
      '@shared': layer('shared'),
      '@': layer(''),
    },
    dedupe: ['react', 'react-dom'],
  },
  server: { port, strictPort: true, host: '127.0.0.1' },
  preview: { port, strictPort: true, host: '127.0.0.1' },
});
