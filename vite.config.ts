import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode, isSsrBuild }) => ({
  base: mode === 'demo' ? './' : '/',
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)), '@shared': fileURLToPath(new URL('./shared', import.meta.url)) } },
  define: { __DEMO__: JSON.stringify(mode === 'demo') },
  ssr: { noExternal: true },
  server: { proxy: { '/api': 'http://localhost:8787' } },
  build: { target: 'es2022', cssCodeSplit: true, assetsInlineLimit: 2048, emptyOutDir: true, copyPublicDir: !isSsrBuild, reportCompressedSize: true },
}));
