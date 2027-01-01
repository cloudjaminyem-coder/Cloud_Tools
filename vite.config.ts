import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// L'aperçu local applique les mêmes en-têtes de sécurité que le site en ligne.
const { globalHeaders } = JSON.parse(readFileSync('public/staticwebapp.config.json', 'utf8')) as { globalHeaders: Record<string, string> };

export default defineConfig({
  preview: { headers: globalHeaders },
  build: { assetsInlineLimit: 0 },
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    includeAssets: ['icone.svg', 'icone-180.png'],
    workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2}'], globIgnores: ['**/*{cyrillic,greek,vietnamese}*'], navigateFallback: '/index.html' },
    manifest: {
      name: 'Plan Azure revendeurs', short_name: 'Plan Azure', lang: 'fr', description: 'Mesurer, faire progresser et protéger le revenu Azure mensuel.',
      start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
      icons: [
        { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
  })],
});
