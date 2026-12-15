import { expect, test } from '@playwright/test';
import { machineWithTemperatureAlert } from './alert-support';
import { mapServiceAvailable } from './map-support';

test.beforeEach(async ({ page }) => {
  await mapServiceAvailable(page);
});

test('CT-05.3 O gestor abre o alerta, consulta o estado da máquina e marca-o como tratado com a ação tomada', async ({ page, request }) => {
  test.setTimeout(60_000);
  const { sensor, machineId, machineName } = await machineWithTemperatureAlert(request, 'sensor-ct-05-3-e2e');
  try {
    await page.goto('/');
    await page.getByTestId('alerts-filter-machine').selectOption(machineId);
    const item = page.getByTestId('alert-item');
    await expect(item).toHaveCount(1);
    await expect(item.getByTestId('alert-item-state')).toHaveText('Por tratar');
    await item.getByTestId('alert-item-open').click();

    const detail = page.getByTestId('alert-detail');
    await expect(detail.getByTestId('alert-detail-machine')).toHaveText(machineName);
    await expect(detail.getByTestId('alert-detail-machine-state')).toHaveText('Com alerta');
    await expect(detail.getByTestId('alert-detail-reason')).toHaveText('Temperatura de 9.5 °C acima do máximo de 8 °C');

    await detail.getByTestId('alert-action-analyse').click();
    await expect(detail.getByTestId('alert-detail-state')).toHaveText('Em análise');
    await expect(item.getByTestId('alert-item-state')).toHaveText('Em análise');

    // BR-08: sem a ação tomada, o alerta não fica tratado.
    await detail.getByTestId('alert-action-resolve').click();
    await expect(detail.getByTestId('alert-action-error')).toHaveText('Indique a ação tomada');
    await expect(detail.getByTestId('alert-detail-state')).toHaveText('Em análise');

    await detail.getByTestId('alert-action-text').fill('Técnico ajustou o termóstato da máquina');
    await detail.getByTestId('alert-action-resolve').click();
    await expect(detail.getByTestId('alert-detail-state')).toHaveText('Tratado');
    await expect(detail.getByTestId('alert-history-state')).toHaveText(['Por tratar', 'Em análise', 'Tratado']);
    await expect(detail.getByTestId('alert-history-action')).toHaveText('Técnico ajustou o termóstato da máquina');
    await expect(detail.getByTestId('alert-detail-machine-state')).toHaveText('Online');
    await expect(item.getByTestId('alert-item-state')).toHaveText('Tratado');
  } finally {
    await sensor.close();
  }
});

test('CT-05.4 Filtrar alertas por prioridade e estado', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('alerts-filter-priority').selectOption('Alta');
  await page.getByTestId('alerts-filter-state').selectOption('Por tratar');

  const items = page.getByTestId('alert-item');
  await expect.poll(async () => items.count()).toBeGreaterThanOrEqual(4);
  for (const priority of await items.getByTestId('alert-item-priority').allTextContents()) expect(priority).toBe('Alta');
  for (const state of await items.getByTestId('alert-item-state').allTextContents()) expect(state).toBe('Por tratar');

  await page.getByTestId('alerts-filter-priority').selectOption('Baixa');
  await expect(page.getByTestId('alerts-empty')).toBeVisible();
});

test('CT-05.5 Situação já normalizada: o detalhe indica que a temperatura voltou ao normal e o alerta pode ser tratado', async ({ page, request }) => {
  test.setTimeout(60_000);
  const { sensor, machineId } = await machineWithTemperatureAlert(request, 'sensor-ct-05-5-e2e');
  try {
    await sensor.publishReading({ temperatura: 6 });
    await expect
      .poll(async () => ((await (await request.get(`/api/machines/${machineId}`)).json()) as { temperatura: number | null }).temperatura)
      .toBe(6);

    await page.goto('/');
    await page.getByTestId('alerts-filter-machine').selectOption(machineId);
    await expect(page.getByTestId('alert-item')).toHaveCount(1);
    await page.getByTestId('alert-item-open').click();
    await expect(page.getByTestId('alert-detail-normalized')).toBeVisible();
    await expect(page.getByTestId('alert-detail-last-temperature')).toHaveText('6 °C');

    // A SRS diz que, com a situação normalizada, o alerta pode ser marcado como tratado.
    const detail = page.getByTestId('alert-detail');
    await detail.getByTestId('alert-action-text').fill('Temperatura normalizada sem intervenção');
    await detail.getByTestId('alert-action-resolve').click();
    await expect(detail.getByTestId('alert-detail-state')).toHaveText('Tratado');
  } finally {
    await sensor.close();
  }
});
