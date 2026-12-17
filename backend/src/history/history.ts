// UC-12.S1: histórico de uma máquina num período (temperatura, produtos e stock, alertas e intervenções, BR-08).
import { DEFAULT_TEMPERATURE_LIMITS, type TemperatureLimits } from '../alerts/alerts';

export type HistoryType = 'produtos' | 'alertas' | 'intervencoes';

/** Período por defeito quando o gestor não escolhe datas: os últimos 7 dias. */
export const DEFAULT_PERIOD_DAYS = 7;
/** Período máximo de uma consulta, para a resposta não crescer sem limite (RNF-02). */
export const MAX_PERIOD_DAYS = 90;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
/** Pontos no máximo na série de temperatura; acima disto as leituras são agrupadas por intervalos de tempo iguais. */
export const MAX_TEMPERATURE_POINTS = 300;

export interface HistoryQuery {
  de?: string;
  ate?: string;
  tipo?: HistoryType;
}

export interface HistoryPeriod {
  de: Date;
  ate: Date;
}

export interface ProductSnapshot {
  produtoId: string;
  nome: string;
  unidades: number;
}

export interface ReadingRecord {
  em: Date;
  temperatura: number;
  estadoOperacional: string;
  produtos: unknown[];
}

export interface AlertRecord {
  alertaId: number;
  em: Date;
  tipo: string;
  prioridade: string;
  estado: string;
  motivo: string;
}

export interface InterventionRecord {
  alertaId: number;
  em: Date;
  estado: string;
  acao: string | null;
  motivo: string;
}

export interface MachineRecord {
  id: string;
  localizacao: string;
  modelo: string;
}

export interface HistoryRepository {
  findMachine(id: string): Promise<MachineRecord | null>;
  /** Leituras do período, por ordem cronológica, e a última leitura antes do período (base de comparação). */
  readings(machineId: string, period: HistoryPeriod): Promise<{ anterior: ReadingRecord | null; leituras: ReadingRecord[] }>;
  alerts(machineId: string, period: HistoryPeriod): Promise<AlertRecord[]>;
  interventions(machineId: string, period: HistoryPeriod): Promise<InterventionRecord[]>;
  /** Intervalo de temperatura aceitável configurado para a máquina (UC-06), ou null para o por defeito. */
  temperatureLimits(machineId: string): Promise<TemperatureLimits | null>;
}

export interface TemperaturePoint {
  em: string;
  /** Temperatura da leitura ou, num grupo de leituras, a média do grupo. */
  valor: number;
  minima: number;
  maxima: number;
  leituras: number;
}

export interface StockChange {
  produtoId: string;
  nome: string;
  antes: number | null;
  depois: number | null;
}

export type HistoryEvent =
  | { tipo: 'stock'; em: string; alteracoes: StockChange[] }
  | { tipo: 'alerta'; em: string; alertaId: number; tipoAlerta: string; prioridade: string; estado: string; motivo: string }
  | { tipo: 'intervencao'; em: string; alertaId: number; estado: string; acao: string | null; motivo: string };

export interface ProductHistory {
  produtoId: string;
  nome: string;
  primeiraLeitura: string;
  ultimaLeitura: string;
  unidadesMinimas: number;
  unidadesMaximas: number;
  unidadesNaUltimaLeitura: number;
}

export interface HistorySummary {
  leituras: number;
  temperaturaMinima: number | null;
  temperaturaMaxima: number | null;
  temperaturaMedia: number | null;
  alteracoesDeStock: number;
  alertas: number;
  intervencoes: number;
}

export interface MachineHistory {
  maquinaId: string;
  localizacao: string;
  modelo: string;
  de: string;
  ate: string;
  tipo: HistoryType | null;
  semDados: boolean;
  resumo: HistorySummary;
  limitesTemperatura: TemperatureLimits;
  temperaturas: TemperaturePoint[];
  produtos: ProductHistory[];
  eventos: HistoryEvent[];
}

export class InvalidHistoryPeriodError extends Error {
  constructor(message = 'Período inválido') {
    super(message);
    this.name = 'InvalidHistoryPeriodError';
  }
}

/** Interpreta o período pedido; sem datas, usa os últimos 7 dias até agora. */
export function resolvePeriod(query: HistoryQuery, now: Date): HistoryPeriod {
  const ate = query.ate ? new Date(query.ate) : now;
  const de = query.de ? new Date(query.de) : new Date(ate.getTime() - DEFAULT_PERIOD_DAYS * MILLISECONDS_PER_DAY);
  if (Number.isNaN(de.getTime()) || Number.isNaN(ate.getTime())) {
    throw new InvalidHistoryPeriodError('Período inválido: datas mal formadas');
  }
  if (de.getTime() >= ate.getTime()) {
    throw new InvalidHistoryPeriodError('Período inválido: a data de início tem de ser anterior à data de fim');
  }
  if (ate.getTime() - de.getTime() > MAX_PERIOD_DAYS * MILLISECONDS_PER_DAY) {
    throw new InvalidHistoryPeriodError(`Período inválido: no máximo ${MAX_PERIOD_DAYS} dias`);
  }
  return { de, ate };
}

/** Lê os produtos de uma leitura, ignorando entradas sem identificador ou sem unidades numéricas. */
export function toProductSnapshots(produtos: unknown[]): ProductSnapshot[] {
  const snapshots: ProductSnapshot[] = [];
  for (const product of produtos) {
    if (typeof product !== 'object' || product === null) continue;
    const { produtoId, nome, unidades } = product as Record<string, unknown>;
    if (typeof produtoId !== 'string' || typeof unidades !== 'number') continue;
    snapshots.push({ produtoId, nome: typeof nome === 'string' ? nome : produtoId, unidades });
  }
  return snapshots;
}

/** Diferenças de stock entre duas leituras: produtos novos (antes null), retirados (depois null) e quantidades alteradas. */
export function diffStock(previous: ProductSnapshot[] | null, current: ProductSnapshot[]): StockChange[] {
  const before = new Map((previous ?? []).map((product) => [product.produtoId, product]));
  const changes: StockChange[] = [];
  for (const product of current) {
    const old = before.get(product.produtoId);
    if (!old || old.unidades !== product.unidades) {
      changes.push({ produtoId: product.produtoId, nome: product.nome, antes: old?.unidades ?? null, depois: product.unidades });
    }
    before.delete(product.produtoId);
  }
  for (const removed of before.values()) {
    changes.push({ produtoId: removed.produtoId, nome: removed.nome, antes: removed.unidades, depois: null });
  }
  return changes;
}

/** Produtos que estiveram na máquina no período, com a primeira e a última leitura e as unidades mínima e máxima. */
export function summariseProducts(readings: ReadingRecord[]): ProductHistory[] {
  const products = new Map<string, ProductHistory>();
  for (const reading of readings) {
    const em = reading.em.toISOString();
    for (const product of toProductSnapshots(reading.produtos)) {
      const current = products.get(product.produtoId);
      if (!current) {
        products.set(product.produtoId, {
          produtoId: product.produtoId,
          nome: product.nome,
          primeiraLeitura: em,
          ultimaLeitura: em,
          unidadesMinimas: product.unidades,
          unidadesMaximas: product.unidades,
          unidadesNaUltimaLeitura: product.unidades,
        });
        continue;
      }
      current.nome = product.nome;
      current.ultimaLeitura = em;
      current.unidadesMinimas = Math.min(current.unidadesMinimas, product.unidades);
      current.unidadesMaximas = Math.max(current.unidadesMaximas, product.unidades);
      current.unidadesNaUltimaLeitura = product.unidades;
    }
  }
  return [...products.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}

/** Eventos de stock: uma entrada por leitura em que alguma quantidade mudou em relação à leitura anterior. */
export function stockEvents(previous: ReadingRecord | null, readings: ReadingRecord[]): HistoryEvent[] {
  const events: HistoryEvent[] = [];
  let last = previous ? toProductSnapshots(previous.produtos) : null;
  for (const reading of readings) {
    const current = toProductSnapshots(reading.produtos);
    const alteracoes = diffStock(last, current);
    if (alteracoes.length > 0) events.push({ tipo: 'stock', em: reading.em.toISOString(), alteracoes });
    last = current;
  }
  return events;
}

/**
 * Série da temperatura ao longo do período: uma leitura por ponto ou, com mais de MAX_TEMPERATURE_POINTS
 * leituras, grupos de intervalos de tempo iguais com a média, a mínima e a máxima de cada grupo.
 */
export function temperatureSeries(readings: ReadingRecord[], period: HistoryPeriod, maxPoints = MAX_TEMPERATURE_POINTS): TemperaturePoint[] {
  if (readings.length <= maxPoints) {
    return readings.map((reading) => ({
      em: reading.em.toISOString(),
      valor: reading.temperatura,
      minima: reading.temperatura,
      maxima: reading.temperatura,
      leituras: 1,
    }));
  }
  const start = period.de.getTime();
  const width = (period.ate.getTime() - start) / maxPoints;
  const buckets = new Map<number, ReadingRecord[]>();
  for (const reading of readings) {
    const bucket = Math.min(maxPoints - 1, Math.max(0, Math.floor((reading.em.getTime() - start) / width)));
    const group = buckets.get(bucket) ?? [];
    group.push(reading);
    buckets.set(bucket, group);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([bucket, group]) => {
      const values = group.map((reading) => reading.temperatura);
      return {
        em: new Date(start + (bucket + 0.5) * width).toISOString(),
        valor: round(values.reduce((sum, value) => sum + value, 0) / values.length),
        minima: Math.min(...values),
        maxima: Math.max(...values),
        leituras: group.length,
      };
    });
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export class MachineHistoryService {
  constructor(
    private readonly repository: HistoryRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async get(machineId: string, query: HistoryQuery = {}): Promise<MachineHistory | null> {
    if (!isUuid(machineId)) return null;
    const period = resolvePeriod(query, this.clock());
    const machine = await this.repository.findMachine(machineId);
    if (!machine) return null;

    const [{ anterior, leituras }, alerts, interventions, limits] = await Promise.all([
      this.repository.readings(machineId, period),
      this.repository.alerts(machineId, period),
      this.repository.interventions(machineId, period),
      this.repository.temperatureLimits(machineId),
    ]);

    const temperatures = leituras.map((reading) => reading.temperatura);
    const stock = stockEvents(anterior, leituras);
    const alertEvents: HistoryEvent[] = alerts.map((alert) => ({
      tipo: 'alerta',
      em: alert.em.toISOString(),
      alertaId: alert.alertaId,
      tipoAlerta: alert.tipo,
      prioridade: alert.prioridade,
      estado: alert.estado,
      motivo: alert.motivo,
    }));
    const interventionEvents: HistoryEvent[] = interventions.map((intervention) => ({
      tipo: 'intervencao',
      em: intervention.em.toISOString(),
      alertaId: intervention.alertaId,
      estado: intervention.estado,
      acao: intervention.acao,
      motivo: intervention.motivo,
    }));

    const tipo = query.tipo ?? null;
    const eventos = [
      ...(tipo === null || tipo === 'produtos' ? stock : []),
      ...(tipo === null || tipo === 'alertas' ? alertEvents : []),
      ...(tipo === null || tipo === 'intervencoes' ? interventionEvents : []),
    ]
      // Mais recentes primeiro; no mesmo instante, o que foi registado depois aparece primeiro.
      .map((event, order) => ({ event, order }))
      .sort((a, b) => b.event.em.localeCompare(a.event.em) || b.order - a.order)
      .map(({ event }) => event);

    return {
      maquinaId: machine.id,
      localizacao: machine.localizacao,
      modelo: machine.modelo,
      de: period.de.toISOString(),
      ate: period.ate.toISOString(),
      tipo,
      semDados: leituras.length === 0 && alerts.length === 0 && interventions.length === 0,
      resumo: {
        leituras: leituras.length,
        temperaturaMinima: temperatures.length > 0 ? Math.min(...temperatures) : null,
        temperaturaMaxima: temperatures.length > 0 ? Math.max(...temperatures) : null,
        temperaturaMedia:
          temperatures.length > 0 ? round(temperatures.reduce((sum, value) => sum + value, 0) / temperatures.length) : null,
        alteracoesDeStock: stock.length,
        alertas: alerts.length,
        intervencoes: interventions.length,
      },
      limitesTemperatura: limits ?? DEFAULT_TEMPERATURE_LIMITS,
      temperaturas: temperatureSeries(leituras, period),
      produtos: tipo === null || tipo === 'produtos' ? summariseProducts(leituras) : [],
      eventos,
    };
  }
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
