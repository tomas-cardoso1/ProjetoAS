import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { backendDirectory } from '../support';

export const onlineMachineId = '00000000-0000-4000-8000-000000000201';
export const offlineMachineId = '00000000-0000-4000-8000-000000000202';

interface SensorSimulatorInstance {
  start(): Promise<void>;
  stop(): Promise<void>;
}

interface SensorSimulatorModule {
  SensorSimulator: new (brokerUrl: string, sensorIds: string[]) => SensorSimulatorInstance;
}

/** Simulador dos sensores IoT (publica no broker MQTT, ADR-005). */
export function createSensorSimulator(sensorIds: string[]): SensorSimulatorInstance {
  const backendRequire = createRequire(resolve(backendDirectory, 'package.json'));
  const { SensorSimulator } = backendRequire(
    resolve(backendDirectory, 'dist/simulator.js'),
  ) as SensorSimulatorModule;
  return new SensorSimulator(process.env.MQTT_URL ?? 'mqtt://localhost:1883', sensorIds);
}
