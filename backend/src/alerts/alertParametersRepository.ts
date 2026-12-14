import type { Pool } from 'pg';
import type { AlertParameters, AlertParametersRepository } from './alertParameters';

interface AlertParametersRow {
  temperaturaMinima: number;
  temperaturaMaxima: number;
  stockMinimo: number | null;
  diasValidade: number;
}

export const alertParametersColumns = `
  temperature_min AS "temperaturaMinima",
  temperature_max AS "temperaturaMaxima",
  stock_minimum AS "stockMinimo",
  near_expiry_days AS "diasValidade"`;

export class PostgresAlertParametersRepository implements AlertParametersRepository {
  constructor(private readonly pool: Pool) {}

  async machineExists(machineId: string): Promise<boolean> {
    const result = await this.pool.query('SELECT 1 FROM machines WHERE id = $1', [machineId]);
    return (result.rowCount ?? 0) > 0;
  }

  async find(machineId: string): Promise<AlertParameters | null> {
    const result = await this.pool.query<AlertParametersRow>(
      `SELECT ${alertParametersColumns} FROM machine_alert_parameters WHERE machine_id = $1`,
      [machineId],
    );
    return result.rows[0] ?? null;
  }

  async save(machineId: string, parameters: AlertParameters): Promise<void> {
    await this.pool.query(
      `INSERT INTO machine_alert_parameters (machine_id, temperature_min, temperature_max, stock_minimum, near_expiry_days)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (machine_id) DO UPDATE
         SET temperature_min = EXCLUDED.temperature_min,
             temperature_max = EXCLUDED.temperature_max,
             stock_minimum = EXCLUDED.stock_minimum,
             near_expiry_days = EXCLUDED.near_expiry_days,
             updated_at = now()`,
      [machineId, parameters.temperaturaMinima, parameters.temperaturaMaxima, parameters.stockMinimo, parameters.diasValidade],
    );
  }
}
