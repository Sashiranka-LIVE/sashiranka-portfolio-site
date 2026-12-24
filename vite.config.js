import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { brandPlugin } from './plugins/brand.js';
import { BRAND, logoSrc } from './src/config.js';

// every page: index.html plus services/<slug>/index.html and projects/<slug>/index.html
const pages = (dir) => readdirSync(resolve(__dirname, dir), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => [`${dir}/${d.name}`, resolve(__dirname, dir, d.name, 'index.html')]);
const services = [...pages('services'), ...pages('projects')];

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), ...Object.fromEntries(services) } },
  },
  plugins: [brandPlugin({ brand: { ...BRAND, logoSrc: logoSrc(BRAND) } })],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
});
