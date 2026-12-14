import { DEFAULT_NEAR_EXPIRY_DAYS } from '../stock/stock';
import { DEFAULT_TEMPERATURE_LIMITS } from './alerts';

/** UC-06: critérios que fazem disparar os alertas de uma máquina (BR-04, BR-05, BR-06). */
export interface AlertParameters {
  temperaturaMinima: number;
  temperaturaMaxima: number;
  /** Stock mínimo aplicado a todos os produtos da máquina; null = o mínimo de cada produto. */
  stockMinimo: number | null;
  /** Dias antes do fim da validade em que um lote passa a «Perto da validade». */
  diasValidade: number;
}

export interface MachineAlertParameters extends AlertParameters {
  maquinaId: string;
  porDefeito: boolean;
}

export const DEFAULT_ALERT_PARAMETERS: AlertParameters = {
  temperaturaMinima: DEFAULT_TEMPERATURE_LIMITS.minima,
  temperaturaMaxima: DEFAULT_TEMPERATURE_LIMITS.maxima,
  stockMinimo: null,
  diasValidade: DEFAULT_NEAR_EXPIRY_DAYS,
};

// Limites de validação (E1): fora destes valores o pedido é recusado.
export const TEMPERATURE_RANGE = { minima: -30, maxima: 30 };
export const MAX_NEAR_EXPIRY_DAYS = 90;

export const INVALID_PARAMETER_MESSAGE = 'Valor de parâmetro inválido';

export class InvalidAlertParametersError extends Error {
  constructor(readonly campos: string[]) {
    super(INVALID_PARAMETER_MESSAGE);
  }
}

export interface AlertParametersRepository {
  machineExists(machineId: string): Promise<boolean>;
  find(machineId: string): Promise<AlertParameters | null>;
  save(machineId: string, parameters: AlertParameters): Promise<void>;
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isInteger(value: unknown): value is number {
  return isNumber(value) && Number.isInteger(value);
}

/** UC-06 passo 4 e E1: valida os valores; devolve os campos inválidos. */
export function validateAlertParameters(input: Record<string, unknown>): string[] {
  const invalid: string[] = [];
  const { temperaturaMinima, temperaturaMaxima, stockMinimo, diasValidade } = input;

  if (!isNumber(temperaturaMinima) || temperaturaMinima < TEMPERATURE_RANGE.minima || temperaturaMinima > TEMPERATURE_RANGE.maxima) {
    invalid.push('temperaturaMinima');
  }
  if (!isNumber(temperaturaMaxima) || temperaturaMaxima < TEMPERATURE_RANGE.minima || temperaturaMaxima > TEMPERATURE_RANGE.maxima) {
    invalid.push('temperaturaMaxima');
  }
  if (isNumber(temperaturaMinima) && isNumber(temperaturaMaxima) && temperaturaMinima >= temperaturaMaxima && invalid.length === 0) {
    invalid.push('temperaturaMinima', 'temperaturaMaxima');
  }
  if (stockMinimo !== null && (!isInteger(stockMinimo) || stockMinimo < 0)) invalid.push('stockMinimo');
  if (!isInteger(diasValidade) || diasValidade < 1 || diasValidade > MAX_NEAR_EXPIRY_DAYS) invalid.push('diasValidade');

  return invalid;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export class AlertParametersService {
  constructor(private readonly repository: AlertParametersRepository) {}

  /** UC-06 passo 2: parâmetros atuais da máquina (os valores por defeito se nunca foram alterados). */
  async get(machineId: string): Promise<MachineAlertParameters | null> {
    if (!isUuid(machineId) || !(await this.repository.machineExists(machineId))) return null;
    const saved = await this.repository.find(machineId);
    return { maquinaId: machineId, ...(saved ?? DEFAULT_ALERT_PARAMETERS), porDefeito: saved === null };
  }

  /** UC-06 passos 3 a 5: valida e guarda; as leituras seguintes passam a usar estes valores. */
  async update(machineId: string, input: Record<string, unknown>): Promise<MachineAlertParameters | null> {
    if (!isUuid(machineId) || !(await this.repository.machineExists(machineId))) return null;
    const normalized: Record<string, unknown> = { ...input, stockMinimo: input.stockMinimo ?? null };
    const invalid = validateAlertParameters(normalized);
    if (invalid.length > 0) throw new InvalidAlertParametersError(invalid);

    const parameters: AlertParameters = {
      temperaturaMinima: normalized.temperaturaMinima as number,
      temperaturaMaxima: normalized.temperaturaMaxima as number,
      stockMinimo: normalized.stockMinimo as number | null,
      diasValidade: normalized.diasValidade as number,
    };
    await this.repository.save(machineId, parameters);
    return { maquinaId: machineId, ...parameters, porDefeito: false };
  }
}
