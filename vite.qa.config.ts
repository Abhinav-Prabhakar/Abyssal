import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config';

// A stable second dev server for manual QA: no HMR means the page is not
// reloaded while another agent edits source files. Start with:
//   npx vite --config vite.qa.config.ts
export default mergeConfig(
  base,
  defineConfig({
    server: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
      hmr: false,
    },
  }),
);
