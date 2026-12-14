import { expect, test } from '@playwright/test';
import { aveiroNetwork } from '../map-support';

interface MachineSummary {
  id: string;
  estado: 'online' | 'alerta' | 'offline';
  ultimaAtualizacao: string | null;
  latitude: number | null;
  longitude: number | null;
}

const seedIds = [...aveiroNetwork.online, ...aveiroNetwork.alerta, ...aveiroNetwork.offline];

test.describe('UC-04 Visualizar mapa de rede das máquinas (API)', () => {
  test('CT-04.1 Rede com 20 máquinas em Aveiro: localização e estado de cada máquina', async ({ request }) => {
    const response = await request.get('/api/machines');
    expect(response.status()).toBe(200);
    const machines = ((await response.json()) as MachineSummary[]).filter((machine) => seedIds.includes(machine.id));

    expect(machines).toHaveLength(20);
    for (const machine of machines) {
      // Coordenadas dentro do concelho de Aveiro.
      expect(machine.latitude).toBeGreaterThan(40.55);
      expect(machine.latitude).toBeLessThan(40.75);
      expect(machine.longitude).toBeGreaterThan(-8.75);
      expect(machine.longitude).toBeLessThan(-8.5);
    }
    for (const [state, ids] of Object.entries(aveiroNetwork)) {
      expect(machines.filter((machine) => machine.estado === state).map((machine) => machine.id).sort()).toEqual([...ids].sort());
    }
  });

  test('CT-04.2 Lista de contingência filtrada por estado: só máquinas "Offline", com a hora da última atualização', async ({ request }) => {
    const response = await request.get('/api/machines?estado=offline');
    expect(response.status()).toBe(200);
    const machines = (await response.json()) as MachineSummary[];

    expect(machines.every((machine) => machine.estado === 'offline')).toBe(true);
    expect(machines.map((machine) => machine.id)).toEqual(expect.arrayContaining(aveiroNetwork.offline));
    for (const machine of machines.filter((m) => aveiroNetwork.offline.includes(m.id))) {
      expect(machine.ultimaAtualizacao).not.toBeNull();
    }
  });

  test('CT-04.1 BR-02 máquina com alerta ativo aparece "Com alerta" e deixa de aparecer como Online', async ({ request }) => {
    const alertas = (await (await request.get('/api/machines?estado=alerta')).json()) as MachineSummary[];
    const online = (await (await request.get('/api/machines?estado=online')).json()) as MachineSummary[];

    expect(alertas.map((machine) => machine.id)).toEqual(expect.arrayContaining(aveiroNetwork.alerta));
    expect(online.map((machine) => machine.id)).not.toEqual(expect.arrayContaining([aveiroNetwork.alerta[0]]));
  });
});
