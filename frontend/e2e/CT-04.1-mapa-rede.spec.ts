import { expect, test } from '@playwright/test';
import { aveiroNetwork, mapServiceAvailable } from './map-support';

const colors = {
  online: 'rgb(46, 157, 68)', // verde
  alerta: 'rgb(242, 194, 0)', // amarelo
  offline: 'rgb(138, 143, 152)', // cinzento
};

test('CT-04.1 Mapa da rede com 20 máquinas em Aveiro e cores por estado', async ({ page }) => {
  await mapServiceAvailable(page);
  const startedAt = Date.now();
  await page.goto('/');

  const markers = page.getByTestId('map-marker');
  await expect(markers).toHaveCount(20, { timeout: 3000 });
  // RNF-02: a página do mapa carrega em 3 segundos ou menos.
  expect(Date.now() - startedAt).toBeLessThanOrEqual(3000);

  for (const [state, ids] of Object.entries(aveiroNetwork) as Array<[keyof typeof colors, string[]]>) {
    await expect(page.locator(`[data-testid="map-marker"][data-estado="${state}"]`)).toHaveCount(ids.length);
    for (const machineId of ids) {
      const marker = page.locator(`[data-testid="map-marker"][data-machine-id="${machineId}"]`);
      await expect(marker).toBeVisible();
      await expect(marker).toHaveAttribute('data-estado', state);
      await expect(marker).toHaveCSS('fill', colors[state]);
    }
  }
  await expect(page.getByTestId('map-count-online')).toHaveText('13');
  await expect(page.getByTestId('map-count-alerta')).toHaveText('4');
  await expect(page.getByTestId('map-count-offline')).toHaveText('3');

  // Passos 4 e 5 do fluxo básico: selecionar uma máquina, ver o resumo e abrir o estado completo (UC-02).
  await page.locator(`[data-testid="map-marker"][data-machine-id="${aveiroNetwork.alerta[0]}"]`).click();
  await expect(page.getByTestId('map-summary-name')).toHaveText('Universidade de Aveiro — Cantina de Santiago');
  await expect(page.getByTestId('map-summary-state')).toHaveText('Com alerta');
  await page.getByTestId('map-open-status').click();
  await expect(page.getByTestId('machine-state')).toHaveText('Com alerta');
});
