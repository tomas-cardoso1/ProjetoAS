# alertas Specification

## Purpose
Define a deteção de condições anormais nas leituras dos sensores, a criação e notificação de alertas, e a consulta, filtragem e tratamento dos alertas pelo gestor de operações.

## Requirements

### Requirement: UC-05 Detetar condição anormal e notificar o gestor
O sistema SHALL comparar cada leitura recebida de um sensor com o intervalo de temperatura aceitável da máquina e, quando a temperatura sai desse intervalo, criar um alerta de prioridade «Alta» no estado «Por tratar», notificar o gestor de operações na plataforma e apresentar a máquina no estado «Com alerta» (BR-02, BR-06, BR-07, RNF-01).

#### Scenario: CT-05.1 Temperatura acima do máximo
- **WHEN** o sensor IoT envia uma leitura de temperatura acima do limite máximo definido para a máquina
- **THEN** o sistema gera um alerta de prioridade "Alta", notifica o gestor na plataforma e altera o estado da máquina para "Com alerta"
