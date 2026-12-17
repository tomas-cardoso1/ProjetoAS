# historico-maquina Specification

## Purpose
Permitir consultar, para uma máquina escolhida e um período, o histórico de temperaturas (resumo e gráfico ao longo do tempo), de stock, de alertas e de intervenções, ordenado do mais recente para o mais antigo.
## Requirements

### Requirement: UC-12 Consultar histórico de uma máquina
O sistema SHALL permitir ao gestor de operações escolher uma máquina e um período (por defeito, os últimos 7 dias; no máximo 90) e SHALL mostrar o histórico desse período: temperatura ao longo do tempo com o intervalo aceitável, produtos que lá estiveram, alterações de stock, alertas e intervenções com a ação tomada (BR-08), dos mais recentes para os mais antigos. O sistema SHALL permitir filtrar por tipo de informação e SHALL indicar quando o período não tem dados (RNF-06).

#### Scenario: CT-12.1 Histórico com produtos, stock, alertas e intervenções
- **WHEN** o gestor escolhe uma máquina com leituras de stock, um alerta de temperatura e o tratamento desse alerta com a ação tomada nos últimos 7 dias, e a seguir filtra por «Intervenções»
- **THEN** o sistema mostra a temperatura ao longo do período com o intervalo aceitável e as leituras fora dele, os produtos que estiveram na máquina, as alterações de stock, os alertas e as intervenções com a ação tomada, dos mais recentes para os mais antigos, e com o filtro mostra só as intervenções

#### Scenario: CT-12.2 Sem dados no período escolhido
- **WHEN** o gestor consulta o histórico de uma máquina num período sem leituras nem alertas
- **THEN** o sistema indica «Sem dados no período escolhido», e um período com o início depois do fim ou com mais de 90 dias é recusado com «Período inválido»
