import { useEffect, useRef, useState } from 'react';

export interface AlertSummary {
  id: number;
  maquinaId: string;
  maquina: string;
  tipo: string;
  prioridade: 'Alta' | 'Média' | 'Baixa';
  estado: 'Por tratar' | 'Em análise' | 'Tratado';
  motivo: string;
  valor: number | null;
  horaLeitura: string | null;
  criadoEm: string;
}

interface AlertNotificationsProps {
  onOpenMachine: (machineId: string) => void;
}

// RNF-01: o gestor vê o alerta no máximo 30 s depois da leitura; a lista é consultada a cada 5 s.
const POLL_INTERVAL_MS = 5000;

/** UC-05.S1 passo 4: notifica o gestor na plataforma quando é criado um alerta novo. */
export function AlertNotifications({ onOpenMachine }: AlertNotificationsProps) {
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [notifications, setNotifications] = useState<AlertSummary[]>([]);
  const seenIds = useRef<Set<number> | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const refresh = async (): Promise<void> => {
      try {
        const response = await fetch('/api/alerts', { signal: controller.signal });
        if (!response.ok) return;
        const alerts = (await response.json()) as AlertSummary[];
        if (controller.signal.aborted) return;
        setActiveCount(alerts.filter((alert) => alert.estado !== 'Tratado').length);
        if (seenIds.current === null) {
          // Os alertas que já existiam quando a página abriu não geram notificação.
          seenIds.current = new Set(alerts.map((alert) => alert.id));
          return;
        }
        const fresh = alerts.filter((alert) => !seenIds.current!.has(alert.id));
        for (const alert of fresh) seenIds.current.add(alert.id);
        if (fresh.length > 0) setNotifications((current) => [...fresh, ...current]);
      } catch {
        // E2 (falha ao notificar): tenta outra vez no próximo ciclo; o alerta continua na lista.
      }
    };

    void refresh();
    const interval = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    return () => {
      window.clearInterval(interval);
      controller.abort();
    };
  }, []);

  return (
    <div className="alert-notifications">
      <p className="alert-count" data-testid="alert-active-count-row">
        Alertas ativos: <strong data-testid="alert-active-count">{activeCount ?? '…'}</strong>
      </p>
      {notifications.map((alert) => (
        <div
          key={alert.id}
          className={`alert-notification alert-notification--${alert.prioridade === 'Alta' ? 'alta' : 'outra'}`}
          data-testid="alert-notification"
          data-alert-id={alert.id}
          role="alert"
        >
          <strong data-testid="alert-notification-priority">Alerta {alert.prioridade}</strong>{' '}
          <span data-testid="alert-notification-machine">{alert.maquina}</span>:{' '}
          <span data-testid="alert-notification-reason">{alert.motivo}</span>
          <button type="button" data-testid="alert-notification-open" onClick={() => onOpenMachine(alert.maquinaId)}>
            Ver máquina
          </button>
          <button
            type="button"
            aria-label="Fechar notificação"
            data-testid="alert-notification-close"
            onClick={() => setNotifications((current) => current.filter((item) => item.id !== alert.id))}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
