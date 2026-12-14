# parametros-alerta Specification

## Purpose
Define a configuração e a validação dos parâmetros de alerta de cada máquina: intervalo de temperatura, stock mínimo e dias para o fim da validade.

## Requirements

### Requirement: UC-06 Configurar parâmetros de alerta
O sistema SHALL permitir ao gestor de operações escolher uma máquina, ver os parâmetros de alerta atuais (stock mínimo, dias para o fim da validade e intervalo de temperatura), alterá-los e guardá-los depois de validados, passando a usá-los nas leituras que receber a seguir (BR-04, BR-05, BR-06).

#### Scenario: CT-06.1 Definir stock mínimo e temperatura máxima
- **WHEN** o gestor, no ecrã de definição de alertas da máquina, define o stock mínimo para 5 unidades e a temperatura máxima para 8 °C e guarda
- **THEN** o sistema valida e passa a aplicar os novos limites nas próximas leituras enviadas pelos sensores

#### Scenario: CT-06.2 Valor de parâmetro inválido
- **WHEN** o gestor introduz um valor negativo no campo de stock mínimo ou um limite de temperatura inválido
- **THEN** o sistema bloqueia a submissão, apresenta a mensagem "Valor de parâmetro inválido" e mantém os parâmetros anteriores
