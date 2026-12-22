import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
/** Demo derlemesi 4173'te, sunucuya bağlı derleme bellek içi veritabanıyla 8788'de çalışır. */
const chromium = '/opt/pw-browsers/chromium';
const use = existsSync(chromium) ? { launchOptions: { executablePath: chromium } } : {};
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, fullyParallel: true, workers: process.env.CI ? 2 : 4, reporter: [['list']],
  use: { locale: 'tr-TR', timezoneId: 'Europe/Istanbul', ...use },
  projects: [
    { name: 'masaustu', use: { ...devices['Desktop Chrome'], ...use, baseURL: 'http://127.0.0.1:4173' }, testIgnore: [/sunucu/, /mobil/] },
    { name: 'mobil', use: { ...devices['Pixel 7'], ...use, baseURL: 'http://127.0.0.1:4173' }, testMatch: /mobil/ },
    { name: 'sunucu', use: { ...devices['Desktop Chrome'], ...use, baseURL: 'http://127.0.0.1:8788' }, testMatch: /sunucu/ },
  ],
  webServer: [
    { command: 'npx vite build --outDir dist-e2e/demo && npx vite preview --outDir dist-e2e/demo --port 4173 --host 127.0.0.1', url: 'http://127.0.0.1:4173', reuseExistingServer: true, timeout: 60_000 },
    { command: 'npx vite build --outDir dist-e2e/api && npx tsx server/main.ts', url: 'http://127.0.0.1:8788/api/health', reuseExistingServer: true, timeout: 60_000, env: { VITE_API_URL: '/', PORT: '8788', DATA_DIR: 'memory://', STATIC_DIR: 'dist-e2e/api', ADMIN_EMAIL: 'yonetici@test.tr', ADMIN_PASSWORD: 'yonetici-parola-1' } },
  ],
});
