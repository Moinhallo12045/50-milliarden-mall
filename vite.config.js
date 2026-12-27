import fs from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/**
 * Entfernt im Production-Build die lokalen Dev-Server-/HMR-Ziele aus der CSP-Meta-Direktive,
 * sodass im Auslieferungs-Bundle ausschließlich die benötigten HTTPS-Endpunkte erlaubt sind.
 */
function strictProductionCspPlugin() {
  return {
    name: 'strict-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        /\s+ws:\/\/localhost:\*\s+ws:\/\/127\.0\.0\.1:\*\s+http:\/\/localhost:\*\s+http:\/\/127\.0\.0\.1:\*/g,
        '',
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [strictProductionCspPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version || '3.15.0'),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/examples/jsm/postprocessing')) {
            return 'three-postprocessing';
          }
          if (id.includes('node_modules/three')) {
            return 'three-core';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
