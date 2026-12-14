import { pool } from '../db';
import { PostgresAlertRepository } from './alertRepository';
import { AlertService } from './alerts';

export function createAlertService(): AlertService {
  return new AlertService(new PostgresAlertRepository(pool));
}
