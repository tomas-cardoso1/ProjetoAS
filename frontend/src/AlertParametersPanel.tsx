import { useEffect, useState, type FormEvent } from 'react';

interface MachineOption {
  id: string;
  localizacao: string;
}

interface AlertParameters {
  maquinaId: string;
  temperaturaMinima: number;
  temperaturaMaxima: number;
  stockMinimo: number | null;
  diasValidade: number;
  porDefeito: boolean;
}

interface FormValues {
  temperaturaMinima: string;
  temperaturaMaxima: string;
  stockMinimo: string;
  diasValidade: string;
}

interface AlertParametersPanelProps {
  machines: MachineOption[];
}

const INVALID_MESSAGE = 'Valor de parâmetro inválido';

function toForm(parameters: AlertParameters): FormValues {
  return {
    temperaturaMinima: String(parameters.temperaturaMinima),
    temperaturaMaxima: String(parameters.temperaturaMaxima),
    stockMinimo: parameters.stockMinimo === null ? '' : String(parameters.stockMinimo),
    diasValidade: String(parameters.diasValidade),
  };
}

function parseNumber(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value.replace(',', '.'));
}

/** E1: a mesma regra da API, para bloquear a submissão antes de enviar. */
function validate(values: FormValues): string[] {
  const invalid: string[] = [];
  const min = parseNumber(values.temperaturaMinima);
  const max = parseNumber(values.temperaturaMaxima);
  if (!Number.isFinite(min) || min < -30 || min > 30) invalid.push('temperaturaMinima');
  if (!Number.isFinite(max) || max < -30 || max > 30) invalid.push('temperaturaMaxima');
  if (invalid.length === 0 && min >= max) invalid.push('temperaturaMinima', 'temperaturaMaxima');
  if (values.stockMinimo.trim() !== '') {
    const stock = parseNumber(values.stockMinimo);
    if (!Number.isInteger(stock) || stock < 0) invalid.push('stockMinimo');
  }
  const dias = parseNumber(values.diasValidade);
  if (!Number.isInteger(dias) || dias < 1 || dias > 90) invalid.push('diasValidade');
  return invalid;
}

/** UC-06.S1: configurar os parâmetros que fazem disparar os alertas de uma máquina. */
export function AlertParametersPanel({ machines }: AlertParametersPanelProps) {
  const [machineId, setMachineId] = useState('');
  const [parameters, setParameters] = useState<AlertParameters | null>(null);
  const [values, setValues] = useState<FormValues | null>(null);
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setParameters(null);
    setValues(null);
    setInvalidFields([]);
    setError('');
    setSaved(false);
    if (!machineId) return;

    const controller = new AbortController();
    fetch(`/api/machines/${encodeURIComponent(machineId)}/alert-parameters`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não foi possível carregar os parâmetros.');
        const loaded = (await response.json()) as AlertParameters;
        setParameters(loaded);
        setValues(toForm(loaded));
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) setError(loadError instanceof Error ? loadError.message : 'Erro ao carregar.');
      });
    return () => controller.abort();
  }, [machineId]);

  function change(field: keyof FormValues, value: string): void {
    setValues((current) => (current ? { ...current, [field]: value } : current));
    setSaved(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!values) return;
    setSaved(false);

    const invalid = validate(values);
    setInvalidFields(invalid);
    if (invalid.length > 0) {
      setError(INVALID_MESSAGE);
      return;
    }

    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/machines/${encodeURIComponent(machineId)}/alert-parameters`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          temperaturaMinima: parseNumber(values.temperaturaMinima),
          temperaturaMaxima: parseNumber(values.temperaturaMaxima),
          stockMinimo: values.stockMinimo.trim() === '' ? null : parseNumber(values.stockMinimo),
          diasValidade: parseNumber(values.diasValidade),
        }),
      });
      const body = (await response.json()) as AlertParameters | { message: string; campos?: string[] };
      if (!response.ok) {
        setError('message' in body ? body.message : INVALID_MESSAGE);
        setInvalidFields('campos' in body && body.campos ? body.campos : []);
        return;
      }
      const updated = body as AlertParameters;
      setParameters(updated);
      setValues(toForm(updated));
      setSaved(true);
    } catch {
      setError('Não foi possível guardar os parâmetros.');
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = (field: string) => (invalidFields.includes(field) ? 'field-invalid' : undefined);

  return (
    <section className="alert-parameters-section" aria-labelledby="alert-parameters-heading">
      <h2 id="alert-parameters-heading">Parâmetros de alerta</h2>
      <label htmlFor="alert-params-machine">Máquina</label>
      <select
        id="alert-params-machine"
        data-testid="alert-params-machine"
        value={machineId}
        onChange={(event) => setMachineId(event.currentTarget.value)}
      >
        <option value="">Escolha uma máquina</option>
        {machines.map((machine) => (
          <option key={machine.id} value={machine.id}>
            {machine.localizacao}
          </option>
        ))}
      </select>

      {values && parameters && (
        <form className="alert-parameters-form" data-testid="alert-params-form" onSubmit={(event) => void submit(event)} noValidate>
          <p data-testid="alert-params-origin">
            {parameters.porDefeito ? 'A máquina usa os valores por defeito.' : 'Parâmetros definidos para esta máquina.'}
          </p>
          <label>
            Temperatura mínima (°C)
            <input
              data-testid="alert-params-temp-min"
              inputMode="decimal"
              className={fieldClass('temperaturaMinima')}
              value={values.temperaturaMinima}
              onChange={(event) => change('temperaturaMinima', event.currentTarget.value)}
            />
          </label>
          <label>
            Temperatura máxima (°C)
            <input
              data-testid="alert-params-temp-max"
              inputMode="decimal"
              className={fieldClass('temperaturaMaxima')}
              value={values.temperaturaMaxima}
              onChange={(event) => change('temperaturaMaxima', event.currentTarget.value)}
            />
          </label>
          <label>
            Stock mínimo (unidades, vazio = o de cada produto)
            <input
              data-testid="alert-params-stock-min"
              inputMode="numeric"
              className={fieldClass('stockMinimo')}
              value={values.stockMinimo}
              onChange={(event) => change('stockMinimo', event.currentTarget.value)}
            />
          </label>
          <label>
            Dias para o fim da validade
            <input
              data-testid="alert-params-expiry-days"
              inputMode="numeric"
              className={fieldClass('diasValidade')}
              value={values.diasValidade}
              onChange={(event) => change('diasValidade', event.currentTarget.value)}
            />
          </label>
          <button type="submit" data-testid="alert-params-save" disabled={saving}>
            Guardar parâmetros
          </button>
        </form>
      )}

      {error && (
        <p className="error" role="alert" data-testid="alert-params-error">
          {error}
        </p>
      )}
      {saved && (
        <p className="success" role="status" data-testid="alert-params-saved">
          Parâmetros guardados. As próximas leituras já usam estes valores.
        </p>
      )}
    </section>
  );
}
