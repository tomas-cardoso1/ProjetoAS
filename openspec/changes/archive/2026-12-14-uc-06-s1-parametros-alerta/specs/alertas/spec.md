## MODIFIED Requirements

### Requirement: UC-05 Detetar condição anormal e notificar o gestor
O sistema SHALL comparar cada leitura de um sensor com os parâmetros de alerta da máquina (UC-06; por defeito, 2 °C a 8 °C e o stock mínimo de cada produto), criar um alerta «Alta» quando a temperatura sai do intervalo e um alerta «Média» quando um produto fica abaixo do stock mínimo, no estado «Por tratar», notificar o gestor na plataforma e apresentar a máquina «Com alerta» (BR-02, BR-04, BR-06, BR-07, RNF-01).

#### Scenario: CT-05.1 Temperatura acima do máximo
- **WHEN** o sensor IoT envia uma leitura de temperatura acima do limite máximo definido para a máquina
- **THEN** o sistema gera um alerta de prioridade "Alta", notifica o gestor na plataforma e altera o estado da máquina para "Com alerta"

#### Scenario: CT-06.1 Stock abaixo do mínimo configurado
- **WHEN** o sensor IoT envia uma leitura com um produto abaixo do stock mínimo configurado para a máquina
- **THEN** o sistema gera um alerta de prioridade "Média" com o produto, as unidades e o mínimo no motivo
