import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    define: { __SINGLE__: JSON.stringify(single) },
    server: { proxy: { '/api': 'http://localhost:8787' } },
    build: { outDir: single ? 'dist-single' : 'dist', chunkSizeWarningLimit: 900 },
    plugins: [react(), tailwind(), ...(single ? [viteSingleFile()] : [VitePWA({
      registerType: 'autoUpdate', includeAssets: ['favicon.svg'],
      manifest: { name: 'BİLSEM Akademi', short_name: 'Akademi', description: 'İlkokul öğrencileri için zihinsel beceri geliştirme platformu', lang: 'tr', display: 'standalone', orientation: 'any', background_color: '#172554', theme_color: '#172554', start_url: './', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallbackDenylist: [/^\/api/], maximumFileSizeToCacheInBytes: 4_000_000 },
    })])],
    test: { include: ['tests/unit/**/*.test.ts', 'tests/server/**/*.test.ts'], testTimeout: 20000, hookTimeout: 60000, environment: 'node' },
  };
});
