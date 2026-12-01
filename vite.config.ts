import { cpSync, existsSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Ships the README screenshots in prints/ with the site (at /prints/…), so the README can load
 * them from the deployed app instead of from GitHub's raw file host.
 */
function publishPrints(): Plugin {
  return {
    name: 'publish-prints',
    apply: 'build',
    closeBundle() {
      if (existsSync('prints')) cpSync('prints', 'dist/prints', { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), publishPrints()],
  server: { port: 5180, strictPort: true },
});
