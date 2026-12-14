import { pool } from '../db';
import { createMachineStatusService } from '../machines/createMachineStatusService';
import { PostgresAlertRepository } from './alertRepository';
import { AlertService } from './alerts';

export function createAlertService(): AlertService {
  return new AlertService(new PostgresAlertRepository(pool), createMachineStatusService());
}
