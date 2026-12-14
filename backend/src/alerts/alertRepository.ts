import type { Pool } from 'pg';
import { DEFAULT_TEMPERATURE_LIMITS, type Alert, type AlertRepository, type NewAlert, type TemperatureLimits } from './alerts';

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
      `INSERT INTO machine_alerts (machine_id, alert_type, priority, state, description, reading_value, reading_timestamp)
       SELECT s.machine_id, $2, $3, 'Por tratar', $4, $5, $6
       FROM sensor_associations AS s
       WHERE s.sensor_id = $1
         AND NOT EXISTS (
           SELECT 1 FROM machine_alerts AS a
           WHERE a.machine_id = s.machine_id AND a.alert_type = $2 AND a.state <> 'Tratado'
         )`,
      [sensorId, alert.tipo, alert.prioridade, alert.motivo, alert.valor, alert.horaLeitura],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async temperatureLimits(_sensorId: string): Promise<TemperatureLimits> {
    return DEFAULT_TEMPERATURE_LIMITS;
  }

  async list(): Promise<Alert[]> {
    const result = await this.pool.query<AlertRow>(`${alertSelect} ORDER BY a.created_at DESC, a.id DESC`);
    return result.rows.map(toAlert);
  }
}
