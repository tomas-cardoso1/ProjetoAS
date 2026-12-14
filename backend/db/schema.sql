CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS machines (
  id UUID PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  location TEXT NOT NULL,
  model TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sensor_associations (
  sensor_id TEXT PRIMARY KEY,
  machine_id UUID NOT NULL UNIQUE REFERENCES machines(id) ON DELETE CASCADE,
  associated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS digital_twins (
  machine_id UUID PRIMARY KEY REFERENCES machines(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS machine_readings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
  source_timestamp TIMESTAMPTZ NOT NULL,
  temperature DOUBLE PRECISION NOT NULL,
  operational_status TEXT NOT NULL,
  products JSONB NOT NULL,
  lots JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS machine_readings_machine_timestamp_idx
  ON machine_readings (machine_id, source_timestamp DESC);

-- UC-04.S1: localização da máquina no mapa da rede (coordenadas WGS84).
ALTER TABLE machines ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE machines ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Alertas ativos usados no cálculo do estado «Com alerta» (BR-02, ADR-004).
-- A criação e o tratamento de alertas pertencem ao módulo de Alertas (épico #3, UC-05);
-- neste incremento a tabela só é lida, e os alertas de teste vêm do seed.
CREATE TABLE IF NOT EXISTS machine_alerts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
  priority TEXT NOT NULL CHECK (priority IN ('Alta', 'Média', 'Baixa')),
  state TEXT NOT NULL CHECK (state IN ('Por tratar', 'Em análise', 'Tratado')),
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS machine_alerts_active_idx
  ON machine_alerts (machine_id) WHERE state <> 'Tratado';

-- UC-05.S1: dados do alerta criado a partir de uma leitura (tipo, valor lido e limite ultrapassado).
ALTER TABLE machine_alerts ADD COLUMN IF NOT EXISTS alert_type TEXT NOT NULL DEFAULT 'temperatura';
ALTER TABLE machine_alerts ADD COLUMN IF NOT EXISTS reading_value DOUBLE PRECISION;
ALTER TABLE machine_alerts ADD COLUMN IF NOT EXISTS reading_timestamp TIMESTAMPTZ;

-- UC-05.S2: histórico de cada alerta (mudanças de estado e ação tomada, BR-08).
CREATE TABLE IF NOT EXISTS machine_alert_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  alert_id BIGINT NOT NULL REFERENCES machine_alerts(id) ON DELETE CASCADE,
  state TEXT NOT NULL CHECK (state IN ('Por tratar', 'Em análise', 'Tratado')),
  action TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS machine_alert_history_alert_idx
  ON machine_alert_history (alert_id, changed_at);

-- UC-05.S2 E1: leituras rejeitadas por estarem incompletas ou corrompidas (RNF-06).
CREATE TABLE IF NOT EXISTS sensor_reading_errors (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sensor_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  reason TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- UC-06.S1: parâmetros de alerta por máquina; sem linha, valem os valores por defeito
-- (temperatura 2 °C a 8 °C, stock mínimo de cada produto, 7 dias para «Perto da validade»).
CREATE TABLE IF NOT EXISTS machine_alert_parameters (
  machine_id UUID PRIMARY KEY REFERENCES machines(id) ON DELETE CASCADE,
  temperature_min DOUBLE PRECISION NOT NULL,
  temperature_max DOUBLE PRECISION NOT NULL,
  stock_minimum INTEGER CHECK (stock_minimum >= 0),
  near_expiry_days INTEGER NOT NULL CHECK (near_expiry_days BETWEEN 1 AND 90),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (temperature_min < temperature_max)
);
