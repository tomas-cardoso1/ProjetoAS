import { expect, test } from '@playwright/test';
import { registerTestMachine, TestSensor, uniqueSensorId } from './sensor-support';

test('CT-05.1 Temperatura acima do máximo: o gestor é notificado na plataforma e a máquina fica "Com alerta"', async ({ page, request }) => {
  test.setTimeout(60_000);
  const sensor = await TestSensor.connect(uniqueSensorId('sensor-ct-05-1-e2e'));
  try {
    const machineName = `Local de teste CT-05.1 E2E ${sensor.sensorId.slice(-6)}`;
    const machineId = await registerTestMachine(request, sensor, machineName);
    await sensor.publishReading({ temperatura: 6.5 });

    await page.goto('/');
    await expect(page.getByTestId('alert-active-count')).not.toHaveText('…');

    await sensor.publishReading({ temperatura: 9.5 });

    // RNF-01: a notificação aparece em 30 segundos ou menos.
    const notification = page.getByTestId('alert-notification').filter({ hasText: machineName });
    await expect(notification).toBeVisible({ timeout: 30_000 });
    await expect(notification.getByTestId('alert-notification-priority')).toHaveText('Alerta Alta');
    await expect(notification.getByTestId('alert-notification-reason')).toHaveText('Temperatura de 9.5 °C acima do máximo de 8 °C');

    await notification.getByTestId('alert-notification-open').click();
    await expect(page.getByTestId('machine-selector')).toHaveValue(machineId);
    await expect(page.getByTestId('machine-state')).toHaveText('Com alerta');
  } finally {
    await sensor.close();
  }
});
