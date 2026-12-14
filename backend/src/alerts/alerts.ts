import type { SensorReading } from '../machines/registration';
import type { MachineState } from '../machines/status';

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

export interface AlertFilter {
  prioridade?: AlertPriority;
  estado?: AlertState;
  maquinaId?: string;
}

export interface AlertHistoryEntry {
  estado: AlertState;
  acao: string | null;
  em: string;
}

export interface LatestReading {
  temperatura: number;
  timestamp: string;
}

/** UC-05 passo 5: detalhe do alerta com o estado atual da máquina e o histórico. */
export interface AlertDetail extends Alert {
  estadoMaquina: MachineState | null;
  ultimaLeitura: LatestReading | null;
  /** A2: a última leitura, posterior ao alerta, já está dentro dos limites. */
  situacaoNormalizada: boolean;
  historico: AlertHistoryEntry[];
}

export interface AlertTreatment {
  estado: 'Em análise' | 'Tratado';
  acao?: string;
}

export class AlertNotFoundError extends Error {
  constructor() {
    super('Alerta não encontrado');
  }
}

export class AlertTreatmentError extends Error {}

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
  list(filter?: AlertFilter): Promise<Alert[]>;
  getById(id: number): Promise<Alert | null>;
  machineSensorId(machineId: string): Promise<string | null>;
  latestReading(machineId: string): Promise<LatestReading | null>;
  history(id: number): Promise<AlertHistoryEntry[]>;
  /** Muda o estado do alerta e regista a mudança no histórico, na mesma transação (BR-08). */
  changeState(id: number, treatment: AlertTreatment): Promise<void>;
}

export interface MachineStateLookup {
  getById(id: string): Promise<{ estado: MachineState } | null>;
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
  constructor(
    private readonly alerts: AlertRepository,
    private readonly machines?: MachineStateLookup,
  ) {}

  /** UC-05 passos 2 e 3: compara a leitura com os parâmetros de alerta e cria o alerta (BR-06, BR-07). */
  async evaluateReading(sensorId: string, reading: SensorReading): Promise<void> {
    const limits = await this.alerts.temperatureLimits(sensorId);
    const alert = evaluateTemperature(reading.temperatura, limits);
    if (alert) await this.alerts.createIfNoneActive(sensorId, { ...alert, horaLeitura: reading.timestamp });
  }

  /** A1: lista os alertas, filtrados por prioridade, estado ou máquina. */
  list(filter: AlertFilter = {}): Promise<Alert[]> {
    return this.alerts.list(filter);
  }

  /** Passo 5 e A2: detalhe do alerta, estado atual da máquina e indicação de situação já normalizada. */
  async getDetail(id: number): Promise<AlertDetail | null> {
    const alert = await this.alerts.getById(id);
    if (!alert) return null;

    const [machine, ultimaLeitura, historico, sensorId] = await Promise.all([
      this.machines?.getById(alert.maquinaId) ?? Promise.resolve(null),
      this.alerts.latestReading(alert.maquinaId),
      this.alerts.history(id),
      this.alerts.machineSensorId(alert.maquinaId),
    ]);

    let situacaoNormalizada = false;
    if (alert.tipo === 'temperatura' && ultimaLeitura && sensorId) {
      const limits = await this.alerts.temperatureLimits(sensorId);
      const posterior = !alert.horaLeitura || Date.parse(ultimaLeitura.timestamp) > Date.parse(alert.horaLeitura);
      situacaoNormalizada = posterior && evaluateTemperature(ultimaLeitura.temperatura, limits) === null;
    }

    return { ...alert, estadoMaquina: machine?.estado ?? null, ultimaLeitura, situacaoNormalizada, historico };
  }

  /** Passos 7 e 8: muda o estado do alerta; para o marcar como tratado é obrigatório indicar a ação (BR-08). */
  async treat(id: number, treatment: AlertTreatment): Promise<AlertDetail> {
    const alert = await this.alerts.getById(id);
    if (!alert) throw new AlertNotFoundError();
    if (alert.estado === 'Tratado') throw new AlertTreatmentError('O alerta já foi tratado');

    const acao = treatment.acao?.trim();
    if (treatment.estado === 'Tratado' && !acao) throw new AlertTreatmentError('Indique a ação tomada');

    await this.alerts.changeState(id, acao ? { estado: treatment.estado, acao } : { estado: treatment.estado });
    return (await this.getDetail(id))!;
  }
}
