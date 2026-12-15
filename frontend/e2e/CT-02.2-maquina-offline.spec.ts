import { expect, test } from '@playwright/test';
import { mapServiceAvailable } from './map-support';

const offlineMachineId = '00000000-0000-4000-8000-000000000202';

test('CT-02.2 Máquina offline (sem dados há mais de 10 minutos, CR-01)', async ({ page }) => {
  await mapServiceAvailable(page);
  await page.goto('/');

  // A SRS diz «Seleciona a máquina no mapa»: clicar no ponto e abrir o estado completo.
  // O ponto fica por baixo de outro com as mesmas coordenadas, por isso o clique é enviado ao próprio ponto.
  await page.locator(`[data-testid="map-marker"][data-machine-id="${offlineMachineId}"]`).dispatchEvent('click');
  await expect(page.getByTestId('map-summary-state')).toHaveText('Offline');
  await page.getByTestId('map-open-status').click();
  await expect(page.getByTestId('machine-selector')).toHaveValue(offlineMachineId);

  await expect(page.getByTestId('machine-state')).toHaveText('Offline');
  await expect(page.getByTestId('machine-data-status')).toHaveText(
    'Últimos dados recebidos — não atuais',
  );
  await expect(page.getByTestId('machine-temperature')).toHaveText('7.2 °C');
  await expect(page.getByTestId('machine-operational-status')).toHaveText('normal');
  await expect(page.getByText('Última temperatura conhecida', { exact: true })).toBeVisible();
  await expect(page.getByText('Temperatura atual', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Estado operacional', { exact: true })).toHaveCount(0);

  const lastUpdated = page.getByTestId('machine-last-updated');
  await expect(lastUpdated).toBeVisible();
  await expect(lastUpdated).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T.*Z$/);
  const timestamp = await lastUpdated.getAttribute('datetime');
  // CR-01: a última leitura do seed tem 12 minutos; com a regra antiga (15 min) a máquina estaria Online.
  const age = Date.now() - Date.parse(timestamp ?? '');
  expect(age).toBeGreaterThan(10 * 60 * 1000);
  expect(age).toBeLessThan(15 * 60 * 1000);
});
