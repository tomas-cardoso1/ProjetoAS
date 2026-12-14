## ADDED Requirements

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
