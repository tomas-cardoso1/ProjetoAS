## Context

Ver `proposal.md` para a motivação e `specs/historico-maquina/spec.md` para o contrato observável. Esta change implementa o slice UC-12.S1 (fluxo básico, passos 1 a 3, + A1 + E1), sobre as specs `estado-maquinas`, `stock-validades` e `alertas`, sem as alterar.

- Módulos (E5, Tabela 4): Aplicação Web; API de serviços; Gestão de máquinas e estado; Gestão de stock e validades; Alertas; Repositório de dados do sistema.
- Endpoint: `GET /api/machines/{id}/history?de=&ate=&tipo=produtos|alertas|intervencoes`, acrescentado a `docs/api/openapi.yaml` (esquema `MachineHistory`).
- ADR aplicáveis: ADR-002 (estratégia de teste), ADR-003 (contrato da API), ADR-004 (dados derivados na consulta: o histórico é calculado a partir das leituras e dos alertas, sem tabela nova) e ADR-006 (repositórios de dados).

## Goals / Non-Goals

**Goals:**
- Escolher a máquina e o período e ver os produtos que lá estiveram, as alterações de stock, os alertas e as intervenções (CT-12.1, BR-08).
- Filtrar por tipo de informação: produtos e stock, alertas ou intervenções (A1).
- Indicar «Sem dados no período escolhido» (E1, CT-12.2).

**Non-Goals:**
- Exportar o histórico (passo 4 e A2): fica para um slice seguinte (por exemplo, CSV ou PDF).
- Intervenções dos técnicos registadas no UC-09 (épico #4): ainda não existem; quando existirem, entram como mais um tipo de acontecimento.
- Histórico dos parâmetros de alerta (a tabela `machine_alert_parameters` só guarda os valores atuais).

## Decisions

- **Sem tabela nova:** o histórico é derivado na consulta (ADR-004) das tabelas `machine_readings`, `machine_alerts` e `machine_alert_history`, que já existem.
- **Intervenções:** enquanto o UC-09 não existe, uma intervenção é uma mudança de estado de um alerta depois da criação («Em análise» e «Tratado», com a ação tomada, BR-08). O registo inicial «Por tratar» já aparece como o próprio alerta.
- **Alterações de stock:** em vez de listar todas as leituras (com o simulador há uma a cada poucos segundos), o histórico mostra só as leituras em que as unidades de algum produto mudaram em relação à leitura anterior (a última leitura antes do período serve de base). Cada alteração indica as unidades antes e depois; um produto novo tem `antes` a null e um retirado tem `depois` a null.
- **Período:** por defeito os últimos 7 dias; o início tem de ser anterior ao fim e o período tem no máximo 90 dias (400 «Período inválido»), para a resposta não crescer sem limite (RNF-02). Na interface, o período escolhe-se por dias (do início do dia «De» ao fim do dia «Até», na hora local).
- **Temperatura ao longo do tempo:** a resposta traz a série `temperaturas` (uma entrada por leitura) e `limitesTemperatura` (os da máquina em `machine_alert_parameters`, ou 2 °C a 8 °C por defeito). Com mais de 300 leituras no período, as leituras são agrupadas em 300 intervalos de tempo iguais, com a média, a mínima e a máxima de cada um, para o gráfico não ficar pesado (RNF-02); um intervalo conta como fora do intervalo aceitável se a sua mínima ou máxima o ultrapassar. A série não depende do filtro por tipo, porque é um dado da máquina e não um acontecimento.
- **Gráfico:** SVG próprio, sem biblioteca nova: linha da temperatura, faixa do intervalo aceitável com os limites a tracejado, pontos fora do intervalo a vermelho (com o número deles em texto), linha vertical e dica com o valor e a hora ao passar o rato, e a mesma informação numa tabela («Ver as temperaturas em tabela»), para não depender só da cor nem do rato.
- **Ordem:** acontecimentos dos mais recentes para os mais antigos; no mesmo instante, o registado depois aparece primeiro.
- **Interface:** secção própria «Histórico da máquina», com o seu seletor de máquina; quando o gestor escolhe uma máquina no estado, no mapa ou num alerta, o histórico passa para essa máquina. Seletores `data-testid` estáveis (`history-*`).

## Risks / Trade-offs

- [Muitas leituras num período longo] → Limite de 90 dias; o índice `machine_readings_machine_timestamp_idx` (máquina, hora) já serve a consulta. Se as medições mostrarem lentidão, agregar as leituras por hora num slice futuro.
- [O termo «intervenção» ainda não corresponde ao UC-09] → Registado nesta design e na nota do UC-12 na SRS.
