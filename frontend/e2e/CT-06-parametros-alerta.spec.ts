import { expect, test } from '@playwright/test';
import type { AlertJson } from './alert-support';
import { mapServiceAvailable } from './map-support';
import { registerTestMachine, TestSensor, uniqueSensorId } from './sensor-support';

test.beforeEach(async ({ page }) => {
  await mapServiceAvailable(page);
});

test('CT-06.1 O gestor define stock mínimo 5 e temperatura máxima 8 °C, guarda, e a leitura seguinte usa os novos limites', async ({ page, request }) => {
  test.setTimeout(60_000);
  const sensor = await TestSensor.connect(uniqueSensorId('sensor-ct-06-1-e2e'));
  try {
    const machineId = await registerTestMachine(request, sensor, `Local de teste CT-06.1 E2E ${sensor.sensorId.slice(-6)}`);

    await page.goto('/');
    await page.getByTestId('alert-params-machine').selectOption(machineId);
    await expect(page.getByTestId('alert-params-origin')).toHaveText('A máquina usa os valores por defeito.');
    await expect(page.getByTestId('alert-params-temp-max')).toHaveValue('8');
    await expect(page.getByTestId('alert-params-stock-min')).toHaveValue('');

    await page.getByTestId('alert-params-stock-min').fill('5');
    await page.getByTestId('alert-params-temp-max').fill('8');
    await page.getByTestId('alert-params-save').click();
    await expect(page.getByTestId('alert-params-saved')).toBeVisible();
    await expect(page.getByTestId('alert-params-origin')).toHaveText('Parâmetros definidos para esta máquina.');

    // Os valores ficaram guardados no servidor.
    await page.reload();
    await page.getByTestId('alert-params-machine').selectOption(machineId);
    await expect(page.getByTestId('alert-params-stock-min')).toHaveValue('5');

    // Próxima leitura: 4 unidades de um produto com mínimo próprio de 3 já gera alerta de stock.
    await sensor.publishReading({
      temperatura: 6.5,
      produtos: [{ produtoId: 'agua-33', nome: 'Água 33 cl', unidades: 4, capacidadeMaxima: 20, stockMinimo: 3 }],
    });
    await expect
      .poll(async () => ((await (await request.get(`/api/alerts?maquinaId=${machineId}`)).json()) as AlertJson[]).map((alert) => alert.tipo), { timeout: 30_000 })
      .toEqual(['stock']);
    await page.getByTestId('alerts-filter-machine').selectOption(machineId);
    await expect(page.getByTestId('alert-item-reason')).toHaveText(['Stock baixo: Água 33 cl com 4 unidades (mínimo 5)']);
  } finally {
    await sensor.close();
  }
});

test('CT-06.2 Valor negativo no stock mínimo: a submissão é bloqueada com "Valor de parâmetro inválido"', async ({ page, request }) => {
  const machineId = '00000000-0000-4000-8000-000000000402';
  let putRequests = 0;
  page.on('request', (sent) => {
    if (sent.method() === 'PUT' && sent.url().includes('/alert-parameters')) putRequests += 1;
  });

  await page.goto('/');
  await page.getByTestId('alert-params-machine').selectOption(machineId);
  await page.getByTestId('alert-params-stock-min').fill('-5');
  await page.getByTestId('alert-params-save').click();

  await expect(page.getByTestId('alert-params-error')).toHaveText('Valor de parâmetro inválido');
  await expect(page.getByTestId('alert-params-stock-min')).toHaveClass(/field-invalid/);
  await expect(page.getByTestId('alert-params-saved')).toHaveCount(0);

  await page.getByTestId('alert-params-stock-min').fill('5');
  await page.getByTestId('alert-params-temp-min').fill('9');
  await page.getByTestId('alert-params-save').click();
  await expect(page.getByTestId('alert-params-error')).toHaveText('Valor de parâmetro inválido');

  expect(putRequests).toBe(0);
  const current = (await (await request.get(`/api/machines/${machineId}/alert-parameters`)).json()) as { porDefeito: boolean };
  expect(current.porDefeito).toBe(true);
});
