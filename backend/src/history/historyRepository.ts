import type { Pool } from 'pg';
import type { TemperatureLimits } from '../alerts/alerts';
import type {
  AlertRecord,
  HistoryPeriod,
  HistoryRepository,
  InterventionRecord,
  MachineRecord,
  ReadingRecord,
} from './history';

interface ReadingRow {
  em: Date;
  temperatura: number;
  estadoOperacional: string;
  produtos: unknown;
}

function toReading(row: ReadingRow): ReadingRecord {
  return { ...row, produtos: Array.isArray(row.produtos) ? row.produtos : [] };
}

export class PostgresHistoryRepository implements HistoryRepository {
  constructor(private readonly pool: Pool) {}

  async findMachine(id: string): Promise<MachineRecord | null> {
    const result = await this.pool.query<MachineRecord>(
      'SELECT id::text AS id, location AS localizacao, model AS modelo FROM machines WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async readings(machineId: string, period: HistoryPeriod): Promise<{ anterior: ReadingRecord | null; leituras: ReadingRecord[] }> {
    const columns = `source_timestamp AS em, temperature AS temperatura, operational_status AS "estadoOperacional", products AS produtos`;
    const [previous, inPeriod] = await Promise.all([
      this.pool.query<ReadingRow>(
        `SELECT ${columns} FROM machine_readings
         WHERE machine_id = $1 AND source_timestamp < $2
         ORDER BY source_timestamp DESC, id DESC LIMIT 1`,
        [machineId, period.de],
      ),
      this.pool.query<ReadingRow>(
        `SELECT ${columns} FROM machine_readings
         WHERE machine_id = $1 AND source_timestamp >= $2 AND source_timestamp <= $3
         ORDER BY source_timestamp, id`,
        [machineId, period.de, period.ate],
      ),
    ]);
    return {
      anterior: previous.rows[0] ? toReading(previous.rows[0]) : null,
      leituras: inPeriod.rows.map(toReading),
    };
  }

  async alerts(machineId: string, period: HistoryPeriod): Promise<AlertRecord[]> {
    const result = await this.pool.query<Omit<AlertRecord, 'alertaId'> & { alertaId: string }>(
      `SELECT id::text AS "alertaId", created_at AS em, alert_type AS tipo, priority AS prioridade,
              state AS estado, description AS motivo
       FROM machine_alerts
       WHERE machine_id = $1 AND created_at >= $2 AND created_at <= $3
       ORDER BY created_at, id`,
      [machineId, period.de, period.ate],
    );
    return result.rows.map((row) => ({ ...row, alertaId: Number(row.alertaId) }));
  }

  async temperatureLimits(machineId: string): Promise<TemperatureLimits | null> {
    const result = await this.pool.query<TemperatureLimits>(
      'SELECT temperature_min AS minima, temperature_max AS maxima FROM machine_alert_parameters WHERE machine_id = $1',
      [machineId],
    );
    return result.rows[0] ?? null;
  }

  /** Intervenções: mudanças de estado de um alerta depois da criação («Em análise» e «Tratado», com a ação tomada, BR-08). */
  async interventions(machineId: string, period: HistoryPeriod): Promise<InterventionRecord[]> {
    const result = await this.pool.query<Omit<InterventionRecord, 'alertaId'> & { alertaId: string }>(
      `SELECT h.alert_id::text AS "alertaId", h.changed_at AS em, h.state AS estado, h.action AS acao,
              a.description AS motivo
       FROM machine_alert_history AS h
       JOIN machine_alerts AS a ON a.id = h.alert_id
       WHERE a.machine_id = $1 AND h.state <> 'Por tratar'
         AND h.changed_at >= $2 AND h.changed_at <= $3
       ORDER BY h.changed_at, h.id`,
      [machineId, period.de, period.ate],
    );
    return result.rows.map((row) => ({ ...row, alertaId: Number(row.alertaId) }));
  }
}
