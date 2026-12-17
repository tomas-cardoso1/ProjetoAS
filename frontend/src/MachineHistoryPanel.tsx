import { useEffect, useState } from 'react';
import { TemperatureChart, type TemperaturePoint } from './TemperatureChart';

type HistoryType = '' | 'produtos' | 'alertas' | 'intervencoes';

interface StockChange {
  produtoId: string;
  nome: string;
  antes: number | null;
  depois: number | null;
}

type HistoryEvent =
  | { tipo: 'stock'; em: string; alteracoes: StockChange[] }
  | { tipo: 'alerta'; em: string; alertaId: number; tipoAlerta: string; prioridade: string; estado: string; motivo: string }
  | { tipo: 'intervencao'; em: string; alertaId: number; estado: string; acao: string | null; motivo: string };

interface ProductHistory {
  produtoId: string;
  nome: string;
  primeiraLeitura: string;
  ultimaLeitura: string;
  unidadesMinimas: number;
  unidadesMaximas: number;
  unidadesNaUltimaLeitura: number;
}

interface MachineHistory {
  maquinaId: string;
  localizacao: string;
  de: string;
  ate: string;
  semDados: boolean;
  resumo: {
    leituras: number;
    temperaturaMinima: number | null;
    temperaturaMaxima: number | null;
    temperaturaMedia: number | null;
    alteracoesDeStock: number;
    alertas: number;
    intervencoes: number;
  };
  limitesTemperatura: { minima: number; maxima: number };
  temperaturas: TemperaturePoint[];
  produtos: ProductHistory[];
  eventos: HistoryEvent[];
}

interface MachineOption {
  id: string;
  localizacao: string;
  modelo: string;
}

interface MachineHistoryPanelProps {
  machines: MachineOption[];
  selectedMachineId: string;
}

const DEFAULT_PERIOD_DAYS = 7;

function toDateInput(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function formatTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp));
}

function formatTemperature(value: number | null): string {
  return value === null ? '—' : `${value} °C`;
}

function describeStockChange(change: StockChange): string {
  if (change.antes === null) return `${change.nome}: ${change.depois} unidades (entrou na máquina)`;
  if (change.depois === null) return `${change.nome}: retirado (tinha ${change.antes})`;
  const verb = change.depois > change.antes ? 'reposição' : 'vendas';
  return `${change.nome}: ${change.antes} → ${change.depois} (${verb})`;
}

const EVENT_LABELS: Record<HistoryEvent['tipo'], string> = {
  stock: 'Stock',
  alerta: 'Alerta',
  intervencao: 'Intervenção',
};

/** UC-12.S1: o gestor escolhe a máquina e o período e vê o histórico (produtos e stock, alertas e intervenções); A1 e E1. */
export function MachineHistoryPanel({ machines, selectedMachineId }: MachineHistoryPanelProps) {
  const [machineId, setMachineId] = useState(selectedMachineId);
  const [de, setDe] = useState(() => toDateInput(daysAgo(DEFAULT_PERIOD_DAYS - 1)));
  const [ate, setAte] = useState(() => toDateInput(new Date()));
  const [tipo, setTipo] = useState<HistoryType>('');
  const [history, setHistory] = useState<MachineHistory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // A máquina escolhida no estado, no mapa ou num alerta passa a ser também a do histórico.
  const [previousSelectedId, setPreviousSelectedId] = useState(selectedMachineId);
  if (selectedMachineId !== previousSelectedId) {
    setPreviousSelectedId(selectedMachineId);
    if (selectedMachineId) setMachineId(selectedMachineId);
  }

  const periodError =
    de && ate && de > ate ? 'Período inválido: a data de início tem de ser anterior à data de fim' : '';

  useEffect(() => {
    if (!machineId || !de || !ate || de > ate) return;
    const start = new Date(`${de}T00:00:00`);
    const end = new Date(`${ate}T23:59:59.999`);

    const controller = new AbortController();
    const params = new URLSearchParams({ de: start.toISOString(), ate: end.toISOString() });
    if (tipo) params.set('tipo', tipo);
    setLoading(true);
    setError('');

    fetch(`/api/machines/${encodeURIComponent(machineId)}/history?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json().catch(() => ({}))) as MachineHistory & { message?: string };
        if (!response.ok) throw new Error(body.message ?? 'Não foi possível carregar o histórico da máquina.');
        if (!controller.signal.aborted) setHistory(body);
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return;
        setHistory(null);
        setError(loadError instanceof Error ? loadError.message : 'Não foi possível carregar o histórico da máquina.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [machineId, de, ate, tipo]);

  return (
    <section className="history-section" aria-labelledby="history-heading" data-testid="machine-history">
      <h2 id="history-heading">Histórico da máquina</h2>
      <div className="history-filters">
        <label>
          Máquina
          <select data-testid="history-machine" value={machineId} onChange={(event) => setMachineId(event.currentTarget.value)}>
            <option value="" disabled>
              Selecione uma máquina
            </option>
            {machines.map((machine) => (
              <option key={machine.id} value={machine.id}>
                {machine.localizacao} — {machine.modelo}
              </option>
            ))}
          </select>
        </label>
        <label>
          De
          <input type="date" data-testid="history-from" value={de} max={ate} onChange={(event) => setDe(event.currentTarget.value)} />
        </label>
        <label>
          Até
          <input type="date" data-testid="history-to" value={ate} min={de} onChange={(event) => setAte(event.currentTarget.value)} />
        </label>
        <label>
          Tipo de informação
          <select data-testid="history-type" value={tipo} onChange={(event) => setTipo(event.currentTarget.value as HistoryType)}>
            <option value="">Tudo</option>
            <option value="produtos">Produtos e stock</option>
            <option value="alertas">Alertas</option>
            <option value="intervencoes">Intervenções</option>
          </select>
        </label>
      </div>

      {loading && <p data-testid="history-loading">A carregar histórico…</p>}
      {(periodError || error) && (
        <p className="error" role="alert" data-testid="history-error">
          {periodError || error}
        </p>
      )}

      {history && !periodError && history.semDados && (
        <p data-testid="history-empty">Sem dados no período escolhido.</p>
      )}

      {history && !periodError && !history.semDados && (
        <>
          <dl className="history-summary" data-testid="history-summary">
            <div>
              <dt>Leituras recebidas</dt>
              <dd data-testid="history-readings">{history.resumo.leituras}</dd>
            </div>
            <div>
              <dt>Temperatura (mín. / média / máx.)</dt>
              <dd data-testid="history-temperature">
                {formatTemperature(history.resumo.temperaturaMinima)} / {formatTemperature(history.resumo.temperaturaMedia)} /{' '}
                {formatTemperature(history.resumo.temperaturaMaxima)}
              </dd>
            </div>
            <div>
              <dt>Alterações de stock</dt>
              <dd data-testid="history-stock-changes">{history.resumo.alteracoesDeStock}</dd>
            </div>
            <div>
              <dt>Alertas</dt>
              <dd data-testid="history-alerts">{history.resumo.alertas}</dd>
            </div>
            <div>
              <dt>Intervenções</dt>
              <dd data-testid="history-interventions">{history.resumo.intervencoes}</dd>
            </div>
          </dl>

          {history.temperaturas.length > 0 && (
            <>
              <h3>Temperatura</h3>
              <TemperatureChart pontos={history.temperaturas} limites={history.limitesTemperatura} de={history.de} ate={history.ate} />
            </>
          )}

          {history.produtos.length > 0 && (
            <>
              <h3>Produtos que estiveram na máquina</h3>
              <table className="history-table" data-testid="history-products">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Mín.</th>
                    <th>Máx.</th>
                    <th>Na última leitura</th>
                    <th>Última leitura</th>
                  </tr>
                </thead>
                <tbody>
                  {history.produtos.map((product) => (
                    <tr key={product.produtoId} data-testid="history-product" data-product-id={product.produtoId}>
                      <td data-testid="history-product-name">{product.nome}</td>
                      <td>{product.unidadesMinimas}</td>
                      <td>{product.unidadesMaximas}</td>
                      <td data-testid="history-product-last-units">{product.unidadesNaUltimaLeitura}</td>
                      <td>{formatTimestamp(product.ultimaLeitura)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          <h3>Acontecimentos</h3>
          {history.eventos.length === 0 ? (
            <p data-testid="history-no-events">Não há acontecimentos deste tipo no período escolhido.</p>
          ) : (
            <ol className="history-events" data-testid="history-events">
              {history.eventos.map((event, index) => (
                <li
                  key={`${event.tipo}-${event.em}-${index}`}
                  className={`history-event history-event--${event.tipo}`}
                  data-testid="history-event"
                  data-tipo={event.tipo}
                >
                  <time dateTime={event.em}>{formatTimestamp(event.em)}</time>
                  <strong className="history-event-type">{EVENT_LABELS[event.tipo]}</strong>
                  {event.tipo === 'stock' && (
                    <ul>
                      {event.alteracoes.map((change) => (
                        <li key={change.produtoId} data-testid="history-stock-change">
                          {describeStockChange(change)}
                        </li>
                      ))}
                    </ul>
                  )}
                  {event.tipo === 'alerta' && (
                    <span data-testid="history-event-text">
                      {event.prioridade}: {event.motivo} (estado atual: {event.estado})
                    </span>
                  )}
                  {event.tipo === 'intervencao' && (
                    <span data-testid="history-event-text">
                      Alerta «{event.motivo}» marcado «{event.estado}»
                      {event.acao && (
                        <>
                          : <span data-testid="history-event-action">{event.acao}</span>
                        </>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
