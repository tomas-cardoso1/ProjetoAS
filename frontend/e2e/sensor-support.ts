import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import type { APIRequestContext } from '@playwright/test';
import { backendDirectory } from './support';

interface MqttClient {
  connected: boolean;
  publish(topic: string, message: string, options: { qos: 0 | 1; retain?: boolean }, callback: (error?: Error) => void): void;
  once(event: 'connect' | 'error', listener: (error?: Error) => void): void;
  end(force?: boolean, options?: object, callback?: () => void): void;
}

interface MqttModule {
  connect(url: string, options?: object): MqttClient;
}

const backendRequire = createRequire(resolve(backendDirectory, 'package.json'));
const mqtt = backendRequire('mqtt') as MqttModule;

export interface TestReading {
  temperatura?: unknown;
  estadoOperacional?: unknown;
  produtos?: unknown;
  lotes?: unknown;
  timestamp?: unknown;
}

/**
 * Sensor IoT de teste: publica o estado "online" e leituras no broker MQTT (ADR-005),
 * com os valores de cada caso de teste.
 */
export class TestSensor {
  private constructor(
    readonly sensorId: string,
    private readonly client: MqttClient,
  ) {}

  static async connect(sensorId: string): Promise<TestSensor> {
    const client = mqtt.connect(process.env.MQTT_URL ?? 'mqtt://localhost:1883', { connectTimeout: 5000 });
    await new Promise<void>((resolveConnect, reject) => {
      client.once('connect', () => resolveConnect());
      client.once('error', (error) => reject(error));
    });
    const sensor = new TestSensor(sensorId, client);
    await sensor.send(`godseye/machines/${sensorId}/status`, 'online', true);
    return sensor;
  }

  /** Publica uma leitura; os campos em falta levam valores normais. */
  async publishReading(reading: TestReading): Promise<void> {
    await this.publishRaw(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        temperatura: 6.5,
        estadoOperacional: 'normal',
        produtos: [],
        lotes: [],
        ...reading,
      }),
    );
  }

  async publishRaw(payload: string): Promise<void> {
    await this.send(`godseye/machines/${this.sensorId}/readings`, payload, false);
  }

  async close(): Promise<void> {
    await this.send(`godseye/machines/${this.sensorId}/status`, '', true).catch(() => undefined);
    await new Promise<void>((resolveEnd) => this.client.end(false, {}, () => resolveEnd()));
  }

  private send(topic: string, message: string, retain: boolean): Promise<void> {
    return new Promise((resolveSend, reject) => {
      this.client.publish(topic, message, { qos: 1, retain }, (error) => (error ? reject(error) : resolveSend()));
    });
  }
}

/** Regista uma máquina de teste (UC-01) associada ao sensor e devolve o seu identificador. */
export async function registerTestMachine(
  request: APIRequestContext,
  sensor: TestSensor,
  localizacao: string,
): Promise<string> {
  const response = await request.post('/api/machines', {
    data: { sensorId: sensor.sensorId, localizacao, modelo: 'Modelo de teste', clienteId: 'cliente-ct-01' },
  });
  if (response.status() !== 201) {
    throw new Error(`Registo da máquina de teste falhou: ${response.status()} ${await response.text()}`);
  }
  return ((await response.json()) as { id: string }).id;
}

export function uniqueSensorId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
