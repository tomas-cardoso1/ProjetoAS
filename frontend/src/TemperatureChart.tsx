import { useId, useState } from 'react';
import type { PointerEvent } from 'react';

export interface TemperaturePoint {
  em: string;
  valor: number;
  minima: number;
  maxima: number;
  leituras: number;
}

interface TemperatureChartProps {
  pontos: TemperaturePoint[];
  limites: { minima: number; maxima: number };
  de: string;
  ate: string;
}

const WIDTH = 760;
const HEIGHT = 240;
const MARGIN = { top: 16, right: 16, bottom: 32, left: 48 };
const PLOT_W = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_H = HEIGHT - MARGIN.top - MARGIN.bottom;

function formatTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp));
}

function formatAxisDate(time: number, spanMs: number): string {
  const options: Intl.DateTimeFormatOptions =
    spanMs <= 36 * 60 * 60 * 1000 ? { hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit' };
  return new Intl.DateTimeFormat('pt-PT', options).format(new Date(time));
}

const HOUR_MS = 60 * 60 * 1000;

/** Marcas do eixo do tempo em horas certas (períodos curtos) ou à meia-noite (períodos longos), no máximo 8. */
function timeTicks(start: number, end: number): number[] {
  const span = end - start;
  const ticks: number[] = [];
  if (span <= 36 * HOUR_MS) {
    const stepHours = [1, 2, 3, 6, 12].find((hours) => span / (hours * HOUR_MS) <= 8) ?? 12;
    const first = new Date(start);
    first.setMinutes(0, 0, 0);
    for (let time = first.getTime(); time <= end; time += stepHours * HOUR_MS) if (time >= start) ticks.push(time);
    return ticks;
  }
  const days = Math.ceil(span / (24 * HOUR_MS));
  const stepDays = Math.max(1, Math.ceil(days / 8));
  const day = new Date(start);
  day.setHours(0, 0, 0, 0);
  if (day.getTime() < start) day.setDate(day.getDate() + 1);
  for (; day.getTime() <= end; day.setDate(day.getDate() + stepDays)) ticks.push(day.getTime());
  return ticks;
}

function niceTicks(min: number, max: number): number[] {
  const span = max - min;
  const step = span <= 6 ? 1 : span <= 15 ? 2 : span <= 30 ? 5 : 10;
  const ticks: number[] = [];
  for (let value = Math.ceil(min / step) * step; value <= max + 1e-9; value += step) ticks.push(Number(value.toFixed(1)));
  return ticks;
}

function isOutside(point: TemperaturePoint, limites: { minima: number; maxima: number }): boolean {
  return point.maxima > limites.maxima || point.minima < limites.minima;
}

/** UC-12.S1: temperatura da máquina ao longo do período, com o intervalo aceitável (UC-06) e as leituras fora dele. */
export function TemperatureChart({ pontos, limites, de, ate }: TemperatureChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();

  const start = new Date(de).getTime();
  const end = new Date(ate).getTime();
  const span = Math.max(1, end - start);
  const values = pontos.flatMap((point) => [point.minima, point.maxima]);
  const yMin = Math.floor(Math.min(limites.minima, ...values) - 1);
  const yMax = Math.ceil(Math.max(limites.maxima, ...values) + 1);
  const x = (time: number) => MARGIN.left + ((time - start) / span) * PLOT_W;
  const y = (value: number) => MARGIN.top + (1 - (value - yMin) / (yMax - yMin)) * PLOT_H;
  const times = pontos.map((point) => new Date(point.em).getTime());
  const path = pontos.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(times[index]!).toFixed(1)},${y(point.valor).toFixed(1)}`).join(' ');
  const xTicks = timeTicks(start, end);
  const grouped = pontos.some((point) => point.leituras > 1);
  const outside = pontos.filter((point) => isOutside(point, limites)).length;

  function onPointerMove(event: PointerEvent<SVGRectElement>): void {
    const box = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!box || pontos.length === 0) return;
    const time = start + (((event.clientX - box.left) / box.width) * WIDTH - MARGIN.left) / PLOT_W * span;
    let nearest = 0;
    for (let index = 1; index < times.length; index += 1) {
      if (Math.abs(times[index]! - time) < Math.abs(times[nearest]! - time)) nearest = index;
    }
    setHover(nearest);
  }

  const hovered = hover === null ? null : pontos[hover];

  return (
    <figure className="temperature-chart" data-testid="history-temperature-chart">
      <figcaption id={titleId}>
        Temperatura ao longo do período ({pontos.length} {grouped ? 'pontos, média de cada intervalo' : pontos.length === 1 ? 'leitura' : 'leituras'}).
        Intervalo aceitável: {limites.minima} °C a {limites.maxima} °C.{' '}
        <span data-testid="history-temperature-outside">
          {outside === 0 ? 'Nenhuma leitura fora do intervalo.' : `${outside} ${outside === 1 ? 'ponto' : 'pontos'} fora do intervalo.`}
        </span>
      </figcaption>
      <div className="temperature-chart-plot">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby={titleId}>
          <rect
            className="temperature-band"
            x={MARGIN.left}
            width={PLOT_W}
            y={y(limites.maxima)}
            height={Math.max(0, y(limites.minima) - y(limites.maxima))}
          />
          {niceTicks(yMin, yMax).map((tick) => (
            <g key={tick}>
              <line className="temperature-grid" x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(tick)} y2={y(tick)} />
              <text className="temperature-axis" x={MARGIN.left - 8} y={y(tick) + 4} textAnchor="end">
                {tick}
              </text>
            </g>
          ))}
          {[limites.minima, limites.maxima].map((limit, index) => (
            <g key={`limit-${index}`}>
              <line className="temperature-limit" x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(limit)} y2={y(limit)} />
              <text className="temperature-axis" x={WIDTH - MARGIN.right - 4} y={y(limit) - 4} textAnchor="end">
                {index === 0 ? 'mín.' : 'máx.'} {limit} °C
              </text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <g key={tick}>
              <line className="temperature-grid" x1={x(tick)} x2={x(tick)} y1={MARGIN.top + PLOT_H} y2={MARGIN.top + PLOT_H + 4} />
              <text className="temperature-axis" x={x(tick)} y={HEIGHT - 10} textAnchor="middle">
                {formatAxisDate(tick, span)}
              </text>
            </g>
          ))}
          <text className="temperature-axis" x={MARGIN.left - 8} y={MARGIN.top - 4} textAnchor="end">
            °C
          </text>
          <path className="temperature-line" d={path} />
          {pontos.map((point, index) =>
            isOutside(point, limites) ? (
              <circle
                key={point.em}
                className="temperature-outside"
                data-testid="history-temperature-outside-point"
                cx={x(times[index]!)}
                cy={y(point.maxima > limites.maxima ? point.maxima : point.minima)}
                r={4.5}
              />
            ) : pontos.length === 1 ? (
              <circle key={point.em} className="temperature-single" cx={x(times[index]!)} cy={y(point.valor)} r={4} />
            ) : null,
          )}
          {hovered && hover !== null && (
            <g pointerEvents="none">
              <line className="temperature-crosshair" x1={x(times[hover]!)} x2={x(times[hover]!)} y1={MARGIN.top} y2={MARGIN.top + PLOT_H} />
              <circle className="temperature-hover-dot" cx={x(times[hover]!)} cy={y(hovered.valor)} r={5} />
            </g>
          )}
          <rect
            x={MARGIN.left}
            y={MARGIN.top}
            width={PLOT_W}
            height={PLOT_H}
            fill="transparent"
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
        {hovered && hover !== null && (
          <div
            className="temperature-tooltip"
            data-testid="history-temperature-tooltip"
            style={{
              left: `${(x(times[hover]!) / WIDTH) * 100}%`,
              transform: x(times[hover]!) > WIDTH / 2 ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
            }}
          >
            <strong>{hovered.valor} °C</strong>
            <span>{formatTimestamp(hovered.em)}</span>
            {hovered.leituras > 1 && (
              <span>
                média de {hovered.leituras} leituras ({hovered.minima} a {hovered.maxima} °C)
              </span>
            )}
            {isOutside(hovered, limites) && <span className="temperature-tooltip-warning">Fora do intervalo aceitável</span>}
          </div>
        )}
      </div>
      <details className="temperature-table">
        <summary>Ver as temperaturas em tabela</summary>
        <table className="history-table" data-testid="history-temperature-table">
          <thead>
            <tr>
              <th>{grouped ? 'Intervalo (centro)' : 'Leitura'}</th>
              <th>Temperatura</th>
              {grouped && <th>Mín. / máx.</th>}
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((point) => (
              <tr key={point.em} data-testid="history-temperature-row">
                <td>{formatTimestamp(point.em)}</td>
                <td>{point.valor} °C</td>
                {grouped && (
                  <td>
                    {point.minima} / {point.maxima} °C
                  </td>
                )}
                <td>{isOutside(point, limites) ? 'Fora do intervalo' : 'Dentro do intervalo'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
