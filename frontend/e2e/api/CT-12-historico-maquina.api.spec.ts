import { expect, test } from '@playwright/test';
import { machineWithTemperatureAlert } from '../alert-support';

interface HistoryJson {
  maquinaId: string;
  semDados: boolean;
  limitesTemperatura: { minima: number; maxima: number };
  temperaturas: { em: string; valor: number; leituras: number }[];
  resumo: { leituras: number; temperaturaMaxima: number | null; alertas: number; intervencoes: number; alteracoesDeStock: number };
  produtos: { produtoId: string; unidadesMinimas: number; unidadesMaximas: number; unidadesNaUltimaLeitura: number }[];
  eventos: Array<{
    tipo: 'stock' | 'alerta' | 'intervencao';
    em: string;
    alteracoes?: { produtoId: string; antes: number | null; depois: number | null }[];
    estado?: string;
    acao?: string | null;
  }>;
}

const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
const water = (unidades: number) => ({ produtoId: 'agua-50', nome: 'Água 50 cl', unidades, capacidadeMaxima: 24, stockMinimo: 2 });

test.describe('UC-12.S1 Consultar histórico de uma máquina (API)', () => {
  test('CT-12.1 Histórico com produtos e stock, alertas e intervenções; A1 filtro por tipo', async ({ request }) => {
    // Máquina de teste com um alerta de temperatura «Por tratar» (leitura atual a 9.5 °C).
    const { sensor, machineId, alertId } = await machineWithTemperatureAlert(request, 'sensor-ct-12-1-api');
    try {
      // Leituras anteriores de stock: 20 unidades há 3 horas e 14 há 2 horas (vendas).
      await sensor.publishReading({ timestamp: hoursAgo(3), produtos: [water(20)] });
      await sensor.publishReading({ timestamp: hoursAgo(2), produtos: [water(14)] });
      await expect
        .poll(async () => ((await (await request.get(`/api/machines/${machineId}/history`)).json()) as HistoryJson).resumo.leituras)
        .toBe(3);

      // Intervenção: o gestor trata o alerta com a ação tomada (BR-08).
      expect((await request.patch(`/api/alerts/${alertId}`, { data: { estado: 'Em análise' } })).ok()).toBe(true);
      expect(
        (await request.patch(`/api/alerts/${alertId}`, { data: { estado: 'Tratado', acao: 'Técnico ajustou o termóstato' } })).ok(),
      ).toBe(true);

      const response = await request.get(`/api/machines/${machineId}/history`);
      expect(response.status()).toBe(200);
      const history = (await response.json()) as HistoryJson;
      expect(history.semDados).toBe(false);
      expect(history.resumo).toMatchObject({ leituras: 3, temperaturaMaxima: 9.5, alertas: 1, intervencoes: 2 });
      // Temperatura ao longo do tempo: uma leitura por ponto, por ordem cronológica, com os limites por defeito (2 °C a 8 °C).
      expect(history.temperaturas.map((point) => point.valor)).toEqual([6.5, 6.5, 9.5]);
      expect(history.limitesTemperatura).toEqual({ minima: 2, maxima: 8 });
      expect(history.produtos).toEqual([
        expect.objectContaining({ produtoId: 'agua-50', unidadesMinimas: 14, unidadesMaximas: 20 }),
      ]);

      // Mais recentes primeiro; a 1.ª leitura de stock indica a entrada do produto e a 2.ª as vendas (20 → 14).
      const times = history.eventos.map((event) => event.em);
      expect([...times].sort().reverse()).toEqual(times);
      const stock = history.eventos.filter((event) => event.tipo === 'stock');
      expect(stock.map((event) => event.alteracoes)).toContainEqual([{ produtoId: 'agua-50', nome: 'Água 50 cl', antes: 20, depois: 14 }]);
      expect(history.eventos.filter((event) => event.tipo === 'alerta')).toHaveLength(1);
      const interventions = history.eventos.filter((event) => event.tipo === 'intervencao');
      expect(interventions.map((event) => [event.estado, event.acao])).toEqual([
        ['Tratado', 'Técnico ajustou o termóstato'],
        ['Em análise', null],
      ]);

      // A1: só intervenções.
      const filtered = (await (await request.get(`/api/machines/${machineId}/history?tipo=intervencoes`)).json()) as HistoryJson;
      expect(filtered.eventos.map((event) => event.tipo)).toEqual(['intervencao', 'intervencao']);
      expect(filtered.produtos).toEqual([]);

      // Período escolhido: só as últimas 2 h 30 min deixam de fora a leitura de há 3 horas.
      const recent = (await (
        await request.get(`/api/machines/${machineId}/history?de=${encodeURIComponent(hoursAgo(2.5))}&tipo=produtos`)
      ).json()) as HistoryJson;
      expect(recent.resumo.leituras).toBe(2);
      expect(recent.produtos[0]).toMatchObject({ unidadesMaximas: 14 });
    } finally {
      await sensor.close();
    }
  });

  test('CT-12.2 Sem dados no período escolhido; período inválido e máquina inexistente', async ({ request }) => {
    const machineId = '00000000-0000-4000-8000-000000000201';
    const empty = await request.get(`/api/machines/${machineId}/history?de=2025-01-01T00:00:00Z&ate=2025-01-31T23:59:59Z`);
    expect(empty.status()).toBe(200);
    const history = (await empty.json()) as HistoryJson;
    expect(history.semDados).toBe(true);
    expect(history.eventos).toEqual([]);
    expect(history.resumo.leituras).toBe(0);

    // Fronteiras do período: início depois do fim e mais de 90 dias são recusados; 90 dias certos são aceites.
    const reversed = await request.get(`/api/machines/${machineId}/history?de=2025-02-01T00:00:00Z&ate=2025-01-01T00:00:00Z`);
    expect(reversed.status()).toBe(400);
    expect(((await reversed.json()) as { message: string }).message).toContain('Período inválido');
    expect((await request.get(`/api/machines/${machineId}/history?de=2025-01-01T00:00:00Z&ate=2025-04-01T00:00:01Z`)).status()).toBe(400);
    expect((await request.get(`/api/machines/${machineId}/history?de=2025-01-01T00:00:00Z&ate=2025-04-01T00:00:00Z`)).status()).toBe(200);

    expect((await request.get('/api/machines/00000000-0000-4000-8000-000000000999/history')).status()).toBe(404);
  });
});
