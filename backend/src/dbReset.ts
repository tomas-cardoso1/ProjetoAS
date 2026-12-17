import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pool } from './db';

async function resetDatabase(): Promise<void> {
  const schema = await readFile(resolve(__dirname, '../db/schema.sql'), 'utf8');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(schema);
    await client.query(
      'TRUNCATE TABLE machine_alert_parameters, sensor_reading_errors, machine_alert_history, machine_alerts, machine_readings, digital_twins, sensor_associations, machines, customers RESTART IDENTITY CASCADE',
    );
    await client.query('INSERT INTO customers (id, name) VALUES ($1, $2)', [
      'cliente-ct-01',
      'Cliente de teste CT-01',
    ]);
    const onlineMachineId = '00000000-0000-4000-8000-000000000201';
    const offlineMachineId = '00000000-0000-4000-8000-000000000202';
    const seededAt = Date.now();
    const validityDateAfterDays = (days: number): string => {
      const date = new Date(seededAt);
      date.setUTCDate(date.getUTCDate() + days);
      return date.toISOString().slice(0, 10);
    };
    const stockProducts = [
      {
        produtoId: 'leite-com-chocolate',
        nome: 'Leite com Chocolate',
        unidades: 10,
        capacidadeMaxima: 20,
        stockMinimo: 5,
      },
      {
        produtoId: 'sumo-de-laranja',
        nome: 'Sumo de Laranja',
        unidades: 8,
        capacidadeMaxima: 16,
        stockMinimo: 4,
      },
    ];
    const stockLots = [
      { produtoId: 'leite-com-chocolate', validade: validityDateAfterDays(5) },
      { produtoId: 'leite-com-chocolate', validade: validityDateAfterDays(18) },
      { produtoId: 'sumo-de-laranja', validade: validityDateAfterDays(-1) },
    ];

    await client.query(
      `INSERT INTO machines (id, customer_id, location, model, latitude, longitude)
       VALUES ($1, $2, $3, $4, 40.6431, -8.6407), ($5, $2, $6, $7, 40.6305, -8.6581)`,
      [
        onlineMachineId,
        'cliente-ct-01',
        'Local de teste CT-02.1',
        'Modelo de teste CT-02.1',
        offlineMachineId,
        'Local de teste CT-02.2',
        'Modelo de teste CT-02.2',
      ],
    );
    await client.query(
      `INSERT INTO sensor_associations (sensor_id, machine_id)
       VALUES ($1, $2), ($3, $4)`,
      ['sensor-ct-02-1', onlineMachineId, 'sensor-ct-02-2', offlineMachineId],
    );
    await client.query(
      'INSERT INTO digital_twins (machine_id) VALUES ($1), ($2)',
      [onlineMachineId, offlineMachineId],
    );
    await client.query(
      `INSERT INTO machine_readings
         (machine_id, source_timestamp, temperature, operational_status, products, lots)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb),
              ($7, $8, $9, $10, $11::jsonb, $12::jsonb)`,
      [
        onlineMachineId,
        new Date(seededAt - 2 * 60 * 1000),
        6.5,
        'normal',
        JSON.stringify(stockProducts),
        JSON.stringify(stockLots),
        offlineMachineId,
        new Date(seededAt - 12 * 60 * 1000),
        7.2,
        'normal',
        '[]',
        '[]',
      ],
    );
    await seedAveiroNetwork(client, seededAt);
    await client.query('COMMIT');
    console.log('Esquema aplicado e dados de teste repostos.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// UC-04.S1 / CT-04.1: rede de 20 máquinas ativas em Aveiro (as 2 máquinas acima + 18 abaixo):
// 13 Online, 4 Com alerta e 3 Offline.
const aveiroMachines: Array<{
  suffix: string;
  location: string;
  latitude: number;
  longitude: number;
  state: 'online' | 'alerta' | 'offline';
}> = [
  { suffix: '401', location: 'Universidade de Aveiro — Reitoria', latitude: 40.6309, longitude: -8.6576, state: 'online' },
  { suffix: '402', location: 'Universidade de Aveiro — Biblioteca', latitude: 40.6311, longitude: -8.6595, state: 'online' },
  { suffix: '403', location: 'Universidade de Aveiro — Cantina de Santiago', latitude: 40.6290, longitude: -8.6560, state: 'alerta' },
  { suffix: '404', location: 'Estação de Aveiro', latitude: 40.6436, longitude: -8.6390, state: 'online' },
  { suffix: '405', location: 'Fórum Aveiro', latitude: 40.6413, longitude: -8.6520, state: 'online' },
  { suffix: '406', location: 'Centro Hospitalar do Baixo Vouga', latitude: 40.6342, longitude: -8.6555, state: 'alerta' },
  { suffix: '407', location: 'Glicínias Plaza', latitude: 40.6268, longitude: -8.6448, state: 'online' },
  { suffix: '408', location: 'Mercado Manuel Firmino', latitude: 40.6400, longitude: -8.6510, state: 'online' },
  { suffix: '409', location: 'Câmara Municipal de Aveiro', latitude: 40.6418, longitude: -8.6539, state: 'online' },
  { suffix: '410', location: 'Escola Secundária José Estêvão', latitude: 40.6380, longitude: -8.6470, state: 'offline' },
  { suffix: '411', location: 'Biblioteca Municipal de Aveiro', latitude: 40.6395, longitude: -8.6490, state: 'online' },
  { suffix: '412', location: 'Piscina Municipal de Aveiro', latitude: 40.6352, longitude: -8.6420, state: 'alerta' },
  { suffix: '413', location: 'Parque de Exposições de Aveiro', latitude: 40.6481, longitude: -8.6305, state: 'online' },
  { suffix: '414', location: 'Centro de Congressos de Aveiro', latitude: 40.6447, longitude: -8.6452, state: 'online' },
  { suffix: '415', location: 'Estádio Municipal de Aveiro', latitude: 40.6098, longitude: -8.6201, state: 'offline' },
  { suffix: '416', location: 'Esgueira — Centro de Saúde', latitude: 40.6510, longitude: -8.6340, state: 'online' },
  { suffix: '417', location: 'Cacia — Junta de Freguesia', latitude: 40.6880, longitude: -8.5950, state: 'alerta' },
  { suffix: '418', location: 'Rossio de Aveiro', latitude: 40.6440, longitude: -8.6560, state: 'online' },
];

// Stock das 18 máquinas da rede de Aveiro, para a demonstração ter dados representativos:
// cada máquina tem 4 produtos, com quantidades e lotes que variam de máquina para máquina
// (alguns lotes expirados, alguns perto da validade e produtos com stock baixo ou esgotados).
const aveiroCatalogue = [
  { produtoId: 'agua-50', nome: 'Água 50 cl', capacidadeMaxima: 24, stockMinimo: 6 },
  { produtoId: 'leite-com-chocolate', nome: 'Leite com Chocolate', capacidadeMaxima: 20, stockMinimo: 5 },
  { produtoId: 'sumo-de-laranja', nome: 'Sumo de Laranja', capacidadeMaxima: 16, stockMinimo: 4 },
  { produtoId: 'iogurte-morango', nome: 'Iogurte de Morango', capacidadeMaxima: 12, stockMinimo: 3 },
  { produtoId: 'sandes-mista', nome: 'Sandes Mista', capacidadeMaxima: 10, stockMinimo: 3 },
  { produtoId: 'barra-cereais', nome: 'Barra de Cereais', capacidadeMaxima: 30, stockMinimo: 8 },
];
const lotDayOffsets = [-2, 3, 6, 12, 25, 40, 90, -1, 18, 60];

function aveiroStock(index: number, seededAt: number): { products: unknown[]; lots: unknown[] } {
  const validityDateAfterDays = (days: number): string => {
    const date = new Date(seededAt);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  const products = [];
  const lots = [];
  for (let k = 0; k < 4; k += 1) {
    const product = aveiroCatalogue[(index + k) % aveiroCatalogue.length]!;
    const unidades = (index * 7 + k * 5) % (product.capacidadeMaxima + 1);
    products.push({ ...product, unidades });
    lots.push({ produtoId: product.produtoId, validade: validityDateAfterDays(lotDayOffsets[(index + k * 3) % lotDayOffsets.length]!) });
    if (k % 2 === 0) {
      lots.push({ produtoId: product.produtoId, validade: validityDateAfterDays(lotDayOffsets[(index + k * 3 + 4) % lotDayOffsets.length]!) });
    }
  }
  return { products, lots };
}

async function seedAveiroNetwork(
  client: { query(text: string, values?: unknown[]): Promise<unknown> },
  seededAt: number,
): Promise<void> {
  for (const [index, machine] of aveiroMachines.entries()) {
    const stock = aveiroStock(index, seededAt);
    const id = `00000000-0000-4000-8000-000000000${machine.suffix}`;
    const minutesAgo = machine.state === 'offline' ? 45 : 1;
    await client.query(
      `INSERT INTO machines (id, customer_id, location, model, latitude, longitude)
       VALUES ($1, 'cliente-ct-01', $2, 'DPV-Smart 500', $3, $4)`,
      [id, machine.location, machine.latitude, machine.longitude],
    );
    await client.query('INSERT INTO sensor_associations (sensor_id, machine_id) VALUES ($1, $2)', [
      `sensor-aveiro-${machine.suffix}`,
      id,
    ]);
    await client.query('INSERT INTO digital_twins (machine_id) VALUES ($1)', [id]);
    await client.query(
      `INSERT INTO machine_readings
         (machine_id, source_timestamp, temperature, operational_status, products, lots)
       VALUES ($1, $2, $3, 'normal', $4::jsonb, $5::jsonb)`,
      [
        id,
        new Date(seededAt - minutesAgo * 60 * 1000),
        machine.state === 'alerta' ? 11.5 : 5.8,
        JSON.stringify(stock.products),
        JSON.stringify(stock.lots),
      ],
    );
    await seedReadingHistory(client, id, index, seededAt - minutesAgo * 60 * 1000, stock.products, stock.lots, machine.state === 'alerta');
    if (machine.state === 'alerta') {
      await seedTreatedAlert(client, id, seededAt);
      await client.query(
        `WITH created AS (
           INSERT INTO machine_alerts (machine_id, alert_type, priority, state, description, reading_value, reading_timestamp)
           VALUES ($1, 'temperatura', 'Alta', 'Por tratar', 'Temperatura de 11.5 °C acima do máximo de 8 °C', 11.5, $2)
           RETURNING id
         )
         INSERT INTO machine_alert_history (alert_id, state) SELECT id, 'Por tratar' FROM created`,
        [id, new Date(seededAt - minutesAgo * 60 * 1000)],
      );
    }
  }
}

// UC-12.S1: histórico de 3 dias por máquina, para a demonstração do histórico (uma leitura a cada 6 horas
// antes da leitura atual). As unidades vão descendo até às da leitura atual, com uma reposição há 3 dias.
const HISTORY_READINGS = 12;
const HISTORY_INTERVAL_MS = 6 * 60 * 60 * 1000;

async function seedReadingHistory(
  client: { query(text: string, values?: unknown[]): Promise<unknown> },
  machineId: string,
  index: number,
  latestReadingAt: number,
  products: unknown[],
  lots: unknown[],
  withPastAlert: boolean,
): Promise<void> {
  for (let step = HISTORY_READINGS; step >= 1; step -= 1) {
    const pastProducts = (products as Array<{ unidades: number; capacidadeMaxima: number }>).map((product, k) => ({
      ...product,
      unidades: Math.min(product.capacidadeMaxima, product.unidades + Math.floor((step * (1 + ((index + k) % 2))) / 2)),
    }));
    await client.query(
      `INSERT INTO machine_readings
         (machine_id, source_timestamp, temperature, operational_status, products, lots)
       VALUES ($1, $2, $3, 'normal', $4::jsonb, $5::jsonb)`,
      [
        machineId,
        new Date(latestReadingAt - step * HISTORY_INTERVAL_MS),
        // A leitura de há 48 horas é a que gerou o alerta antigo já tratado (seedTreatedAlert).
        withPastAlert && step === 8 ? 9.2 : 5 + ((index + step) % 4) * 0.5,
        JSON.stringify(pastProducts),
        JSON.stringify(lots),
      ],
    );
  }
}

// UC-12.S1: um alerta antigo, já tratado com a ação tomada (BR-08), nas máquinas com alerta,
// para o histórico mostrar uma intervenção.
async function seedTreatedAlert(
  client: { query(text: string, values?: unknown[]): Promise<unknown> },
  machineId: string,
  seededAt: number,
): Promise<void> {
  const hoursAgo = (hours: number): Date => new Date(seededAt - hours * 60 * 60 * 1000 - 60 * 1000);
  await client.query(
    `WITH created AS (
       INSERT INTO machine_alerts (machine_id, alert_type, priority, state, description, reading_value, reading_timestamp, created_at)
       VALUES ($1, 'temperatura', 'Alta', 'Tratado', 'Temperatura de 9.2 °C acima do máximo de 8 °C', 9.2, $2, $2)
       RETURNING id
     )
     INSERT INTO machine_alert_history (alert_id, state, action, changed_at)
     SELECT id, 'Por tratar', NULL, $2::timestamptz FROM created
     UNION ALL SELECT id, 'Em análise', NULL, $3::timestamptz FROM created
     UNION ALL SELECT id, 'Tratado', 'Técnico ajustou o termóstato e verificou a porta da máquina', $4::timestamptz FROM created`,
    [machineId, hoursAgo(48), hoursAgo(47), hoursAgo(45)],
  );
}

resetDatabase().catch((error: unknown) => {
  console.error('Não foi possível repor a base de dados:', error);
  process.exitCode = 1;
});
