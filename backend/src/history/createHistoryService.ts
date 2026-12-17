import { pool } from '../db';
import { MachineHistoryService } from './history';
import { PostgresHistoryRepository } from './historyRepository';

export function createMachineHistoryService(): MachineHistoryService {
  return new MachineHistoryService(new PostgresHistoryRepository(pool));
}
