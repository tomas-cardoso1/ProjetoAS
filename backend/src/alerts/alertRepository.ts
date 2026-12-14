import type { Pool } from 'pg';
import {
  DEFAULT_TEMPERATURE_LIMITS,
  type Alert,
  type AlertFilter,
  type AlertHistoryEntry,
  type AlertRepository,
  type AlertTreatment,
  type LatestReading,
  type NewAlert,
  type TemperatureLimits,
} from './alerts';

interface AlertRow {
  id: string;
  maquinaId: string;
  maquina: string;
  tipo: string;
  prioridade: Alert['prioridade'];
  estado: Alert['estado'];
  motivo: string;
  valor: number | null;
  horaLeitura: Date | null;
  criadoEm: Date;
}

export const alertSelect = `
  SELECT a.id::text AS id,
         a.machine_id::text AS "maquinaId",
         m.location AS maquina,
         a.alert_type AS tipo,
         a.priority AS prioridade,
         a.state AS estado,
         a.description AS motivo,
         a.reading_value AS valor,
         a.reading_timestamp AS "horaLeitura",
         a.created_at AS "criadoEm"
  FROM machine_alerts AS a
  JOIN machines AS m ON m.id = a.machine_id`;

export function toAlert(row: AlertRow): Alert {
  return {
    ...row,
    id: Number(row.id),
    horaLeitura: row.horaLeitura?.toISOString() ?? null,
    criadoEm: row.criadoEm.toISOString(),
  };
}

export class PostgresAlertRepository implements AlertRepository {
  constructor(protected readonly pool: Pool) {}

  async createIfNoneActive(sensorId: string, alert: NewAlert): Promise<boolean> {
    const result = await this.pool.query(
      `WITH created AS (
         INSERT INTO machine_alerts (machine_id, alert_type, priority, state, description, reading_value, reading_timestamp)
         SELECT s.machine_id, $2, $3, 'Por tratar', $4, $5, $6
         FROM sensor_associations AS s
         WHERE s.sensor_id = $1
           AND NOT EXISTS (
             SELECT 1 FROM machine_alerts AS a
             WHERE a.machine_id = s.machine_id AND a.alert_type = $2 AND a.state <> 'Tratado'
           )
         RETURNING id
       )
       INSERT INTO machine_alert_history (alert_id, state)
       SELECT id, 'Por tratar' FROM created`,
      [sensorId, alert.tipo, alert.prioridade, alert.motivo, alert.valor, alert.horaLeitura],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async temperatureLimits(sensorId: string): Promise<TemperatureLimits> {
    const result = await this.pool.query<TemperatureLimits>(
      `SELECT p.temperature_min AS minima, p.temperature_max AS maxima
       FROM sensor_associations AS s
       JOIN machine_alert_parameters AS p ON p.machine_id = s.machine_id
       WHERE s.sensor_id = $1`,
      [sensorId],
    );
    return result.rows[0] ?? DEFAULT_TEMPERATURE_LIMITS;
  }

  async stockMinimum(sensorId: string): Promise<number | null> {
    const result = await this.pool.query<{ stockMinimo: number | null }>(
      `SELECT p.stock_minimum AS "stockMinimo"
       FROM sensor_associations AS s
       JOIN machine_alert_parameters AS p ON p.machine_id = s.machine_id
       WHERE s.sensor_id = $1`,
      [sensorId],
    );
    return result.rows[0]?.stockMinimo ?? null;
  }

  async list(filter: AlertFilter = {}): Promise<Alert[]> {
    const conditions: string[] = [];
    const values: string[] = [];
    if (filter.prioridade) {
      values.push(filter.prioridade);
      conditions.push(`a.priority = $${values.length}`);
    }
    if (filter.estado) {
      values.push(filter.estado);
      conditions.push(`a.state = $${values.length}`);
    }
    if (filter.maquinaId) {
      values.push(filter.maquinaId);
      conditions.push(`a.machine_id::text = $${values.length}`);
    }
    const where = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
    const result = await this.pool.query<AlertRow>(`${alertSelect}${where} ORDER BY a.created_at DESC, a.id DESC`, values);
    return result.rows.map(toAlert);
  }

  async getById(id: number): Promise<Alert | null> {
    const result = await this.pool.query<AlertRow>(`${alertSelect} WHERE a.id = $1`, [id]);
    return result.rows[0] ? toAlert(result.rows[0]) : null;
  }

  async machineSensorId(machineId: string): Promise<string | null> {
    const result = await this.pool.query<{ sensorId: string }>(
      'SELECT sensor_id AS "sensorId" FROM sensor_associations WHERE machine_id = $1',
      [machineId],
    );
    return result.rows[0]?.sensorId ?? null;
  }

  async latestReading(machineId: string): Promise<LatestReading | null> {
    const result = await this.pool.query<{ temperatura: number; timestamp: Date }>(
      `SELECT temperature AS temperatura, source_timestamp AS timestamp
       FROM machine_readings WHERE machine_id = $1
       ORDER BY source_timestamp DESC, id DESC LIMIT 1`,
      [machineId],
    );
    const row = result.rows[0];
    return row ? { temperatura: row.temperatura, timestamp: row.timestamp.toISOString() } : null;
  }

  async history(id: number): Promise<AlertHistoryEntry[]> {
    const result = await this.pool.query<{ estado: AlertHistoryEntry['estado']; acao: string | null; em: Date }>(
      `SELECT state AS estado, action AS acao, changed_at AS em
       FROM machine_alert_history WHERE alert_id = $1 ORDER BY changed_at, id`,
      [id],
    );
    return result.rows.map((row) => ({ ...row, em: row.em.toISOString() }));
  }

  async changeState(id: number, treatment: AlertTreatment): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('UPDATE machine_alerts SET state = $2 WHERE id = $1', [id, treatment.estado]);
      await client.query('INSERT INTO machine_alert_history (alert_id, state, action) VALUES ($1, $2, $3)', [
        id,
        treatment.estado,
        treatment.acao ?? null,
      ]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
}
