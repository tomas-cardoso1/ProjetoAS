import { defineConfig, devices } from '@playwright/test';

const apiPort = 3001;
const webPort = 5174;

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: [
    {
      command: 'node dist/server.js',
      cwd: '../backend',
      env: { PORT: String(apiPort) },
      url: `http://127.0.0.1:${apiPort}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${webPort} --strictPort`,
      env: { API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
      url: `http://127.0.0.1:${webPort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
  projects: [
    {
      name: 'api',
      testMatch: /api\/.*\.api\.spec\.ts/,
      use: { baseURL: `http://127.0.0.1:${apiPort}` },
    },
    {
      name: 'e2e',
      testIgnore: /api\/.*/,
      use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${webPort}` },
    },
  ],
});
