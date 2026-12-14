import type { Page } from '@playwright/test';

// Mosaico PNG de 1x1 píxel: substitui o serviço externo de mapas (OpenStreetMap) nos testes.
const blankTile = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64',
);

const tilePattern = '**/tile.openstreetmap.org/**';

export async function mapServiceAvailable(page: Page): Promise<void> {
  await page.route(tilePattern, (route) => route.fulfill({ status: 200, contentType: 'image/png', body: blankTile }));
}

export async function mapServiceUnavailable(page: Page): Promise<void> {
  await page.route(tilePattern, (route) => route.abort('connectionrefused'));
}

// As 20 máquinas da rede de Aveiro do seed (backend/src/dbReset.ts).
const id = (suffix: string) => `00000000-0000-4000-8000-000000000${suffix}`;
export const aveiroNetwork = {
  online: ['201', '401', '402', '404', '405', '407', '408', '409', '411', '413', '414', '416', '418'].map(id),
  alerta: ['403', '406', '412', '417'].map(id),
  offline: ['202', '410', '415'].map(id),
};
