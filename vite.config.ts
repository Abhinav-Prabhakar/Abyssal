import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    // GitHub Pages serves main / docs, so the committed build output lives here.
    outDir: 'docs',
    emptyOutDir: true,
    target: 'es2022',
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 1800,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
});
