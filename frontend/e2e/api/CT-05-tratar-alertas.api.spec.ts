import { expect, test } from '@playwright/test';
import { machineWithTemperatureAlert, type AlertDetailJson, type AlertJson } from '../alert-support';
import { registerTestMachine, TestSensor, uniqueSensorId } from '../sensor-support';

interface ReadingErrorJson {
  sensorId: string;
  motivo: string;
}

test.describe('UC-05.S2 Consultar, filtrar e tratar alertas (API)', () => {
  test('CT-05.2 Leitura corrompida ou com valores nulos: é rejeitada, fica registada e não cria alerta', async ({ request }) => {
    const sensor = await TestSensor.connect(uniqueSensorId('sensor-ct-05-2-api'));
    try {
      const machineId = await registerTestMachine(request, sensor, 'Local de teste CT-05.2 API');

      await sensor.publishRaw('{"temperatura": 12.5, "timestamp": ');
      await sensor.publishReading({ temperatura: null });
      await sensor.publishReading({ temperatura: 'quente' });

      // RNF-06: as três leituras ficam no registo de erros, com o motivo.
      await expect
        .poll(async () => {
          const errors = (await (await request.get(`/api/sensor-reading-errors?sensorId=${sensor.sensorId}`)).json()) as ReadingErrorJson[];
          return errors.map((error) => error.motivo).sort();
        })
        .toEqual(['Campo temperatura em falta ou inválido', 'Campo temperatura em falta ou inválido', 'Pacote corrompido (JSON inválido)']);

      // Uma leitura válida a seguir mostra que o sensor continua a ser lido e que nenhuma das inválidas foi guardada.
      await sensor.publishReading({ temperatura: 6.5 });
      await expect
        .poll(async () => ((await (await request.get(`/api/machines/${machineId}`)).json()) as { temperatura: number | null }).temperatura)
        .toBe(6.5);

      const alerts = (await (await request.get(`/api/alerts?maquinaId=${machineId}`)).json()) as AlertJson[];
      expect(alerts).toHaveLength(0);
      const machine = (await (await request.get(`/api/machines/${machineId}`)).json()) as { estado: string };
      expect(machine.estado).toBe('online');
    } finally {
      await sensor.close();
    }
  });

  test('CT-05.3 Tratar alerta: passa a "Em análise" e a "Tratado" com a ação tomada, e o histórico fica registado', async ({ request }) => {
    const { sensor, machineId, alertId } = await machineWithTemperatureAlert(request, 'sensor-ct-05-3-api');
    try {
      const detail = (await (await request.get(`/api/alerts/${alertId}`)).json()) as AlertDetailJson;
      expect(detail).toMatchObject({ id: alertId, maquinaId: machineId, estado: 'Por tratar', estadoMaquina: 'alerta', situacaoNormalizada: false });
      expect(detail.historico.map((entry) => entry.estado)).toEqual(['Por tratar']);

      const analysing = await request.patch(`/api/alerts/${alertId}`, { data: { estado: 'Em análise' } });
      expect(analysing.status()).toBe(200);
      expect(((await analysing.json()) as AlertDetailJson).estado).toBe('Em análise');

      // BR-08: não se pode marcar como tratado sem indicar a ação tomada.
      const withoutAction = await request.patch(`/api/alerts/${alertId}`, { data: { estado: 'Tratado', acao: '   ' } });
      expect(withoutAction.status()).toBe(400);
      expect(await withoutAction.json()).toEqual({ message: 'Indique a ação tomada' });

      const treated = await request.patch(`/api/alerts/${alertId}`, {
        data: { estado: 'Tratado', acao: 'Técnico ajustou o termóstato da máquina' },
      });
      expect(treated.status()).toBe(200);
      const treatedDetail = (await treated.json()) as AlertDetailJson;
      expect(treatedDetail.estado).toBe('Tratado');
      expect(treatedDetail.historico.map(({ estado, acao }) => ({ estado, acao }))).toEqual([
        { estado: 'Por tratar', acao: null },
        { estado: 'Em análise', acao: null },
        { estado: 'Tratado', acao: 'Técnico ajustou o termóstato da máquina' },
      ]);

      // Sem alertas ativos, a máquina deixa de estar «Com alerta» (BR-02).
      const machine = (await (await request.get(`/api/machines/${machineId}`)).json()) as { estado: string };
      expect(machine.estado).toBe('online');

      const again = await request.patch(`/api/alerts/${alertId}`, { data: { estado: 'Em análise' } });
      expect(again.status()).toBe(400);
      expect(await again.json()).toEqual({ message: 'O alerta já foi tratado' });
    } finally {
      await sensor.close();
    }
  });

  test('CT-05.3 Pedidos inválidos: alerta inexistente devolve 404 e estado desconhecido devolve 400', async ({ request }) => {
    expect((await request.get('/api/alerts/999999')).status()).toBe(404);
    expect((await request.patch('/api/alerts/999999', { data: { estado: 'Em análise' } })).status()).toBe(404);
    expect((await request.patch('/api/alerts/1', { data: { estado: 'Arquivado' } })).status()).toBe(400);
  });

  test('CT-05.4 Filtrar alertas por prioridade, estado e máquina', async ({ request }) => {
    const { sensor, machineId, alertId } = await machineWithTemperatureAlert(request, 'sensor-ct-05-4-api');
    try {
      const highPending = (await (await request.get(`/api/alerts?prioridade=Alta&estado=${encodeURIComponent('Por tratar')}`)).json()) as AlertJson[];
      expect(highPending.length).toBeGreaterThanOrEqual(5);
      expect(highPending.every((alert) => alert.prioridade === 'Alta' && alert.estado === 'Por tratar')).toBe(true);
      expect(highPending.map((alert) => alert.id)).toContain(alertId);

      const byMachine = (await (await request.get(`/api/alerts?maquinaId=${machineId}`)).json()) as AlertJson[];
      expect(byMachine.map((alert) => alert.id)).toEqual([alertId]);

      const lowPriority = (await (await request.get(`/api/alerts?prioridade=Baixa&maquinaId=${machineId}`)).json()) as AlertJson[];
      expect(lowPriority).toHaveLength(0);

      expect((await request.get('/api/alerts?prioridade=Urgente')).status()).toBe(400);
    } finally {
      await sensor.close();
    }
  });

  test('CT-05.5 Situação já normalizada: a temperatura voltou ao intervalo antes de o gestor abrir o alerta', async ({ request }) => {
    const { sensor, alertId } = await machineWithTemperatureAlert(request, 'sensor-ct-05-5-api');
    try {
      await sensor.publishReading({ temperatura: 6 });
      await expect
        .poll(async () => ((await (await request.get(`/api/alerts/${alertId}`)).json()) as AlertDetailJson).situacaoNormalizada)
        .toBe(true);
      const detail = (await (await request.get(`/api/alerts/${alertId}`)).json()) as AlertDetailJson;
      expect(detail.ultimaLeitura?.temperatura).toBe(6);
      expect(detail.estado).toBe('Por tratar');
    } finally {
      await sensor.close();
    }
  });
});
