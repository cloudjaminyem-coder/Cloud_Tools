import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Les tests calculent leurs dates à la même heure que le navigateur.
process.env.TZ = 'Europe/Paris';
const local = '/opt/pw-browsers/chromium';
const tailles = [['375', { width: 375, height: 812 }], ['1280', { width: 1280, height: 800 }]] as const;
export default defineConfig({
  testDir: 'tests/parcours',
  fullyParallel: true,
  timeout: 20_000,
  expect: { timeout: 4_000 },
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', locale: 'fr-FR', timezoneId: 'Europe/Paris', launchOptions: existsSync(local) ? { executablePath: local } : {} },
  projects: tailles.flatMap(([nom, viewport]) => (['light', 'dark'] as const).map((colorScheme) => ({ name: `${nom}-${colorScheme === 'light' ? 'clair' : 'sombre'}`, use: { viewport, colorScheme, hasTouch: nom === '375' } }))),
  webServer: { command: 'npm run apercu', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
});
