import Fastify from 'fastify';
import { pool } from './db';
import { createMachineRegistrationService } from './machines/createRegistrationService';
import { createMachineStatusService } from './machines/createMachineStatusService';
import { createStockService } from './stock/createStockService';
import { createAlertService } from './alerts/createAlertService';
import { AlertNotFoundError, AlertTreatmentError, type AlertFilter, type AlertService, type AlertTreatment } from './alerts/alerts';
import { PostgresReadingErrorLog } from './iot/readingErrorLog';
import { AlertParametersService, InvalidAlertParametersError } from './alerts/alertParameters';
import { PostgresAlertParametersRepository } from './alerts/alertParametersRepository';
import { createMachineHistoryService } from './history/createHistoryService';
import { InvalidHistoryPeriodError, type HistoryQuery, type MachineHistoryService } from './history/history';
import {
  ClientNotFoundError,
  MachineRegistrationService,
  SensorUnavailableError,
  type MachineRegistrationInput,
} from './machines/registration';
import type { MachineState, MachineStatusService } from './machines/status';
import type { StockFilter, StockService } from './stock/stock';

export function buildApp(
  registrationService: MachineRegistrationService = createMachineRegistrationService(),
  machineStatusService: MachineStatusService = createMachineStatusService(),
  stockService: StockService = createStockService(),
  alertService: AlertService = createAlertService(),
  alertParametersService: AlertParametersService = new AlertParametersService(new PostgresAlertParametersRepository(pool)),
  machineHistoryService: MachineHistoryService = createMachineHistoryService(),
) {
  const app = Fastify();

  app.get('/api/health', async (_req, reply) => {
    try {
      await pool.query('SELECT 1');
      return { status: 'ok', db: 'ok' };
    } catch {
      return reply.code(503).send({ status: 'erro', db: 'indisponivel' });
    }
  });

  app.post<{ Body: MachineRegistrationInput }>(
    '/api/machines',
    {
      schema: {
        body: {
          type: 'object',
          required: ['sensorId', 'localizacao', 'modelo', 'clienteId'],
          properties: {
            sensorId: { type: 'string' },
            localizacao: { type: 'string' },
            modelo: { type: 'string' },
            clienteId: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const result = await registrationService.register(request.body);
        return reply.code(201).send(result);
      } catch (error) {
        if (error instanceof ClientNotFoundError) {
          return reply.code(400).send({ message: error.message });
        }

        if (error instanceof SensorUnavailableError) {
          return reply.code(502).send({ message: 'Falha de ligação ao sensor' });
        }

        throw error;
      }
    },
  );

  app.get<{ Querystring: { estado?: MachineState } }>(
    '/api/machines',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            estado: { type: 'string', enum: ['online', 'alerta', 'offline'] },
          },
        },
      },
    },
    async (request) => machineStatusService.list(request.query.estado),
  );

  app.get<{ Params: { id: string } }>('/api/machines/:id', async (request, reply) => {
    const machine = await machineStatusService.getById(request.params.id);
    if (!machine) return reply.code(404).send({ message: 'Máquina não encontrada' });
    return machine;
  });

  app.get<{
    Params: { id: string };
    Querystring: { filtro?: StockFilter; q?: string };
  }>(
    '/api/machines/:id/stock',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            filtro: { type: 'string', enum: ['stock-baixo', 'perto-validade', 'expirado'] },
            q: { type: 'string' },
          },
        },
      },
    },
    async (request, reply) => {
      const stock = await stockService.getByMachineId(
        request.params.id,
        request.query.filtro,
        request.query.q,
      );
      if (!stock) return reply.code(404).send({ message: 'Máquina não encontrada' });
      return stock;
    },
  );

  // UC-12.S1: histórico da máquina no período escolhido (produtos e stock, alertas e intervenções); A1 filtro por tipo.
  app.get<{ Params: { id: string }; Querystring: HistoryQuery }>(
    '/api/machines/:id/history',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            de: { type: 'string' },
            ate: { type: 'string' },
            tipo: { type: 'string', enum: ['produtos', 'alertas', 'intervencoes'] },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const history = await machineHistoryService.get(request.params.id, request.query);
        if (!history) return reply.code(404).send({ message: 'Máquina não encontrada' });
        return history;
      } catch (error) {
        if (error instanceof InvalidHistoryPeriodError) return reply.code(400).send({ message: error.message });
        throw error;
      }
    },
  );

  // UC-05.S1: alertas para notificação do gestor na plataforma; UC-05.S2 A1: filtros.
  app.get<{ Querystring: AlertFilter }>(
    '/api/alerts',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            prioridade: { type: 'string', enum: ['Alta', 'Média', 'Baixa'] },
            estado: { type: 'string', enum: ['Por tratar', 'Em análise', 'Tratado'] },
            maquinaId: { type: 'string' },
          },
        },
      },
    },
    async (request) => alertService.list(request.query),
  );

  // UC-05.S2 passo 5 e A2: detalhe do alerta, estado atual da máquina e histórico.
  app.get<{ Params: { id: string } }>('/api/alerts/:id', async (request, reply) => {
    const id = Number(request.params.id);
    const alert = Number.isInteger(id) && id > 0 ? await alertService.getDetail(id) : null;
    if (!alert) return reply.code(404).send({ message: 'Alerta não encontrado' });
    return alert;
  });

  // UC-05.S2 passos 7 e 8: tratar o alerta, com a ação tomada (BR-08).
  app.patch<{ Params: { id: string }; Body: AlertTreatment }>(
    '/api/alerts/:id',
    {
      schema: {
        body: {
          type: 'object',
          required: ['estado'],
          properties: {
            estado: { type: 'string', enum: ['Em análise', 'Tratado'] },
            acao: { type: 'string', maxLength: 500 },
          },
        },
      },
    },
    async (request, reply) => {
      const id = Number(request.params.id);
      if (!Number.isInteger(id) || id <= 0) return reply.code(404).send({ message: 'Alerta não encontrado' });
      try {
        return await alertService.treat(id, request.body);
      } catch (error) {
        if (error instanceof AlertNotFoundError) return reply.code(404).send({ message: error.message });
        if (error instanceof AlertTreatmentError) return reply.code(400).send({ message: error.message });
        throw error;
      }
    },
  );

  // UC-06.S1: parâmetros de alerta da máquina (passo 2) e alteração validada (passos 3 a 5, E1).
  app.get<{ Params: { id: string } }>('/api/machines/:id/alert-parameters', async (request, reply) => {
    const parameters = await alertParametersService.get(request.params.id);
    if (!parameters) return reply.code(404).send({ message: 'Máquina não encontrada' });
    return parameters;
  });

  app.put<{ Params: { id: string }; Body: Record<string, unknown> }>(
    '/api/machines/:id/alert-parameters',
    { schema: { body: { type: 'object' } } },
    async (request, reply) => {
      try {
        const parameters = await alertParametersService.update(request.params.id, request.body);
        if (!parameters) return reply.code(404).send({ message: 'Máquina não encontrada' });
        return parameters;
      } catch (error) {
        if (error instanceof InvalidAlertParametersError) {
          return reply.code(400).send({ message: error.message, campos: error.campos });
        }
        throw error;
      }
    },
  );

  // UC-05.S2 E1 (RNF-06): leituras rejeitadas, para consulta do registo de erros.
  const readingErrors = new PostgresReadingErrorLog(pool);
  app.get<{ Querystring: { sensorId?: string } }>('/api/sensor-reading-errors', async (request) =>
    readingErrors.list(request.query.sensorId),
  );

  return app;
}
