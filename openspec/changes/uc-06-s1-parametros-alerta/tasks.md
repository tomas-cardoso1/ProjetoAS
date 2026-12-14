## 1. Dados e serviço

- [x] 1.1 Tabela `machine_alert_parameters` em `backend/db/schema.sql`; o reset dos testes limpa-a.
- [x] 1.2 `AlertParametersService` com valores por defeito, validação (E1) e gravação.
- [x] 1.3 `GET` e `PUT /api/machines/{id}/alert-parameters`, conforme `docs/api/openapi.yaml`.
- [x] 1.4 A avaliação das leituras usa o intervalo de temperatura e o stock mínimo da máquina e cria alertas de stock baixo «Média» (BR-04, BR-06).
- [x] 1.5 O stock da máquina (UC-03) usa o stock mínimo e os dias para o fim da validade configurados (BR-04, BR-05).
- [x] 1.6 Testes unitários (Vitest) da validação e do alerta de stock baixo.

## 2. Interface

- [x] 2.1 Secção «Parâmetros de alerta» na Aplicação Web: escolher a máquina, ver os valores atuais, alterar, validar e guardar, com seletores `data-testid` estáveis.

## 3. Testes Playwright (um por scenario)

- [x] 3.1 Teste à API "CT-06.1": guardar stock mínimo 5 e temperatura máxima 8 °C; a leitura seguinte (4 unidades, 8.5 °C) cria o alerta de stock «Média» e o de temperatura «Alta»; o stock mostra «Stock baixo».
- [x] 3.2 Teste à API "CT-06.1" com máximo de 10 °C: 9.5 °C já não cria alerta e 10.5 °C cria.
- [x] 3.3 Teste à API "CT-06.2": stock negativo, mínima acima da máxima e temperatura em texto dão 400 «Valor de parâmetro inválido»; nada é guardado.
- [x] 3.4 Testes E2E "CT-06.1" e "CT-06.2" na secção «Parâmetros de alerta».
- [x] 3.5 Correr todos os testes Playwright; têm de passar antes do arquivo.
