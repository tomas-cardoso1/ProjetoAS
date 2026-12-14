# mapa-rede Specification

## Purpose
Define a visualização da rede de máquinas no mapa, com a cor de cada estado, e a lista de máquinas com filtro de estado quando o serviço de mapas está indisponível.

## Requirements

### Requirement: UC-04 Visualizar mapa de rede das máquinas
O sistema SHALL apresentar ao gestor de operações um mapa com a localização de todas as máquinas da rede, cada uma com a cor do seu estado: verde para «Online», amarelo para «Com alerta» e cinzento para «Offline» (BR-02, RNF-02). Quando o serviço de mapas está indisponível, o sistema SHALL mostrar a lista de máquinas com filtro de estado (RNF-06).

#### Scenario: CT-04.1 Mapa da rede com 20 máquinas
- **WHEN** o gestor abre a vista geral do mapa de rede, numa rede com 20 máquinas ativas em Aveiro
- **THEN** o mapa renderiza todos os pontos com cores associadas ao estado (verde = «Online», amarelo = «Alerta», cinzento = «Offline»), em 3 segundos ou menos

#### Scenario: CT-04.2 Mapa indisponível
- **WHEN** o gestor abre o separador de visualização da rede e a ligação ao serviço de mapas está indisponível
- **THEN** o sistema aciona o modo de contingência e mostra a lista de máquinas com filtro de estado
