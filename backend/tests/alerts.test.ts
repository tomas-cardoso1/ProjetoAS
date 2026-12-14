import { describe, expect, it } from 'vitest';
import {
  AlertNotFoundError,
  AlertService,
  AlertTreatmentError,
  DEFAULT_TEMPERATURE_LIMITS,
  evaluateTemperature,
  type Alert,
  type AlertHistoryEntry,
  type AlertRepository,
  type AlertTreatment,
  type LatestReading,
} from '../src/alerts/alerts';

const baseAlert: Alert = {
  id: 1,
  maquinaId: 'maquina-1',
  maquina: 'Máquina de teste',
  tipo: 'temperatura',
  prioridade: 'Alta',
  estado: 'Por tratar',
  motivo: 'Temperatura de 9.5 °C acima do máximo de 8 °C',
  valor: 9.5,
  horaLeitura: '2026-12-14T10:00:00.000Z',
  criadoEm: '2026-12-14T10:00:01.000Z',
};

class FakeAlertRepository implements AlertRepository {
  alert: Alert | null = { ...baseAlert };
  reading: LatestReading | null = { temperatura: 9.5, timestamp: baseAlert.horaLeitura! };
  entries: AlertHistoryEntry[] = [{ estado: 'Por tratar', acao: null, em: baseAlert.criadoEm }];

  async createIfNoneActive(): Promise<boolean> {
    return true;
  }
  async temperatureLimits() {
    return DEFAULT_TEMPERATURE_LIMITS;
  }
  async list(): Promise<Alert[]> {
    return this.alert ? [this.alert] : [];
  }
  async getById(): Promise<Alert | null> {
    return this.alert;
  }
  async machineSensorId(): Promise<string | null> {
    return 'sensor-1';
  }
  async latestReading(): Promise<LatestReading | null> {
    return this.reading;
  }
  async history(): Promise<AlertHistoryEntry[]> {
    return this.entries;
  }
  async changeState(_id: number, treatment: AlertTreatment): Promise<void> {
    this.alert = { ...this.alert!, estado: treatment.estado };
    this.entries.push({ estado: treatment.estado, acao: treatment.acao ?? null, em: new Date().toISOString() });
  }
}

describe('BR-06 avaliação da temperatura', () => {
  it('os limites do intervalo não criam alerta', () => {
    expect(evaluateTemperature(8, DEFAULT_TEMPERATURE_LIMITS)).toBeNull();
    expect(evaluateTemperature(2, DEFAULT_TEMPERATURE_LIMITS)).toBeNull();
  });

  it('fora do intervalo cria alerta de prioridade Alta', () => {
    expect(evaluateTemperature(8.1, DEFAULT_TEMPERATURE_LIMITS)?.prioridade).toBe('Alta');
    expect(evaluateTemperature(1.9, DEFAULT_TEMPERATURE_LIMITS)?.motivo).toBe('Temperatura de 1.9 °C abaixo do mínimo de 2 °C');
  });
});

describe('UC-05.S2 tratar alertas', () => {
  it('BR-08: marcar como tratado exige a ação tomada', async () => {
    const service = new AlertService(new FakeAlertRepository());
    await expect(service.treat(1, { estado: 'Tratado', acao: ' ' })).rejects.toThrow(AlertTreatmentError);
  });

  it('BR-08: o tratamento fica no histórico com a ação', async () => {
    const service = new AlertService(new FakeAlertRepository());
    const detail = await service.treat(1, { estado: 'Tratado', acao: 'Termóstato ajustado' });
    expect(detail.estado).toBe('Tratado');
    expect(detail.historico.at(-1)).toMatchObject({ estado: 'Tratado', acao: 'Termóstato ajustado' });
  });

  it('um alerta tratado não volta a mudar de estado', async () => {
    const repository = new FakeAlertRepository();
    repository.alert = { ...baseAlert, estado: 'Tratado' };
    await expect(new AlertService(repository).treat(1, { estado: 'Em análise' })).rejects.toThrow('O alerta já foi tratado');
  });

  it('alerta inexistente dá AlertNotFoundError', async () => {
    const repository = new FakeAlertRepository();
    repository.alert = null;
    await expect(new AlertService(repository).treat(1, { estado: 'Em análise' })).rejects.toThrow(AlertNotFoundError);
  });

  it('A2: leitura posterior dentro dos limites indica situação normalizada', async () => {
    const repository = new FakeAlertRepository();
    repository.reading = { temperatura: 6, timestamp: '2026-12-14T10:05:00.000Z' };
    expect((await new AlertService(repository).getDetail(1))?.situacaoNormalizada).toBe(true);
  });

  it('A2: sem leitura nova dentro dos limites a situação não está normalizada', async () => {
    const repository = new FakeAlertRepository();
    expect((await new AlertService(repository).getDetail(1))?.situacaoNormalizada).toBe(false);
  });
});
