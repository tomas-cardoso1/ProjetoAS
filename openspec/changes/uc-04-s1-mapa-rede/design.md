## Context

Ver `proposal.md` para a motivação e `specs/mapa-rede/spec.md` para o contrato observável. Esta change implementa o slice UC-04.S1 (fluxo básico + E1) do épico #2, sobre as specs do 1.º incremento (`estado-maquinas`), sem as alterar.

- Módulos (E5, Tabela 4): Aplicação Web; API de serviços; Gestão de máquinas e estado; Repositório de dados do sistema.
- Endpoints: `GET /api/machines` e `GET /api/machines?estado=online|alerta|offline`, conforme `docs/api/openapi.yaml` (acrescenta `latitude` e `longitude` à resposta; não cria endpoints novos).
- ADR aplicáveis: ADR-002 (estratégia de teste), ADR-003 (contrato da API), ADR-004 (estado derivado na consulta), ADR-006 (repositórios de dados) e ADR-007 (novo: mapa com Leaflet e OpenStreetMap, por ser um serviço externo).

## Goals / Non-Goals

**Goals:**
- Mostrar todas as máquinas com coordenadas no mapa, com a cor do estado (CT-04.1, BR-02), em 3 segundos ou menos (RNF-02).
- Selecionar uma máquina no mapa, ver o resumo e abrir o estado completo (passos 4 e 5 do fluxo básico).
- Mostrar a lista de máquinas com filtro de estado quando o serviço de mapas está indisponível (CT-04.2, RNF-06).

**Non-Goals:**
- Pesquisa por morada ou máquina (A1) e filtro por estado sobre o mapa (A2): ficam para um slice seguinte.
- Criação e tratamento de alertas (UC-05, épico #3).
- Pedir coordenadas no registo de máquinas (UC-01).

## Decisions

- **Coordenadas:** colunas `latitude` e `longitude` na tabela `machines` (Repositório de dados do sistema, ADR-006). Máquinas sem coordenadas não aparecem no mapa, mas aparecem na lista de contingência.
- **Estado «Com alerta»:** o estado continua a ser calculado na consulta (ADR-004), agora com os alertas ativos (estado diferente de «Tratado») lidos da tabela `machine_alerts`. Offline tem prioridade sobre Com alerta. Neste incremento a tabela só é lida; os alertas de teste vêm do seed e a sua criação fica para UC-05.
- **Mapa:** Leaflet com mosaicos do OpenStreetMap (ADR-007). Cada máquina é um `circleMarker` com a cor do estado e os atributos `data-testid="map-marker"`, `data-machine-id` e `data-estado`. Na primeira apresentação, o mapa enquadra todas as máquinas.
- **Contingência (E1):** três falhas seguidas de mosaicos fazem a Aplicação Web esconder o mapa e mostrar a lista de máquinas, com filtro de estado servido por `GET /api/machines?estado=`.
- **Dados de teste:** o seed (`dbReset`) cria a rede de 20 máquinas em Aveiro do CT-04.1: 13 Online, 4 Com alerta e 3 Offline.

## Risks / Trade-offs

- [Dependência de um serviço externo de mosaicos] → Modo de contingência (lista) e, nos testes, mosaicos substituídos por respostas locais.
- [A política de uso do OpenStreetMap não serve para produção] → Registado no ADR-007; em produção, fornecedor de mosaicos contratado ou próprio.
- [Com muitas máquinas (RNF-10, 1000) o mapa pode ficar lento] → Agrupar pontos (clustering) num slice futuro, se as medições o mostrarem.
