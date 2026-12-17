## Why

O gestor de operações precisa de consultar o que aconteceu numa máquina ao longo do tempo (produtos que lá estiveram, stock, alertas e intervenções), para análise e elaboração de relatórios (UC-12, épico #6). O sistema já guarda tudo o que é preciso desde os épicos #1 e #3: as leituras dos sensores (`machine_readings`), os alertas (`machine_alerts`) e o histórico do tratamento de cada alerta (`machine_alert_history`, BR-08). Este slice (UC-12.S1) antecipa o épico #6 para o fim do 2.º incremento e entrega os passos 1 a 3 do fluxo básico, o filtro por tipo de informação (A1) e a mensagem sem dados (E1).

## What Changes

- Novo endpoint `GET /api/machines/{id}/history?de=&ate=&tipo=` com o histórico da máquina no período: resumo (leituras, temperatura mínima, média e máxima, alterações de stock, alertas e intervenções), temperatura ao longo do tempo com o intervalo aceitável da máquina, produtos que estiveram na máquina e acontecimentos (alterações de stock, alertas e intervenções), dos mais recentes para os mais antigos.
- Nova secção «Histórico da máquina» na Aplicação Web: escolher a máquina, o período (por defeito os últimos 7 dias) e o tipo de informação; gráfico da temperatura ao longo do período, com o intervalo aceitável e as leituras fora dele, e a mesma informação em tabela.
- O seed (`dbReset`) passa a ter 3 dias de leituras em cada máquina da rede de Aveiro e um alerta antigo já tratado nas máquinas com alerta, para a demonstração.

## Capabilities

### New Capabilities
- `historico-maquina`: consulta do histórico de uma máquina num período, com filtro por tipo de informação e indicação de período sem dados.

### Modified Capabilities

## Impact

Afeta a Aplicação Web, a API de serviços (endpoint novo, acrescentado a `docs/api/openapi.yaml` e à Tabela 3 do E5), a Gestão de máquinas e estado, a Gestão de stock e validades, os Alertas (leitura do histórico do tratamento) e o Repositório de dados do sistema (só leitura; o esquema não muda).
