import { expect, test } from '@playwright/test';
import { aveiroNetwork, mapServiceUnavailable } from './map-support';

test('CT-04.2 Mapa indisponível: modo de contingência com lista de máquinas e filtro de estado', async ({ page }) => {
  await mapServiceUnavailable(page);
  await page.goto('/');

  await expect(page.getByTestId('map-unavailable')).toHaveText('Mapa indisponível. A mostrar a lista de máquinas.');
  await expect(page.getByTestId('network-map')).toHaveCount(0);

  for (const machineId of [...aveiroNetwork.online, ...aveiroNetwork.alerta, ...aveiroNetwork.offline]) {
    await expect(page.locator(`[data-testid="machine-list-item"][data-machine-id="${machineId}"]`)).toHaveCount(1);
  }

  await page.getByTestId('machine-list-filter').selectOption('offline');
  for (const machineId of aveiroNetwork.offline) {
    await expect(page.locator(`[data-testid="machine-list-item"][data-machine-id="${machineId}"]`)).toBeVisible();
  }
  await expect(page.locator(`[data-testid="machine-list-item"][data-machine-id="${aveiroNetwork.online[0]}"]`)).toHaveCount(0);
  const states = await page.getByTestId('machine-list-state').allTextContents();
  expect(states.length).toBeGreaterThanOrEqual(aveiroNetwork.offline.length);
  expect(new Set(states)).toEqual(new Set(['Offline']));
});
