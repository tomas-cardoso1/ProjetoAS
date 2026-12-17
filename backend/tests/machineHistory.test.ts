import { describe, expect, it } from 'vitest';
import {
  diffStock,
  InvalidHistoryPeriodError,
  MachineHistoryService,
  resolvePeriod,
  stockEvents,
  summariseProducts,
  temperatureSeries,
  type HistoryRepository,
  type ReadingRecord,
} from '../src/history/history';

const now = new Date('2026-12-17T12:00:00.000Z');
const machineId = '00000000-0000-4000-8000-000000000999';

function reading(em: string, temperatura: number, unidades: Record<string, number>): ReadingRecord {
  return {
    em: new Date(em),
    temperatura,
    estadoOperacional: 'normal',
    produtos: Object.entries(unidades).map(([produtoId, value]) => ({ produtoId, nome: produtoId.toUpperCase(), unidades: value })),
  };
}

describe('UC-12.S1 período do histórico', () => {
  it('sem datas usa os últimos 7 dias', () => {
    const period = resolvePeriod({}, now);
    expect(period.ate).toEqual(now);
    expect(period.de.toISOString()).toBe('2026-12-10T12:00:00.000Z');
  });

  it('recusa um início igual ou depois do fim', () => {
    expect(() => resolvePeriod({ de: '2026-12-17T00:00:00Z', ate: '2026-12-16T00:00:00Z' }, now)).toThrow(InvalidHistoryPeriodError);
  });

  it('aceita 90 dias e recusa mais de 90 dias', () => {
    expect(() => resolvePeriod({ de: '2026-09-18T12:00:00Z', ate: '2026-12-17T12:00:00Z' }, now)).not.toThrow();
    expect(() => resolvePeriod({ de: '2026-09-18T11:59:59Z', ate: '2026-12-17T12:00:00Z' }, now)).toThrow(InvalidHistoryPeriodError);
  });

  it('recusa datas mal formadas', () => {
    expect(() => resolvePeriod({ de: 'ontem' }, now)).toThrow(InvalidHistoryPeriodError);
  });
});

describe('UC-12.S1 alterações de stock', () => {
  it('indica produtos novos, retirados e quantidades alteradas', () => {
    const changes = diffStock(
      [
        { produtoId: 'agua', nome: 'Água', unidades: 10 },
        { produtoId: 'sumo', nome: 'Sumo', unidades: 4 },
      ],
      [
        { produtoId: 'agua', nome: 'Água', unidades: 7 },
        { produtoId: 'leite', nome: 'Leite', unidades: 12 },
      ],
    );
    expect(changes).toEqual([
      { produtoId: 'agua', nome: 'Água', antes: 10, depois: 7 },
      { produtoId: 'leite', nome: 'Leite', antes: null, depois: 12 },
      { produtoId: 'sumo', nome: 'Sumo', antes: 4, depois: null },
    ]);
  });

  it('só cria um evento quando o stock muda entre leituras', () => {
    const events = stockEvents(reading('2026-12-15T00:00:00Z', 6, { agua: 10 }), [
      reading('2026-12-16T00:00:00Z', 6, { agua: 10 }),
      reading('2026-12-16T06:00:00Z', 6, { agua: 8 }),
    ]);
    expect(events).toEqual([
      { tipo: 'stock', em: '2026-12-16T06:00:00.000Z', alteracoes: [{ produtoId: 'agua', nome: 'AGUA', antes: 10, depois: 8 }] },
    ]);
  });

  it('resume os produtos que estiveram na máquina no período', () => {
    const products = summariseProducts([
      reading('2026-12-16T00:00:00Z', 6, { agua: 10 }),
      reading('2026-12-16T06:00:00Z', 6, { agua: 3, sumo: 5 }),
      reading('2026-12-16T12:00:00Z', 6, { agua: 20, sumo: 5 }),
    ]);
    expect(products).toEqual([
      {
        produtoId: 'agua',
        nome: 'AGUA',
        primeiraLeitura: '2026-12-16T00:00:00.000Z',
        ultimaLeitura: '2026-12-16T12:00:00.000Z',
        unidadesMinimas: 3,
        unidadesMaximas: 20,
        unidadesNaUltimaLeitura: 20,
      },
      {
        produtoId: 'sumo',
        nome: 'SUMO',
        primeiraLeitura: '2026-12-16T06:00:00.000Z',
        ultimaLeitura: '2026-12-16T12:00:00.000Z',
        unidadesMinimas: 5,
        unidadesMaximas: 5,
        unidadesNaUltimaLeitura: 5,
      },
    ]);
  });
});

function repository(overrides: Partial<HistoryRepository> = {}): HistoryRepository {
  return {
    findMachine: async (id) => (id === machineId ? { id, localizacao: 'Local', modelo: 'Modelo' } : null),
    readings: async () => ({
      anterior: null,
      leituras: [reading('2026-12-16T00:00:00Z', 5, { agua: 10 }), reading('2026-12-16T06:00:00Z', 9.5, { agua: 8 })],
    }),
    alerts: async () => [
      { alertaId: 1, em: new Date('2026-12-16T06:00:01Z'), tipo: 'temperatura', prioridade: 'Alta', estado: 'Tratado', motivo: 'Temperatura alta' },
    ],
    interventions: async () => [
      { alertaId: 1, em: new Date('2026-12-16T08:00:00Z'), estado: 'Tratado', acao: 'Termóstato ajustado', motivo: 'Temperatura alta' },
    ],
    temperatureLimits: async () => null,
    ...overrides,
  };
}

describe('UC-12.S1 série de temperatura', () => {
  const period = { de: new Date('2026-12-16T00:00:00Z'), ate: new Date('2026-12-16T04:00:00Z') };

  it('com poucas leituras, um ponto por leitura', () => {
    const series = temperatureSeries([reading('2026-12-16T01:00:00Z', 5, {}), reading('2026-12-16T02:00:00Z', 9, {})], period);
    expect(series).toEqual([
      { em: '2026-12-16T01:00:00.000Z', valor: 5, minima: 5, maxima: 5, leituras: 1 },
      { em: '2026-12-16T02:00:00.000Z', valor: 9, minima: 9, maxima: 9, leituras: 1 },
    ]);
  });

  it('com mais leituras do que o máximo de pontos, agrupa por intervalos iguais com média, mínima e máxima', () => {
    const readings = [
      reading('2026-12-16T00:10:00Z', 4, {}),
      reading('2026-12-16T00:20:00Z', 6, {}),
      reading('2026-12-16T03:30:00Z', 10, {}),
    ];
    expect(temperatureSeries(readings, period, 2)).toEqual([
      { em: '2026-12-16T01:00:00.000Z', valor: 5, minima: 4, maxima: 6, leituras: 2 },
      { em: '2026-12-16T03:00:00.000Z', valor: 10, minima: 10, maxima: 10, leituras: 1 },
    ]);
  });
});

describe('UC-12.S1 serviço do histórico', () => {
  it('devolve os limites de temperatura da máquina ou os por defeito (2 °C a 8 °C)', async () => {
    const defaults = await new MachineHistoryService(repository(), () => now).get(machineId);
    expect(defaults?.limitesTemperatura).toEqual({ minima: 2, maxima: 8 });
    expect(defaults?.temperaturas.map((point) => point.valor)).toEqual([5, 9.5]);
    const custom = await new MachineHistoryService(repository({ temperatureLimits: async () => ({ minima: 0, maxima: 6 }) }), () => now).get(machineId);
    expect(custom?.limitesTemperatura).toEqual({ minima: 0, maxima: 6 });
  });

  it('junta stock, alertas e intervenções, mais recentes primeiro, com o resumo da temperatura', async () => {
    const history = await new MachineHistoryService(repository(), () => now).get(machineId);
    expect(history?.eventos.map((event) => event.tipo)).toEqual(['intervencao', 'alerta', 'stock', 'stock']);
    expect(history?.resumo).toEqual({
      leituras: 2,
      temperaturaMinima: 5,
      temperaturaMaxima: 9.5,
      temperaturaMedia: 7.3,
      alteracoesDeStock: 2,
      alertas: 1,
      intervencoes: 1,
    });
    expect(history?.semDados).toBe(false);
  });

  it('A1: filtra por tipo de informação', async () => {
    const history = await new MachineHistoryService(repository(), () => now).get(machineId, { tipo: 'intervencoes' });
    expect(history?.eventos.map((event) => event.tipo)).toEqual(['intervencao']);
    expect(history?.produtos).toEqual([]);
  });

  it('E1: sem dados no período', async () => {
    const empty = repository({ readings: async () => ({ anterior: null, leituras: [] }), alerts: async () => [], interventions: async () => [] });
    const history = await new MachineHistoryService(empty, () => now).get(machineId);
    expect(history?.semDados).toBe(true);
    expect(history?.eventos).toEqual([]);
    expect(history?.resumo.temperaturaMedia).toBeNull();
  });

  it('máquina inexistente ou identificador inválido devolve null', async () => {
    const service = new MachineHistoryService(repository(), () => now);
    expect(await service.get('00000000-0000-4000-8000-000000000000')).toBeNull();
    expect(await service.get('nao-e-uuid')).toBeNull();
  });
});
