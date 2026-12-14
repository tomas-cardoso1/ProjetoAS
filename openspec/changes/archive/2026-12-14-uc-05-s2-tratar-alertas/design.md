## Context

Ver `proposal.md` para a motivação e `specs/alertas/spec.md` para o contrato observável. Esta change implementa o slice UC-05.S2 (fluxo básico + A1 + A2 + E1 + E2) e assenta no UC-05.S1, que cria os alertas a partir das leituras.

- Módulos (E5, Tabela 4): Alertas; Integração com sensores IoT; Gestão de máquinas e estado (estado atual da máquina no detalhe); API de serviços; Aplicação Web; Repositório de dados do sistema.
- Endpoints: `GET /api/alerts` (filtros `prioridade`, `estado`, `maquinaId`), `GET /api/alerts/{id}`, `PATCH /api/alerts/{id}`, `GET /api/sensor-reading-errors`, em `docs/api/openapi.yaml`.
- ADR aplicáveis: ADR-002 (testes), ADR-003 (contrato da API), ADR-004 (estado derivado: tratar o último alerta ativo devolve a máquina a «Online»), ADR-005 (leituras via MQTT), ADR-006 (Repositório de dados do sistema).

## Goals / Non-Goals

**Goals:**
- Filtrar, abrir e tratar alertas, com a ação tomada e o histórico (BR-07, BR-08).
- Indicar no detalhe quando a situação já voltou ao normal (A2).
- Rejeitar e registar leituras inválidas sem falsos alertas (E1, CT-05.2, RNF-06).

**Non-Goals:**
- Notificações por email ou push (E2 resolve-se na plataforma: o alerta fica na lista por tratar e a página volta a consultar).
- Configurar os parâmetros de alerta por máquina (UC-06.S1).

## Decisions

- **Transições permitidas:** «Por tratar» → «Em análise» → «Tratado», ou «Por tratar» → «Tratado» direto. Um alerta «Tratado» não volta a mudar (400 «O alerta já foi tratado»). Tratar sem ação devolve 400 «Indique a ação tomada».
- **Histórico:** tabela `machine_alert_history`, com uma linha na criação do alerta e outra em cada mudança de estado; a mudança de estado e a linha do histórico ficam na mesma transação.
- **Situação já normalizada (A2):** calculada no momento da consulta: a última leitura da máquina é posterior à leitura que gerou o alerta e está dentro do intervalo de temperatura. Não muda o estado do alerta; o gestor decide.
- **Leituras inválidas (E1):** a Integração IoT valida cada pacote (JSON, `timestamp`, `temperatura`, `estadoOperacional`, `produtos`, `lotes`); um pacote inválido não chega ao módulo de Alertas e fica em `sensor_reading_errors` com o motivo, além de uma linha no log da API.

## Risks / Trade-offs

- [O registo de erros pode crescer com um sensor avariado] → O payload guardado é cortado a 2000 caracteres; a limpeza periódica fica para mais tarde.
- [A situação normalizada só olha para a temperatura] → É o único tipo de alerta criado neste incremento.
