import { expect, test } from '@playwright/test';
import { createTestDatabase } from '../support';
import { createSensorSimulator } from './support-api';

const sensorComLigacao = 'sensor-ct-01-1-api';
const sensorSemLigacao = 'sensor-ct-01-2-api';

test.describe('UC-01 Registar máquina (API)', () => {
  test('CT-01.1 Registo com sucesso: máquina guardada e primeiros dados em menos de 1 minuto', async ({ request }) => {
    test.setTimeout(75_000);
    const simulator = createSensorSimulator([sensorComLigacao]);
    await simulator.start();

    try {
      const submittedAt = Date.now();
      const response = await request.post('/api/machines', {
        data: {
          sensorId: sensorComLigacao,
          localizacao: 'Local de teste CT-01.1 API',
          modelo: 'Modelo de teste CT-01.1 API',
          clienteId: 'cliente-ct-01',
        },
      });

      expect(response.status()).toBe(201);
      const body = (await response.json()) as { id: string; estado: string };
      expect(body.estado).toBe('online');

      // BR-01 / RNF-01: o gémeo digital recebe os primeiros dados no máximo 1 minuto depois do registo.
      await expect
        .poll(
          async () => {
            const machine = await request.get(`/api/machines/${body.id}`);
            return (await machine.json()) as { localizacao: string; temperatura: number | null; ultimaAtualizacao: string | null };
          },
          { timeout: 60_000, intervals: [250, 500, 1000] },
        )
        .toMatchObject({ localizacao: 'Local de teste CT-01.1 API', temperatura: 6.5 });
      expect(Date.now() - submittedAt).toBeLessThanOrEqual(60_000);
    } finally {
      await simulator.stop();
    }
  });

  test('CT-01.2 Máquina sem ligação: erro "Falha de ligação ao sensor" e registo interrompido', async ({ request }) => {
    const database = createTestDatabase();

    try {
      const response = await request.post('/api/machines', {
        data: {
          sensorId: sensorSemLigacao,
          localizacao: 'Local de teste CT-01.2 API',
          modelo: 'Modelo de teste CT-01.2 API',
          clienteId: 'cliente-ct-01',
        },
      });

      expect(response.status()).toBe(502);
      expect(await response.json()).toEqual({ message: 'Falha de ligação ao sensor' });

      const saved = await database.query<{ total: string }>(
        `SELECT count(*)::text AS total FROM sensor_associations WHERE sensor_id = $1`,
        [sensorSemLigacao],
      );
      expect(saved.rows[0]?.total).toBe('0');
    } finally {
      await database.end();
    }
  });
});
