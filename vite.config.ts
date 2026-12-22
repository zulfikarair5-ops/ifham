import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// BASE=/ifham/ for GitHub Pages (project site); '/' for Netlify or a custom domain
const base = process.env.BASE || '/';

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/v6/*.png', 'icons/v6/*.svg'],
      manifest: {
        name: 'Ifham — Makna Perkataan Al-Quran',
        short_name: 'Ifham',
        description: 'Belajar makna setiap perkataan Al-Quran, satu perkataan satu skrin.',
        lang: 'ms',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0B0B0C',
        theme_color: '#0B0B0C',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icons/v6/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/v6/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/v6/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,ttf,png,svg,webp}', 'data/index.json', 'data/coverage.json', 'data/surah.json'],
        globIgnores: ['fonts/qpc-v1/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: base + 'index.html',
        // RegExp only: a function here is copied into sw.js as text and cannot see `base`
        runtimeCaching: [
          {
            urlPattern: new RegExp(`${base}(fonts/qpc-v1|data/mushaf)/`),
            handler: 'CacheFirst',
            options: { cacheName: 'ifham-mushaf', matchOptions: { ignoreVary: true } },
          },
          {
            urlPattern: new RegExp(`${base}data/(roots|ayat|tafsir|tafsir-ms)/`),
            handler: 'CacheFirst',
            options: { cacheName: 'ifham-data', matchOptions: { ignoreVary: true } }, // old versions are pruned in src/offline.ts
          },
        ],
      },
    }),
  ],
});
