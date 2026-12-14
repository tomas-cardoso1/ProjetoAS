## Context

Ver `docs/cr/CR-01.md`. O estado da máquina é calculado na consulta (ADR-004), por isso a mudança é o valor do limite, sem migração de dados.

- Módulos (E5): Gestão de máquinas e estado (`backend/src/machines/status.ts`); Gestão de stock e validades (`backend/src/stock/stock.ts`, campo `dadosAtuais`).
- Endpoints: sem endpoints novos; muda o resultado de `GET /api/machines`, `GET /api/machines/{id}` e `GET /api/machines/{id}/stock` (descrições atualizadas em `docs/api/openapi.yaml`).
- ADR: ADR-004 mantém a decisão; só muda o valor citado.

## Goals / Non-Goals

**Goals:** Offline ao fim de mais de 10 minutos sem dados, em todas as vistas que usam a BR-03.

**Non-Goals:** Tornar o limite configurável por máquina (podia entrar no UC-06 numa evolução).

## Decisions

- Exatamente 10 minutos continua «Online»; a partir de mais de 10 minutos é «Offline» (a mesma regra de fronteira de antes).
- A máquina offline do seed passa a ter a última leitura há 12 minutos: com a regra antiga estaria Online, por isso o CT-02.2 mostra o efeito do CR.

## Risks / Trade-offs

- [Mais máquinas a aparecer Offline em falhas curtas de rede] → Aceite pelo promotor; o simulador envia leituras a cada poucos segundos.
