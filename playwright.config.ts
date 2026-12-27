import { defineConfig } from '@playwright/test';
const baseURL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3190';
export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    timezoneId: 'Asia/Kolkata',
    channel: process.env.E2E_CHANNEL,
    launchOptions: { args: ['--disable-gpu'] },
    actionTimeout: 8000,
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npm run start -- --hostname 127.0.0.1 --port 3190',
        url: baseURL + '/patient',
      },
});
