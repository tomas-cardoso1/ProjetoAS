import type { Pool } from 'pg';

export interface ReadingError {
  sensorId: string;
  payload: string;
  motivo: string;
  recebidoEm: string;
}

/** UC-05.S2 E1 (RNF-06): registo das leituras de sensores rejeitadas por estarem incompletas ou corrompidas. */
export class PostgresReadingErrorLog {
  constructor(private readonly pool: Pool) {}

  async record(sensorId: string, payload: string, motivo: string): Promise<void> {
    console.warn(`[sensor ${sensorId}] leitura rejeitada: ${motivo}`);
    await this.pool.query('INSERT INTO sensor_reading_errors (sensor_id, payload, reason) VALUES ($1, $2, $3)', [
      sensorId,
      payload.slice(0, 2000),
      motivo,
    ]);
  }

  async list(sensorId?: string): Promise<ReadingError[]> {
    const result = await this.pool.query<{ sensorId: string; payload: string; motivo: string; recebidoEm: Date }>(
      `SELECT sensor_id AS "sensorId", payload, reason AS motivo, received_at AS "recebidoEm"
       FROM sensor_reading_errors
       WHERE $1::text IS NULL OR sensor_id = $1
       ORDER BY received_at DESC, id DESC
       LIMIT 100`,
      [sensorId ?? null],
    );
    return result.rows.map((row) => ({ ...row, recebidoEm: row.recebidoEm.toISOString() }));
  }
}
