## 1. Deteção e criação do alerta

- [x] 1.1 Guardar no alerta o tipo, o valor lido e a hora da leitura (`machine_alerts`).
- [x] 1.2 Depois de guardar cada leitura, comparar a temperatura com o intervalo aceitável (2 °C a 8 °C por defeito) e criar um alerta «Alta», «Por tratar», se não houver um alerta ativo do mesmo tipo (BR-06, BR-07).
- [x] 1.3 `GET /api/alerts`, conforme `docs/api/openapi.yaml`.

## 2. Interface

- [x] 2.1 Notificação de cada alerta novo na Aplicação Web, com prioridade, máquina e motivo, e contador de alertas ativos, com seletores `data-testid` estáveis.
- [x] 2.2 Atalho da notificação para o estado da máquina (estado «Com alerta»).

## 3. Testes Playwright (um por scenario)

- [x] 3.1 Teste à API "CT-05.1 Temperatura acima do máximo": com uma máquina registada e uma leitura de 9.5 °C, verificar o alerta «Alta», «Por tratar», com o motivo e o valor, e a máquina «Com alerta».
- [x] 3.2 Teste à API de fronteira BR-06: 8 °C não cria alerta; 8.1 °C cria; uma segunda leitura alta não duplica o alerta ativo.
- [x] 3.3 Teste E2E "CT-05.1": com a página aberta, uma leitura de 9.5 °C faz aparecer a notificação em 30 s ou menos, e o atalho mostra a máquina «Com alerta».
- [x] 3.4 Correr todos os testes Playwright; têm de passar antes do arquivo.
