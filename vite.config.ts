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
    rollupOptions: {
      output: {
        // The -v2 suffix is a cache-bust, not part of the content hash:
        // in Dec 2026 the Pages CDN served 0-byte variants of the entry
        // JS/CSS and the shared three chunk, and browsers cached the
        // empty bodies under their original URLs (matching etags kept
        // revalidating them), leaving the boot screen up forever.
        // New URLs orphan those poisoned cache entries. Bump it if an
        // asset URL ever needs the same treatment again.
        entryFileNames: 'assets/[name]-[hash]-v2.js',
        chunkFileNames: 'assets/[name]-[hash]-v2.js',
        assetFileNames: 'assets/[name]-[hash]-v2[extname]',
      },
    },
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
