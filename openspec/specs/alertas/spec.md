# alertas Specification

## Purpose
Define a deteção de condições anormais nas leituras dos sensores, a criação e notificação de alertas, e a consulta, filtragem e tratamento dos alertas pelo gestor de operações.

## Requirements

### Requirement: UC-05 Detetar condição anormal e notificar o gestor
O sistema SHALL comparar cada leitura de um sensor com os parâmetros de alerta da máquina (UC-06; por defeito, 2 °C a 8 °C e o stock mínimo de cada produto), criar um alerta «Alta» quando a temperatura sai do intervalo e um alerta «Média» quando um produto fica abaixo do stock mínimo, no estado «Por tratar», notificar o gestor na plataforma e apresentar a máquina «Com alerta» (BR-02, BR-04, BR-06, BR-07, RNF-01).

#### Scenario: CT-05.1 Temperatura acima do máximo
- **WHEN** o sensor IoT envia uma leitura de temperatura acima do limite máximo definido para a máquina
- **THEN** o sistema gera um alerta de prioridade "Alta", notifica o gestor na plataforma e altera o estado da máquina para "Com alerta"

#### Scenario: CT-06.1 Stock abaixo do mínimo configurado
- **WHEN** o sensor IoT envia uma leitura com um produto abaixo do stock mínimo configurado para a máquina
- **THEN** o sistema gera um alerta de prioridade "Média" com o produto, as unidades e o mínimo no motivo

### Requirement: UC-05 Consultar, filtrar e tratar alertas
O sistema SHALL permitir ao gestor de operações listar os alertas filtrados por prioridade, estado ou máquina, abrir o detalhe de um alerta com o estado atual da máquina e a indicação de situação já normalizada, e mudar o estado do alerta de «Por tratar» para «Em análise» e «Tratado», exigindo a ação tomada para «Tratado» e registando cada mudança no histórico do alerta (BR-07, BR-08).

#### Scenario: CT-05.3 Tratar alerta com a ação tomada
- **WHEN** o gestor abre um alerta "Por tratar", o marca "Em análise" e depois o marca "Tratado" indicando a ação tomada
- **THEN** o alerta fica "Tratado", o histórico mostra os três estados e a ação, e a máquina deixa de estar "Com alerta" se não tiver outros alertas ativos

#### Scenario: CT-05.3 Tratar sem indicar a ação
- **WHEN** o gestor tenta marcar um alerta como "Tratado" sem indicar a ação tomada
- **THEN** o sistema recusa com a mensagem "Indique a ação tomada" e o alerta mantém o estado

#### Scenario: CT-05.4 Filtrar alertas
- **WHEN** o gestor filtra os alertas por prioridade "Alta" e estado "Por tratar", ou por uma máquina
- **THEN** o sistema mostra apenas os alertas que cumprem todos os filtros escolhidos

#### Scenario: CT-05.5 Situação já normalizada
- **WHEN** a temperatura da máquina volta ao intervalo aceitável antes de o gestor abrir o alerta
- **THEN** o detalhe do alerta indica que a situação já está normalizada e o gestor pode marcá-lo como tratado

### Requirement: UC-05 Rejeitar leituras inválidas do sensor
O sistema SHALL rejeitar as leituras de sensor incompletas ou corrompidas, registar o erro com o motivo e não criar alertas a partir delas (UC-05 E1, RNF-06).

#### Scenario: CT-05.2 Leitura corrompida ou com valores nulos
- **WHEN** o sistema recebe do sensor um pacote de dados corrompido ou com a temperatura nula
- **THEN** o sistema rejeita a leitura, regista o erro de pacote nos logs e não emite falso alerta
