import { expect, test } from '@playwright/test';
import { registerTestMachine, TestSensor, uniqueSensorId } from '../sensor-support';

interface Alert {
  id: number;
  maquinaId: string;
  tipo: string;
  prioridade: string;
  estado: string;
  motivo: string;
  valor: number | null;
}

test.describe('UC-05.S1 Detetar condição anormal e criar alerta (API)', () => {
  test('CT-05.1 Temperatura acima do máximo: alerta "Alta" por tratar e máquina "Com alerta"', async ({ request }) => {
    const sensor = await TestSensor.connect(uniqueSensorId('sensor-ct-05-1-api'));
    try {
      const machineId = await registerTestMachine(request, sensor, 'Local de teste CT-05.1 API');

      // Leitura normal (6.5 °C): não cria alerta.
      await sensor.publishReading({ temperatura: 6.5 });
      await expect.poll(async () => ((await (await request.get(`/api/machines/${machineId}`)).json()) as { temperatura: number | null }).temperatura).toBe(6.5);
      const before = (await (await request.get('/api/alerts')).json()) as Alert[];
      expect(before.filter((alert) => alert.maquinaId === machineId)).toHaveLength(0);

      // Leitura acima do limite máximo (8 °C por defeito, BR-06).
      await sensor.publishReading({ temperatura: 9.5 });

      await expect
        .poll(async () => ((await (await request.get('/api/alerts')).json()) as Alert[]).filter((alert) => alert.maquinaId === machineId), { timeout: 30_000 })
        .toEqual([
          expect.objectContaining({
            tipo: 'temperatura',
            prioridade: 'Alta',
            estado: 'Por tratar',
            valor: 9.5,
            motivo: 'Temperatura de 9.5 °C acima do máximo de 8 °C',
          }),
        ]);

      const machine = (await (await request.get(`/api/machines/${machineId}`)).json()) as { estado: string };
      expect(machine.estado).toBe('alerta');
    } finally {
      await sensor.close();
    }
  });

  test('CT-05.1 BR-06 fronteira: 8 °C não cria alerta e uma segunda leitura alta não duplica o alerta ativo', async ({ request }) => {
    const sensor = await TestSensor.connect(uniqueSensorId('sensor-ct-05-1-fronteira'));
    try {
      const machineId = await registerTestMachine(request, sensor, 'Local de teste CT-05.1 fronteira');
      const alertsOfMachine = async () =>
        ((await (await request.get('/api/alerts')).json()) as Alert[]).filter((alert) => alert.maquinaId === machineId);

      await sensor.publishReading({ temperatura: 8 });
      await expect.poll(async () => ((await (await request.get(`/api/machines/${machineId}`)).json()) as { temperatura: number | null }).temperatura).toBe(8);
      expect(await alertsOfMachine()).toHaveLength(0);

      await sensor.publishReading({ temperatura: 8.1 });
      await expect.poll(alertsOfMachine).toHaveLength(1);
      await sensor.publishReading({ temperatura: 9 });
      await expect.poll(async () => ((await (await request.get(`/api/machines/${machineId}`)).json()) as { temperatura: number | null }).temperatura).toBe(9);
      expect(await alertsOfMachine()).toHaveLength(1);
    } finally {
      await sensor.close();
    }
  });
});
