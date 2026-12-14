import { expect, type APIRequestContext } from '@playwright/test';
import { registerTestMachine, TestSensor, uniqueSensorId } from './sensor-support';

export interface AlertJson {
  id: number;
  maquinaId: string;
  maquina: string;
  tipo: string;
  prioridade: string;
  estado: string;
  motivo: string;
  valor: number | null;
}

export interface AlertDetailJson extends AlertJson {
  estadoMaquina: string | null;
  ultimaLeitura: { temperatura: number; timestamp: string } | null;
  situacaoNormalizada: boolean;
  historico: { estado: string; acao: string | null; em: string }[];
}

export interface MachineWithAlert {
  sensor: TestSensor;
  machineId: string;
  machineName: string;
  alertId: number;
}

/**
 * Prepara uma máquina de teste com um alerta de temperatura «Por tratar» (UC-05.S1),
 * para os casos de teste do tratamento de alertas (UC-05.S2) não mexerem nos alertas do seed.
 */
export async function machineWithTemperatureAlert(
  request: APIRequestContext,
  prefix: string,
  temperatura = 9.5,
): Promise<MachineWithAlert> {
  const sensor = await TestSensor.connect(uniqueSensorId(prefix));
  const machineName = `Local de teste ${prefix} ${sensor.sensorId.slice(-6)}`;
  const machineId = await registerTestMachine(request, sensor, machineName);
  await sensor.publishReading({ temperatura });

  let alertId = 0;
  await expect
    .poll(
      async () => {
        const alerts = (await (await request.get(`/api/alerts?maquinaId=${machineId}`)).json()) as AlertJson[];
        alertId = alerts[0]?.id ?? 0;
        return alerts.length;
      },
      { timeout: 30_000 },
    )
    .toBe(1);
  return { sensor, machineId, machineName, alertId };
}
