import { spawnSync } from 'node:child_process';
import { backendDirectory } from './support';

// Aplica o esquema e repõe os dados de teste conhecidos (seed) antes de cada execução.
// A API e a Aplicação Web são arrancadas pelo webServer do playwright.config.ts.
export default function globalSetup(): void {
  const reset = spawnSync(process.execPath, ['dist/dbReset.js'], {
    cwd: backendDirectory,
    stdio: 'inherit',
    windowsHide: true,
  });
  if (reset.error) throw reset.error;
  if (reset.status !== 0) throw new Error('db:reset falhou antes dos testes Playwright.');
}
