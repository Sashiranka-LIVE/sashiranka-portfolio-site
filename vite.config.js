import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { brandPlugin } from './plugins/brand.js';
import { BRAND, logoSrc } from './src/config.js';

// every page: index.html plus services/<slug>/index.html
const services = readdirSync(resolve(__dirname, 'services'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => [`services/${d.name}`, resolve(__dirname, 'services', d.name, 'index.html')]);

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), ...Object.fromEntries(services) } },
  },
  plugins: [brandPlugin({ brand: { ...BRAND, logoSrc: logoSrc(BRAND) } })],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
});
