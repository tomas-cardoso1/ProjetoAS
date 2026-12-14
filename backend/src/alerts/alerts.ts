import type { SensorReading } from '../machines/registration';

export type AlertPriority = 'Alta' | 'Média' | 'Baixa';
export type AlertState = 'Por tratar' | 'Em análise' | 'Tratado';

export interface Alert {
  id: number;
  maquinaId: string;
  maquina: string;
  tipo: string;
  prioridade: AlertPriority;
  estado: AlertState;
  motivo: string;
  valor: number | null;
  horaLeitura: string | null;
  criadoEm: string;
}

export interface TemperatureLimits {
  minima: number;
  maxima: number;
}

export interface NewAlert {
  tipo: string;
  prioridade: AlertPriority;
  motivo: string;
  valor: number;
  horaLeitura: string;
}

export interface AlertRepository {
  /** Cria o alerta se a máquina do sensor não tiver já um alerta ativo do mesmo tipo. */
  createIfNoneActive(sensorId: string, alert: NewAlert): Promise<boolean>;
  temperatureLimits(sensorId: string): Promise<TemperatureLimits>;
  list(): Promise<Alert[]>;
}

// BR-06: intervalo de temperatura aceitável por defeito (°C), enquanto não houver parâmetros configurados.
export const DEFAULT_TEMPERATURE_LIMITS: TemperatureLimits = { minima: 2, maxima: 8 };

export function evaluateTemperature(temperatura: number, limits: TemperatureLimits): NewAlert | null {
  if (temperatura > limits.maxima) {
    return {
      tipo: 'temperatura',
      prioridade: 'Alta',
      motivo: `Temperatura de ${temperatura} °C acima do máximo de ${limits.maxima} °C`,
      valor: temperatura,
      horaLeitura: '',
    };
  }
  if (temperatura < limits.minima) {
    return {
      tipo: 'temperatura',
      prioridade: 'Alta',
      motivo: `Temperatura de ${temperatura} °C abaixo do mínimo de ${limits.minima} °C`,
      valor: temperatura,
      horaLeitura: '',
    };
  }
  return null;
}

export class AlertService {
  constructor(private readonly alerts: AlertRepository) {}

  /** UC-05 passos 2 e 3: compara a leitura com os parâmetros de alerta e cria o alerta (BR-06, BR-07). */
  async evaluateReading(sensorId: string, reading: SensorReading): Promise<void> {
    const limits = await this.alerts.temperatureLimits(sensorId);
    const alert = evaluateTemperature(reading.temperatura, limits);
    if (alert) await this.alerts.createIfNoneActive(sensorId, { ...alert, horaLeitura: reading.timestamp });
  }

  list(): Promise<Alert[]> {
    return this.alerts.list();
  }
}
