import { useCallback, useEffect, useState } from 'react';
import type { AlertSummary } from './AlertNotifications';
import { STATE_LABELS, type MachineState } from './machineStates';

interface AlertHistoryEntry {
  estado: AlertSummary['estado'];
  acao: string | null;
  em: string;
}

interface AlertDetail extends AlertSummary {
  estadoMaquina: MachineState | null;
  ultimaLeitura: { temperatura: number; timestamp: string } | null;
  situacaoNormalizada: boolean;
  historico: AlertHistoryEntry[];
}

interface MachineOption {
  id: string;
  localizacao: string;
}

interface AlertsPanelProps {
  machines: MachineOption[];
  onOpenMachine: (machineId: string) => void;
}

const POLL_INTERVAL_MS = 5000;

function formatTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(timestamp));
}

/** UC-05.S2: consultar, filtrar (A1) e tratar alertas, com registo da ação e do histórico (BR-08). */
export function AlertsPanel({ machines, onOpenMachine }: AlertsPanelProps) {
  const [prioridade, setPrioridade] = useState('');
  const [estado, setEstado] = useState('');
  const [maquinaId, setMaquinaId] = useState('');
  const [alerts, setAlerts] = useState<AlertSummary[]>([]);
  const [listError, setListError] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AlertDetail | null>(null);
  const [acao, setAcao] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (prioridade) params.set('prioridade', prioridade);
    if (estado) params.set('estado', estado);
    if (maquinaId) params.set('maquinaId', maquinaId);
    const query = params.toString();

    const refresh = async (): Promise<void> => {
      try {
        const response = await fetch(`/api/alerts${query ? `?${query}` : ''}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Não foi possível carregar os alertas.');
        const loaded = (await response.json()) as AlertSummary[];
        if (controller.signal.aborted) return;
        setAlerts(loaded);
        setListError('');
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          setListError(error instanceof Error ? error.message : 'Não foi possível carregar os alertas.');
        }
      }
    };

    void refresh();
    const interval = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => {
      window.clearInterval(interval);
      controller.abort();
    };
  }, [prioridade, estado, maquinaId, refreshKey]);

  const loadDetail = useCallback(async (id: number, signal?: AbortSignal): Promise<void> => {
    const response = await fetch(`/api/alerts/${id}`, signal ? { signal } : {});
    if (!response.ok) throw new Error('Não foi possível abrir o alerta.');
    setDetail((await response.json()) as AlertDetail);
  }, []);

  useEffect(() => {
    if (selectedId === null) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    setActionError('');
    setAcao('');
    loadDetail(selectedId, controller.signal).catch((error: unknown) => {
      if (!controller.signal.aborted) setActionError(error instanceof Error ? error.message : 'Erro ao abrir o alerta.');
    });
    return () => controller.abort();
  }, [selectedId, loadDetail]);

  async function changeState(novoEstado: 'Em análise' | 'Tratado'): Promise<void> {
    if (!detail) return;
    setSaving(true);
    setActionError('');
    try {
      const response = await fetch(`/api/alerts/${detail.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(novoEstado === 'Tratado' ? { estado: novoEstado, acao } : { estado: novoEstado }),
      });
      const body = (await response.json()) as AlertDetail | { message: string };
      if (!response.ok) {
        setActionError('message' in body ? body.message : 'Não foi possível atualizar o alerta.');
        return;
      }
      setDetail(body as AlertDetail);
      setAcao('');
      setRefreshKey((key) => key + 1);
    } catch {
      setActionError('Não foi possível atualizar o alerta.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="alerts-section" aria-labelledby="alerts-heading">
      <h2 id="alerts-heading">Alertas</h2>
      <div className="alerts-filters">
        <label>
          Prioridade
          <select data-testid="alerts-filter-priority" value={prioridade} onChange={(event) => setPrioridade(event.currentTarget.value)}>
            <option value="">Todas</option>
            <option value="Alta">Alta</option>
            <option value="Média">Média</option>
            <option value="Baixa">Baixa</option>
          </select>
        </label>
        <label>
          Estado
          <select data-testid="alerts-filter-state" value={estado} onChange={(event) => setEstado(event.currentTarget.value)}>
            <option value="">Todos</option>
            <option value="Por tratar">Por tratar</option>
            <option value="Em análise">Em análise</option>
            <option value="Tratado">Tratado</option>
          </select>
        </label>
        <label>
          Máquina
          <select data-testid="alerts-filter-machine" value={maquinaId} onChange={(event) => setMaquinaId(event.currentTarget.value)}>
            <option value="">Todas</option>
            {machines.map((machine) => (
              <option key={machine.id} value={machine.id}>
                {machine.localizacao}
              </option>
            ))}
          </select>
        </label>
      </div>

      {listError && (
        <p className="error" role="alert">
          {listError}
        </p>
      )}

      {alerts.length === 0 ? (
        <p data-testid="alerts-empty">Não há alertas com estes filtros.</p>
      ) : (
        <table className="alerts-table" data-testid="alerts-table">
          <thead>
            <tr>
              <th>Prioridade</th>
              <th>Máquina</th>
              <th>Motivo</th>
              <th>Estado</th>
              <th>Criado em</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert.id} data-testid="alert-item" data-alert-id={alert.id} data-machine-id={alert.maquinaId}>
                <td data-testid="alert-item-priority">{alert.prioridade}</td>
                <td data-testid="alert-item-machine">{alert.maquina}</td>
                <td data-testid="alert-item-reason">{alert.motivo}</td>
                <td data-testid="alert-item-state">{alert.estado}</td>
                <td>{formatTimestamp(alert.criadoEm)}</td>
                <td>
                  <button type="button" data-testid="alert-item-open" onClick={() => setSelectedId(alert.id)}>
                    Abrir
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {detail && (
        <div className="alert-detail" data-testid="alert-detail" data-alert-id={detail.id}>
          <h3>
            Alerta {detail.prioridade} — <span data-testid="alert-detail-machine">{detail.maquina}</span>
          </h3>
          <p data-testid="alert-detail-reason">{detail.motivo}</p>
          <p>
            Estado do alerta: <strong data-testid="alert-detail-state">{detail.estado}</strong>
          </p>
          <p>
            Estado atual da máquina:{' '}
            <strong data-testid="alert-detail-machine-state">
              {detail.estadoMaquina ? STATE_LABELS[detail.estadoMaquina] : 'Desconhecido'}
            </strong>
            {detail.ultimaLeitura && (
              <>
                {' '}
                (última leitura: <span data-testid="alert-detail-last-temperature">{detail.ultimaLeitura.temperatura} °C</span>)
              </>
            )}
          </p>
          {detail.situacaoNormalizada && detail.estado !== 'Tratado' && (
            <p className="alert-normalized" data-testid="alert-detail-normalized">
              Situação já normalizada: a última leitura está dentro dos limites. Pode marcar o alerta como tratado.
            </p>
          )}
          <button type="button" onClick={() => onOpenMachine(detail.maquinaId)} data-testid="alert-detail-open-machine">
            Ver máquina
          </button>

          <h4>Histórico</h4>
          <ol data-testid="alert-history">
            {detail.historico.map((entry, index) => (
              <li key={`${entry.em}-${index}`} data-testid="alert-history-entry">
                <span data-testid="alert-history-state">{entry.estado}</span> — {formatTimestamp(entry.em)}
                {entry.acao && (
                  <>
                    : <span data-testid="alert-history-action">{entry.acao}</span>
                  </>
                )}
              </li>
            ))}
          </ol>

          {detail.estado !== 'Tratado' && (
            <div className="alert-actions">
              {detail.estado === 'Por tratar' && (
                <button type="button" data-testid="alert-action-analyse" disabled={saving} onClick={() => void changeState('Em análise')}>
                  Marcar em análise
                </button>
              )}
              <label htmlFor="alert-action-text">Ação tomada</label>
              <textarea
                id="alert-action-text"
                data-testid="alert-action-text"
                value={acao}
                maxLength={500}
                onChange={(event) => setAcao(event.currentTarget.value)}
              />
              <button type="button" data-testid="alert-action-resolve" disabled={saving} onClick={() => void changeState('Tratado')}>
                Marcar como tratado
              </button>
            </div>
          )}
          {actionError && (
            <p className="error" role="alert" data-testid="alert-action-error">
              {actionError}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
