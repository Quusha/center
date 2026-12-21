import { defineConfig, devices } from '@playwright/test'

// Сценарии идут против локального эмулятора Firebase и dev-сервера в режиме emulator.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5173/center/',
    timezoneId: 'Asia/Almaty',
    locale: 'ru-RU',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] }, grep: /@phone/ },
  ],
  webServer: [
    { command: 'npm run emulators', url: 'http://127.0.0.1:4400/emulators', reuseExistingServer: true, timeout: 120000 },
    { command: 'npx vite --mode emulator --port 5173 --strictPort', url: 'http://localhost:5173/center/', reuseExistingServer: true },
  ],
})
