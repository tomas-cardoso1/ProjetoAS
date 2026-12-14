# ADR-007 — Mapa da rede com Leaflet e OpenStreetMap

**Estado:** aceite (Iteração 5, slice UC-04.S1)

## Contexto
UC-04 pede um mapa com a localização e o estado de todas as máquinas da rede (CT-04.1), carregado em 3 segundos ou menos (RNF-02), e um modo de contingência quando o serviço de mapas está indisponível (E1, CT-04.2). Até aqui a máquina só tinha uma localização em texto. Mostrar um mapa obriga a guardar coordenadas e a depender de um fornecedor de mosaicos (tiles), que é um serviço externo à arquitetura do E5.

## Decisão
- A Aplicação Web desenha o mapa com a biblioteca **Leaflet** e mosaicos do **OpenStreetMap**.
- Cada máquina guarda `latitude` e `longitude` (WGS84) no Repositório de dados do sistema (ADR-006); `GET /api/machines` devolve-as junto do estado (ADR-003, ADR-004).
- Cada máquina é um ponto com a cor do estado: verde = Online, amarelo = Com alerta, cinzento = Offline (BR-02).
- **Modo de contingência:** se os mosaicos falharem (3 falhas seguidas), a Aplicação Web esconde o mapa e mostra a lista de máquinas com filtro de estado, usando `GET /api/machines?estado=`.
- Nos testes, o serviço de mapas é substituído por respostas locais (`page.route`), como previsto no ADR-002.

## Alternativas consideradas
- Google Maps ou Mapbox: exigem chave de API e têm custos a partir de certo volume.
- Desenhar o mapa só em SVG, sem mosaicos: sem dependência externa, mas sem ruas nem referências para o gestor se orientar.

## Consequências
Não há custos nem chaves de API, e o mapa funciona em todos os navegadores do RNF-09. A Aplicação Web passa a depender de um serviço externo, tratado pelo modo de contingência. A política de uso dos mosaicos do OpenStreetMap não permite uso intensivo em produção: em produção será preciso um fornecedor de mosaicos contratado ou próprio. O registo de máquinas (UC-01) ainda não pede coordenadas; as máquinas sem coordenadas aparecem só na lista.
