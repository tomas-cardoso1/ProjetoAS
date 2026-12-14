import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTestDatabase } from '../support';
import { offlineMachineId, onlineMachineId } from './support-api';

interface MachineDetails {
  estado: 'online' | 'alerta' | 'offline';
  temperatura: number | null;
  estadoOperacional: string | null;
  ultimaAtualizacao: string | null;
  dadosAtuais: boolean;
}

test.describe('UC-02 Consultar estado de uma máquina (API)', () => {
  test('CT-02.1 Máquina online: estado "Online", temperatura atual e dados de funcionamento', async ({ request }) => {
    const response = await request.get(`/api/machines/${onlineMachineId}`);

    expect(response.status()).toBe(200);
    const machine = (await response.json()) as MachineDetails;
    expect(machine).toMatchObject({
      estado: 'online',
      temperatura: 6.5,
      estadoOperacional: 'normal',
      dadosAtuais: true,
    });
    expect(machine.ultimaAtualizacao).not.toBeNull();
  });

  test('CT-02.2 Máquina offline: estado "Offline" e data do último dado recebido', async ({ request }) => {
    const response = await request.get(`/api/machines/${offlineMachineId}`);

    expect(response.status()).toBe(200);
    const machine = (await response.json()) as MachineDetails;
    expect(machine.estado).toBe('offline');
    expect(machine.dadosAtuais).toBe(false);
    expect(machine.temperatura).toBe(7.2);
    expect(Date.now() - Date.parse(machine.ultimaAtualizacao ?? '')).toBeGreaterThan(10 * 60 * 1000);
  });

  test.describe('CT-02.2 BR-03 valores de fronteira (10 minutos, CR-01)', () => {
    const machineAt9 = randomUUID();
    const machineAt11 = randomUUID();

    test.beforeAll(async () => {
      const database = createTestDatabase();
      try {
        for (const [id, minutes] of [[machineAt9, 9], [machineAt11, 11]] as const) {
          await database.query(
            `INSERT INTO machines (id, customer_id, location, model) VALUES ($1, 'cliente-ct-01', $2, 'Modelo CT-02.2 fronteira')`,
            [id, `Fronteira CT-02.2 ${minutes} min`],
          );
          await database.query(
            `INSERT INTO machine_readings (machine_id, source_timestamp, temperature, operational_status, products, lots)
             VALUES ($1, now() - make_interval(mins => $2), 6.0, 'normal', '[]', '[]')`,
            [id, minutes],
          );
        }
      } finally {
        await database.end();
      }
    });

    test.afterAll(async () => {
      const database = createTestDatabase();
      try {
        await database.query('DELETE FROM machines WHERE id = ANY($1::uuid[])', [[machineAt9, machineAt11]]);
      } finally {
        await database.end();
      }
    });

    test('CT-02.2 última leitura há 9 minutos continua "Online"', async ({ request }) => {
      const machine = (await (await request.get(`/api/machines/${machineAt9}`)).json()) as MachineDetails;
      expect(machine.estado).toBe('online');
    });

    test('CT-02.2 última leitura há 11 minutos passa a "Offline" com a hora da última atualização', async ({ request }) => {
      const machine = (await (await request.get(`/api/machines/${machineAt11}`)).json()) as MachineDetails;
      expect(machine.estado).toBe('offline');
      expect(machine.ultimaAtualizacao).not.toBeNull();
      expect(machine.dadosAtuais).toBe(false);
    });
  });
});
