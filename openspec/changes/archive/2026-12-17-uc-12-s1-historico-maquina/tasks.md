## 1. Dados e API

- [x] 1.1 `MachineHistoryService` (backend/src/history): período por defeito e validação (início antes do fim, no máximo 90 dias), alterações de stock entre leituras, produtos do período, resumo da temperatura e filtro por tipo (A1).
- [x] 1.2 `PostgresHistoryRepository`: leituras do período e a última antes dele, alertas criados no período e intervenções (histórico dos alertas sem o registo inicial «Por tratar»).
- [x] 1.3 `GET /api/machines/{id}/history?de=&ate=&tipo=`, conforme `docs/api/openapi.yaml`: 404 para máquina inexistente e 400 «Período inválido».
- [x] 1.4 Série `temperaturas` (agrupada em 300 intervalos acima de 300 leituras) e `limitesTemperatura` da máquina na resposta.
- [x] 1.5 Seed com 3 dias de leituras nas máquinas de Aveiro e um alerta antigo tratado nas máquinas com alerta.
- [x] 1.6 Testes unitários (Vitest) do período, das alterações de stock, do resumo e do filtro.

## 2. Interface

- [x] 2.1 Secção «Histórico da máquina» na Aplicação Web: máquina, período (De/Até), tipo de informação, resumo, produtos e acontecimentos, com seletores `data-testid` estáveis.
- [x] 2.2 Gráfico da temperatura ao longo do período (intervalo aceitável, pontos fora dele, dica ao passar o rato) e tabela com os mesmos valores.
- [x] 2.3 Mensagem «Sem dados no período escolhido» (E1) e erro de período inválido.

## 3. Testes Playwright (um por scenario)

- [x] 3.1 Teste à API "CT-12.1": máquina de teste com leituras de stock (20 e 14 unidades), alerta de temperatura e tratamento com a ação tomada; o histórico mostra a série de temperatura (6.5, 6.5, 9.5) com os limites 2 °C a 8 °C, o produto, a alteração 20 → 14, o alerta e as duas intervenções por ordem; com `tipo=intervencoes` só as intervenções; com `de` a 2 h 30 min só 2 leituras.
- [x] 3.2 Teste à API "CT-12.2": período sem dados devolve `semDados`; início depois do fim e mais de 90 dias dão 400; 90 dias certos são aceites; máquina inexistente dá 404.
- [x] 3.3 Teste E2E "CT-12.1" na secção «Histórico da máquina» com a máquina da Cantina de Santiago do seed: gráfico da temperatura com 2 pontos fora do intervalo e 13 linhas na tabela, e o filtro «Intervenções».
- [x] 3.4 Teste E2E "CT-12.2": período de janeiro de 2025 mostra «Sem dados no período escolhido».
- [x] 3.5 Correr todos os testes Playwright (1.º e 2.º incrementos e UC-12.S1); têm de passar antes do arquivo.
