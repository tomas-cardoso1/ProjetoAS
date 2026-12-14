## Why

Os alertas do UC-05 usam, até aqui, um intervalo de temperatura fixo (2 °C a 8 °C). Cada máquina vende produtos diferentes e o gestor de operações tem de poder definir os critérios que fazem disparar os alertas dessa máquina: stock mínimo, dias para o fim da validade e intervalo de temperatura (UC-06, épico #3, 2.º incremento; BR-04, BR-05, BR-06). Este slice (UC-06.S1) entrega o fluxo básico e a validação dos valores (E1).

## What Changes

- Parâmetros de alerta por máquina: temperatura mínima e máxima, stock mínimo (vazio = o mínimo de cada produto) e dias para o fim da validade. Sem configuração, valem os valores por defeito (2 °C a 8 °C, mínimo de cada produto, 7 dias).
- Validação: valores negativos, temperatura mínima igual ou acima da máxima, valores fora dos limites ou em texto são recusados com «Valor de parâmetro inválido», e nada é guardado.
- A avaliação de cada leitura (UC-05) passa a usar os parâmetros da máquina e cria também alertas de stock baixo, de prioridade «Média».
- O stock da máquina (UC-03) usa o mesmo stock mínimo e os mesmos dias para o fim da validade.
- Novos endpoints `GET` e `PUT /api/machines/{id}/alert-parameters`.

## Capabilities

### New Capabilities
- `parametros-alerta`: configuração e validação dos parâmetros que determinam a emissão de alertas de cada máquina.

### Modified Capabilities
- `alertas`: a deteção passa a usar os parâmetros configurados da máquina e a criar alertas de stock baixo.

## Impact

Afeta o módulo de Alertas, a Gestão de stock e validades (BR-04, BR-05), a API de serviços, a Aplicação Web (secção «Parâmetros de alerta») e o Repositório de dados do sistema (tabela `machine_alert_parameters`).
