## Why

Depois de ser notificado (UC-05.S1), o gestor de operações tem de conseguir encontrar o alerta, perceber o que se passa na máquina e registar o que fez para o resolver (UC-05, passos 5 a 8, épico #3, 2.º incremento). Este slice (UC-05.S2) entrega a consulta, a filtragem e o tratamento de alertas com o registo da ação e do histórico (BR-07, BR-08), e trata as leituras inválidas do sensor sem criar falsos alertas (E1, RNF-06).

## What Changes

- Lista de alertas com filtros por prioridade, estado e máquina (A1).
- Detalhe do alerta com o estado atual da máquina, a última leitura e a indicação de situação já normalizada (passo 5, A2).
- Tratamento do alerta: «Por tratar» → «Em análise» → «Tratado»; para «Tratado» é obrigatório indicar a ação tomada; cada mudança fica no histórico (passos 7 e 8, BR-08).
- Leituras incompletas ou corrompidas são rejeitadas, registadas com o motivo e não criam alerta (E1, RNF-06).
- Novos endpoints `GET /api/alerts/{id}`, `PATCH /api/alerts/{id}` e `GET /api/sensor-reading-errors`; `GET /api/alerts` passa a aceitar filtros.

## Capabilities

### New Capabilities

### Modified Capabilities
- `alertas`: acrescenta os requisitos de tratamento de alertas e de rejeição de leituras inválidas.

## Impact

Afeta o módulo de Alertas, a Integração com sensores IoT (validação das leituras e registo de erros), a API de serviços, a Aplicação Web (secção «Alertas») e o Repositório de dados do sistema (tabelas `machine_alert_history` e `sensor_reading_errors`).
