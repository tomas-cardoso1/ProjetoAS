import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { STATE_COLORS, STATE_LABELS, type MachineState } from './machineStates';

export interface NetworkMachine {
  id: string;
  localizacao: string;
  modelo: string;
  estado: MachineState;
  ultimaAtualizacao: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface NetworkMapProps {
  machines: NetworkMachine[];
  selectedMachineId: string;
  onSelectMachine: (id: string) => void;
  onOpenMachineStatus: () => void;
}

type StateFilter = MachineState | '';

const AVEIRO_CENTER: L.LatLngExpression = [40.6405, -8.6538];
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function formatTimestamp(timestamp: string | null): string {
  if (!timestamp) return 'Sem leituras recebidas';
  return new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(timestamp));
}

export function NetworkMap({ machines, selectedMachineId, onSelectMachine, onOpenMachineStatus }: NetworkMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const [listFilter, setListFilter] = useState<StateFilter>('');
  const [listMachines, setListMachines] = useState<NetworkMachine[] | null>(null);
  const [listError, setListError] = useState('');

  const fittedRef = useRef(false);
  const mappedMachines = useMemo(
    () => machines.filter((machine) => machine.latitude !== null && machine.longitude !== null),
    [machines],
  );
  const selectedMachine = machines.find((machine) => machine.id === selectedMachineId) ?? null;

  // Cria o mapa uma vez. Se o serviço de mapas falhar (E1), passa ao modo de contingência (lista).
  useEffect(() => {
    if (mapUnavailable || !containerRef.current || mapRef.current) return;

    let map: L.Map;
    try {
      map = L.map(containerRef.current, { center: AVEIRO_CENTER, zoom: 13 });
    } catch {
      setMapUnavailable(true);
      return;
    }
    const tiles = L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: '&copy; contribuidores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    });
    // Algumas falhas seguidas de mosaicos indicam que o serviço de mapas está indisponível.
    let tileErrors = 0;
    tiles.on('tileload', () => {
      tileErrors = 0;
    });
    tiles.on('tileerror', () => {
      tileErrors += 1;
      if (tileErrors >= 3) setMapUnavailable(true);
    });
    tiles.addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
      fittedRef.current = false;
    };
  }, [mapUnavailable]);

  // Desenha um ponto por máquina, com a cor do estado.
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    for (const machine of mappedMachines) {
      const marker = L.circleMarker([machine.latitude as number, machine.longitude as number], {
        radius: machine.id === selectedMachineId ? 11 : 8,
        color: '#1f2937',
        weight: machine.id === selectedMachineId ? 3 : 1,
        fillColor: STATE_COLORS[machine.estado],
        fillOpacity: 0.95,
        className: `map-marker map-marker--${machine.estado}`,
      });
      marker.bindTooltip(`${machine.localizacao} — ${STATE_LABELS[machine.estado]}`);
      marker.on('click', () => onSelectMachine(machine.id));
      marker.addTo(layer);
      const element = marker.getElement();
      element?.setAttribute('data-testid', 'map-marker');
      element?.setAttribute('data-machine-id', machine.id);
      element?.setAttribute('data-estado', machine.estado);
    }

    // Na primeira apresentação, enquadra o mapa para mostrar todas as máquinas da rede.
    if (!fittedRef.current && mappedMachines.length > 0) {
      const bounds = L.latLngBounds(
        mappedMachines.map((machine) => [machine.latitude as number, machine.longitude as number] as L.LatLngTuple),
      );
      map.fitBounds(bounds, { padding: [30, 30], animate: false });
      fittedRef.current = true;
    }
  }, [mappedMachines, selectedMachineId, onSelectMachine, mapUnavailable]);

  // Modo de contingência: lista de máquinas com filtro de estado (GET /api/machines?estado=).
  useEffect(() => {
    if (!mapUnavailable) return;
    const controller = new AbortController();
    const query = listFilter ? `?estado=${listFilter}` : '';
    fetch(`/api/machines${query}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Não foi possível carregar a lista de máquinas.');
        return response.json() as Promise<NetworkMachine[]>;
      })
      .then((loaded) => {
        setListMachines(loaded);
        setListError('');
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setListError(error instanceof Error ? error.message : 'Não foi possível carregar a lista de máquinas.');
        }
      });
    return () => controller.abort();
  }, [mapUnavailable, listFilter]);

  const counts = mappedMachines.reduce(
    (totals, machine) => ({ ...totals, [machine.estado]: totals[machine.estado] + 1 }),
    { online: 0, alerta: 0, offline: 0 } as Record<MachineState, number>,
  );

  return (
    <section className="network-section" aria-labelledby="network-heading">
      <h2 id="network-heading">Mapa da rede</h2>

      {!mapUnavailable && (
        <>
          <ul className="map-legend" data-testid="map-legend">
            {(Object.keys(STATE_LABELS) as MachineState[]).map((state) => (
              <li key={state}>
                <span className="map-legend-dot" style={{ backgroundColor: STATE_COLORS[state] }} aria-hidden="true" />
                {STATE_LABELS[state]}: <strong data-testid={`map-count-${state}`}>{counts[state]}</strong>
              </li>
            ))}
          </ul>
          <div ref={containerRef} className="network-map" data-testid="network-map" role="region" aria-label="Mapa das máquinas" />
        </>
      )}

      {mapUnavailable && (
        <div className="map-contingency" data-testid="map-contingency">
          <p className="map-unavailable" data-testid="map-unavailable" role="status">
            Mapa indisponível. A mostrar a lista de máquinas.
          </p>
          <label htmlFor="machine-list-filter">Filtrar por estado</label>
          <select
            id="machine-list-filter"
            data-testid="machine-list-filter"
            value={listFilter}
            onChange={(event) => setListFilter(event.currentTarget.value as StateFilter)}
          >
            <option value="">Todos os estados</option>
            <option value="online">Online</option>
            <option value="alerta">Com alerta</option>
            <option value="offline">Offline</option>
          </select>
          {listError && <p role="alert">{listError}</p>}
          <ul className="machine-list" data-testid="machine-list">
            {(listMachines ?? []).map((machine) => (
              <li key={machine.id} data-testid="machine-list-item" data-machine-id={machine.id}>
                <button type="button" onClick={() => onSelectMachine(machine.id)}>
                  <span className={`machine-list-state machine-list-state--${machine.estado}`} data-testid="machine-list-state">
                    {STATE_LABELS[machine.estado]}
                  </span>{' '}
                  <span data-testid="machine-list-name">{machine.localizacao}</span>
                  <span className="machine-list-updated"> · {formatTimestamp(machine.ultimaAtualizacao)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selectedMachine && (
        <aside className="map-summary" data-testid="map-summary" aria-label="Resumo da máquina">
          <h3 data-testid="map-summary-name">{selectedMachine.localizacao}</h3>
          <p>
            Estado: <strong data-testid="map-summary-state">{STATE_LABELS[selectedMachine.estado]}</strong> · Modelo:{' '}
            {selectedMachine.modelo}
          </p>
          <p>Última atualização: {formatTimestamp(selectedMachine.ultimaAtualizacao)}</p>
          <button type="button" data-testid="map-open-status" onClick={onOpenMachineStatus}>
            Ver estado completo
          </button>
        </aside>
      )}

      {/* Lighthouse (CLS): o espaço do resumo fica reservado enquanto as máquinas carregam, para a página não saltar. */}
      {!selectedMachine && !mapUnavailable && (
        <aside className="map-summary map-summary--empty" aria-label="Resumo da máquina">
          <p>Selecione uma máquina no mapa para ver o resumo.</p>
        </aside>
      )}
    </section>
  );
}
