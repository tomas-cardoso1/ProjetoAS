## Why

O gestor de operações precisa de ver de uma só vez a localização e o estado de todas as máquinas da rede, para identificar as que precisam de mais atenção (UC-04, épico #2). Este slice (UC-04.S1) entrega o fluxo básico do mapa da rede e o modo de contingência quando o serviço de mapas não está disponível (E1).

## What Changes

- Acrescenta à Aplicação Web um mapa da rede com um ponto por máquina, com a cor do estado: verde = Online, amarelo = Com alerta, cinzento = Offline (BR-02).
- Permite selecionar uma máquina no mapa, ver um resumo e abrir o estado completo (UC-02).
- Quando o serviço de mapas falha, mostra a lista de máquinas com filtro de estado (modo de contingência).
- `GET /api/machines` passa a devolver as coordenadas de cada máquina.

## Capabilities

### New Capabilities
- `mapa-rede`: visualização da rede de máquinas no mapa, com cores por estado, e lista de contingência com filtro de estado.

### Modified Capabilities

## Impact

Afeta a Aplicação Web, a API de serviços (`GET /api/machines`), a Gestão de máquinas e estado e o Repositório de dados do sistema (coordenadas e leitura de alertas ativos). Acrescenta a dependência Leaflet e o serviço externo de mosaicos do OpenStreetMap (ADR-007).
