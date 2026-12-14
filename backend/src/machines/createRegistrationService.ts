import { pool } from '../db';
import { MqttSensorIntegration } from '../iot/sensorIntegration';
import { PostgresReadingErrorLog } from '../iot/readingErrorLog';
import { PostgresCustomerRepository } from './customerRepository';
import { PostgresMachineRepository } from './machineRepository';
import { MachineRegistrationService } from './registration';
import { createAlertService } from '../alerts/createAlertService';

export function createMachineRegistrationService(): MachineRegistrationService {
  const customers = new PostgresCustomerRepository(pool);
  const machines = new PostgresMachineRepository(pool);
  const readingErrors = new PostgresReadingErrorLog(pool);
  const sensors = new MqttSensorIntegration(undefined, undefined, (sensorId, payload, motivo) =>
    readingErrors.record(sensorId, payload, motivo),
  );
  const alerts = createAlertService();
  return new MachineRegistrationService(customers, machines, sensors, (sensorId, reading) =>
    alerts.evaluateReading(sensorId, reading),
  );
}
