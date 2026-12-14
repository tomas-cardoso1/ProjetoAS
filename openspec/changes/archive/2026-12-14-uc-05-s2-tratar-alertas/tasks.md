## 1. Dados e serviço

- [x] 1.1 Tabelas `machine_alert_history` e `sensor_reading_errors` em `backend/db/schema.sql`; o reset dos testes limpa-as.
- [x] 1.2 Registar no histórico a criação de cada alerta («Por tratar»).
- [x] 1.3 `AlertService.list` com filtros, `getDetail` (estado da máquina, última leitura, situação normalizada, histórico) e `treat` (transições e BR-08).
- [x] 1.4 Validação das leituras na Integração IoT, com o motivo da rejeição e registo do erro (E1, RNF-06).
- [x] 1.5 Endpoints `GET /api/alerts` (filtros), `GET /api/alerts/{id}`, `PATCH /api/alerts/{id}` e `GET /api/sensor-reading-errors`, conforme `docs/api/openapi.yaml`.
- [x] 1.6 Testes unitários (Vitest) de `AlertService` e de `evaluateTemperature`.

## 2. Interface

- [x] 2.1 Secção «Alertas» na Aplicação Web: filtros, lista, detalhe com estado da máquina, aviso de situação normalizada, histórico, botões «Marcar em análise» e «Marcar como tratado» com o campo da ação, com seletores `data-testid` estáveis.

## 3. Testes Playwright (um por scenario)

- [x] 3.1 Teste à API "CT-05.2": leitura com JSON partido e leituras com temperatura nula ou em texto ficam no registo de erros e não criam alerta; a máquina continua «Online».
- [x] 3.2 Teste à API "CT-05.3": «Em análise», tentativa sem ação (400), «Tratado» com ação, histórico com 3 entradas, máquina volta a «Online», alerta tratado não muda.
- [x] 3.3 Teste à API "CT-05.4": filtros por prioridade, estado e máquina; prioridade desconhecida dá 400.
- [x] 3.4 Teste à API "CT-05.5": leitura de 6 °C depois do alerta dá situação normalizada.
- [x] 3.5 Testes E2E "CT-05.3", "CT-05.4" e "CT-05.5" na secção «Alertas».
- [x] 3.6 Correr todos os testes Playwright; têm de passar antes do arquivo.
