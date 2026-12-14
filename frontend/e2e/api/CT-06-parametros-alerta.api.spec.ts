import { expect, test } from '@playwright/test';
import type { AlertJson } from '../alert-support';
import { registerTestMachine, TestSensor, uniqueSensorId } from '../sensor-support';

interface AlertParametersJson {
  maquinaId: string;
  temperaturaMinima: number;
  temperaturaMaxima: number;
  stockMinimo: number | null;
  diasValidade: number;
  porDefeito: boolean;
}

const agua = { produtoId: 'agua-33', nome: 'Água 33 cl', unidades: 4, capacidadeMaxima: 20, stockMinimo: 3 };

test.describe('UC-06.S1 Configurar parâmetros de alerta (API)', () => {
  test('CT-06.1 Stock mínimo 5 e temperatura máxima 8 °C: são guardados e aplicados à leitura seguinte', async ({ request }) => {
    const sensor = await TestSensor.connect(uniqueSensorId('sensor-ct-06-1-api'));
    try {
      const machineId = await registerTestMachine(request, sensor, 'Local de teste CT-06.1 API');

      // Passo 2: sem configuração, a máquina usa os valores por defeito.
      const defaults = (await (await request.get(`/api/machines/${machineId}/alert-parameters`)).json()) as AlertParametersJson;
      expect(defaults).toEqual({ maquinaId: machineId, temperaturaMinima: 2, temperaturaMaxima: 8, stockMinimo: null, diasValidade: 7, porDefeito: true });

      const saved = await request.put(`/api/machines/${machineId}/alert-parameters`, {
        data: { temperaturaMinima: 2, temperaturaMaxima: 8, stockMinimo: 5, diasValidade: 7 },
      });
      expect(saved.status()).toBe(200);
      expect(await saved.json()).toMatchObject({ stockMinimo: 5, temperaturaMaxima: 8, porDefeito: false });
      expect(((await (await request.get(`/api/machines/${machineId}/alert-parameters`)).json()) as AlertParametersJson).stockMinimo).toBe(5);

      // Leitura seguinte: 4 unidades (abaixo de 5, mas acima do mínimo do produto, 3) e 8.5 °C.
      await sensor.publishReading({ temperatura: 8.5, produtos: [agua], lotes: [] });

      await expect
        .poll(async () => {
          const alerts = (await (await request.get(`/api/alerts?maquinaId=${machineId}`)).json()) as AlertJson[];
          return alerts.map(({ tipo, prioridade, motivo }) => ({ tipo, prioridade, motivo })).sort((a, b) => a.tipo.localeCompare(b.tipo));
        }, { timeout: 30_000 })
        .toEqual([
          { tipo: 'stock', prioridade: 'Média', motivo: 'Stock baixo: Água 33 cl com 4 unidades (mínimo 5)' },
          { tipo: 'temperatura', prioridade: 'Alta', motivo: 'Temperatura de 8.5 °C acima do máximo de 8 °C' },
        ]);

      // BR-04: o stock da máquina (UC-03) usa o mesmo mínimo.
      const stock = (await (await request.get(`/api/machines/${machineId}/stock`)).json()) as { produtos: { stockMinimo: number; estado: string }[] };
      expect(stock.produtos).toEqual([expect.objectContaining({ stockMinimo: 5, estado: 'Stock baixo' })]);
    } finally {
      await sensor.close();
    }
  });

  test('CT-06.1 Os limites guardados substituem o intervalo por defeito nas leituras seguintes', async ({ request }) => {
    const sensor = await TestSensor.connect(uniqueSensorId('sensor-ct-06-1-limites'));
    try {
      const machineId = await registerTestMachine(request, sensor, 'Local de teste CT-06.1 limites');
      const alertsOfMachine = async () => (await (await request.get(`/api/alerts?maquinaId=${machineId}`)).json()) as AlertJson[];

      const saved = await request.put(`/api/machines/${machineId}/alert-parameters`, {
        data: { temperaturaMinima: 0, temperaturaMaxima: 10, stockMinimo: null, diasValidade: 7 },
      });
      expect(saved.status()).toBe(200);

      // 9.5 °C criaria alerta com o máximo por defeito (8 °C), mas não com o máximo configurado (10 °C).
      await sensor.publishReading({ temperatura: 9.5 });
      await expect
        .poll(async () => ((await (await request.get(`/api/machines/${machineId}`)).json()) as { temperatura: number | null }).temperatura)
        .toBe(9.5);
      expect(await alertsOfMachine()).toHaveLength(0);

      await sensor.publishReading({ temperatura: 10.5 });
      await expect
        .poll(async () => (await alertsOfMachine()).map((alert) => alert.motivo))
        .toEqual(['Temperatura de 10.5 °C acima do máximo de 10 °C']);
    } finally {
      await sensor.close();
    }
  });

  test('CT-06.2 Valor negativo no stock mínimo ou limite de temperatura inválido: recusa com "Valor de parâmetro inválido"', async ({ request }) => {
    const machineId = '00000000-0000-4000-8000-000000000401';
    const valid = { temperaturaMinima: 2, temperaturaMaxima: 8, stockMinimo: 5, diasValidade: 7 };

    const negativeStock = await request.put(`/api/machines/${machineId}/alert-parameters`, { data: { ...valid, stockMinimo: -5 } });
    expect(negativeStock.status()).toBe(400);
    expect(await negativeStock.json()).toEqual({ message: 'Valor de parâmetro inválido', campos: ['stockMinimo'] });

    const inverted = await request.put(`/api/machines/${machineId}/alert-parameters`, { data: { ...valid, temperaturaMinima: 9 } });
    expect(inverted.status()).toBe(400);
    expect(await inverted.json()).toEqual({ message: 'Valor de parâmetro inválido', campos: ['temperaturaMinima', 'temperaturaMaxima'] });

    const text = await request.put(`/api/machines/${machineId}/alert-parameters`, { data: { ...valid, temperaturaMaxima: 'oito' } });
    expect(text.status()).toBe(400);

    // Nada foi guardado: a máquina continua com os valores por defeito.
    const current = (await (await request.get(`/api/machines/${machineId}/alert-parameters`)).json()) as AlertParametersJson;
    expect(current.porDefeito).toBe(true);

    expect((await request.get('/api/machines/00000000-0000-4000-8000-999999999999/alert-parameters')).status()).toBe(404);
  });
});
