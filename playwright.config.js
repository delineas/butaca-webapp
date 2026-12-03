// @ts-check
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  // Las capturas solo se crean o se cambian con --update-snapshots, y eso lo lanza una persona.
  updateSnapshots: 'none',
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  // Salida corta en la terminal (la lee el agente), informe HTML que no se abre solo
  // y un JSON para la matriz de requisitos. Con --reporter al lanzar, se sustituyen las tres.
  reporter: [
    ['dot'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/resultados.json' }],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
    actionTimeout: 5_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  expect: {
    toHaveScreenshot: { animations: 'disabled' },
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] }, grepInvert: /@movil/ },
    { name: 'movil', use: { ...devices['iPhone 13'], browserName: 'chromium' }, grep: /@movil/ },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
