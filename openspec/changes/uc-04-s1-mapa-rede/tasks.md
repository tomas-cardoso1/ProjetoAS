## 1. Dados e API

- [x] 1.1 Acrescentar `latitude` e `longitude` à tabela `machines` e a tabela `machine_alerts` (só leitura neste slice) no esquema da base de dados.
- [x] 1.2 Calcular o estado com os alertas ativos (Com alerta), mantendo Offline com prioridade (BR-02, BR-03, ADR-004).
- [x] 1.3 Devolver `latitude` e `longitude` em `GET /api/machines`, conforme `docs/api/openapi.yaml`.
- [x] 1.4 Seed com a rede de 20 máquinas em Aveiro (13 Online, 4 Com alerta, 3 Offline).

## 2. Interface

- [x] 2.1 Mapa da rede (Leaflet + OpenStreetMap) com um ponto por máquina na cor do estado (verde, amarelo, cinzento) e legenda com totais, com seletores `data-testid` estáveis.
- [x] 2.2 Selecionar uma máquina no mapa, mostrar o resumo e abrir o estado completo (UC-02).
- [x] 2.3 Modo de contingência: lista de máquinas com filtro de estado quando o serviço de mapas falha.

## 3. Testes Playwright (um por scenario)

- [x] 3.1 Teste E2E "CT-04.1 Mapa da rede com 20 máquinas em Aveiro e cores por estado": com o seed de 20 máquinas, abrir o mapa e verificar os 20 pontos, a cor de cada estado e o carregamento em 3 s ou menos (RNF-02).
- [x] 3.2 Teste à API "CT-04.1 Rede com 20 máquinas em Aveiro": `GET /api/machines` devolve as 20 máquinas com coordenadas em Aveiro e o estado esperado de cada uma; teste de fronteira BR-02 para Com alerta.
- [x] 3.3 Teste E2E "CT-04.2 Mapa indisponível": com os mosaicos bloqueados, verificar a mensagem de contingência, a lista com as 20 máquinas e o filtro "Offline".
- [x] 3.4 Teste à API "CT-04.2 Lista de contingência filtrada por estado": `GET /api/machines?estado=offline` só devolve máquinas Offline, com a hora da última atualização.
- [x] 3.5 Correr todos os testes Playwright (1.º e 2.º incrementos); têm de passar antes do arquivo.
