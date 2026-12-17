import { expect, test } from '@playwright/test';
import { mapServiceAvailable } from './map-support';

// Máquina do seed com 3 dias de leituras, o alerta atual e um alerta antigo já tratado (backend/src/dbReset.ts).
const cantina = '00000000-0000-4000-8000-000000000403';

test.beforeEach(async ({ page }) => {
  await mapServiceAvailable(page);
});

test('CT-12.1 O gestor escolhe a máquina e o período e vê os produtos, o stock, os alertas e as intervenções', async ({ page }) => {
  await page.goto('/');
  const section = page.getByTestId('machine-history');
  await section.getByTestId('history-machine').selectOption(cantina);

  await expect(section.getByTestId('history-product')).toHaveCount(4);
  await expect(section.getByTestId('history-alerts')).toHaveText('2');
  // Temperatura ao longo do tempo: 13 leituras em 3 dias, 2 acima do máximo de 8 °C (o alerta antigo e o atual).
  const chart = section.getByTestId('history-temperature-chart');
  await expect(chart).toBeVisible();
  await expect(chart.getByTestId('history-temperature-outside')).toHaveText('2 pontos fora do intervalo.');
  await expect(chart.getByTestId('history-temperature-outside-point')).toHaveCount(2);
  await chart.getByText('Ver as temperaturas em tabela').click();
  await expect(chart.getByTestId('history-temperature-row')).toHaveCount(13);
  await expect(section.getByTestId('history-interventions')).toHaveText('2');
  await expect(section.locator('[data-testid="history-event"][data-tipo="stock"]').first()).toBeVisible();
  await expect(section.locator('[data-testid="history-event"][data-tipo="alerta"]')).toHaveCount(2);
  await expect(section.getByTestId('history-event-action')).toHaveText('Técnico ajustou o termóstato e verificou a porta da máquina');

  // A1: filtrar por tipo de informação.
  await section.getByTestId('history-type').selectOption('intervencoes');
  await expect(section.getByTestId('history-event')).toHaveCount(2);
  await expect(section.locator('[data-testid="history-event"]:not([data-tipo="intervencao"])')).toHaveCount(0);
  await expect(section.getByTestId('history-product')).toHaveCount(0);
});

test('CT-12.2 Sem dados no período escolhido', async ({ page }) => {
  await page.goto('/');
  const section = page.getByTestId('machine-history');
  await section.getByTestId('history-machine').selectOption(cantina);
  await expect(section.getByTestId('history-product')).toHaveCount(4);

  await section.getByTestId('history-from').fill('2025-01-01');
  await section.getByTestId('history-to').fill('2025-01-31');
  await expect(section.getByTestId('history-empty')).toHaveText('Sem dados no período escolhido.');
  await expect(section.getByTestId('history-events')).toHaveCount(0);
});
