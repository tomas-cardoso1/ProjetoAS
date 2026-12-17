| **Projeto:**     | DPVending - God’s Eye                                                                                                                                                                                                                                                                                                                                                                                                                      |
|------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Grupo:**       | Luís Oliveira \[125016\], Tomás Cardoso \[125050\], Margarida Teixeira \[126011\] , Jéssica Zheng \[126541\]                                                                                                                                                                                                                                                                                                                               |
| **Data/versão:** | 2026/12/15, v1.1                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Sumário:**     | O God’s Eye é uma aplicação web para a DPVending monitorizar à distância as máquinas de vending (estado, stock e validades por lote) a partir de sensores IoT. Este documento define a arquitetura em camadas, as decisões estruturantes (ADR), a API REST que separa a interface da lógica do domínio e a integração com os sensores, e liga os slices do 1.º incremento (UC-01.S1, UC-02.S1, UC-03.S1 e UC-03.S2) e do 2.º incremento (UC-04.S1, UC-05.S1, UC-05.S2 e UC-06.S1) a endpoints e módulos.  |

**Controlo de versões**

*Atualizar sempre que o documento sofrer alterações relevantes. Versões 0.x são drafts; 1.0 marca a baseline aprovada.*

| **Data**   | **Autor(es)**                                        | **Descrição da alteração**                                                                                  |
|------------|------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|
| 2026/11/24 | Luís Oliveira, Tomás Cardoso, Margarida Teixeira, Jéssica Zheng | Definição da arquitetura e API de integração |
| 2026/11/26 |   Luís Oliveira, Tomás Cardoso, Margarida Teixeira, Jéssica Zheng |     Atualização da arquitetura e diagramas |
| 2026/12/15 | Luís Oliveira, Tomás Cardoso, Margarida Teixeira, Jéssica Zheng | v1.1: ADR-002 revisto (estratégia de teste com Playwright), ADR-007 (mapa da rede), endpoint GET /api/machines com coordenadas, módulo de Alertas e endpoints /api/alerts, mapeamento dos slices UC-04.S1, UC-05.S1, UC-05.S2 e UC-06.S1; CR-01 (Offline passa a mais de 10 minutos sem dados, BR-03 e ADR-004) |

# Introdução

## Sumário executivo

Este relatório apresenta as principais decisões relativamente ao plano técnico para a construção do sistema GOD’S EYE.
O sistema terá uma aplicação web para gestão e monitorização das máquinas de vending da DPVending, incluindo a consulta do estado das máquinas, do stock e das validades. A integração com os sensores IoT está prevista através de um broker MQTT, e os dados serão organizados em repositórios separados por responsabilidade.
Os módulos de frontend integrarão com a lógica aplicacional através de uma interface de serviços (API REST), apresentada na secção 3 (ver ADR-001 e ADR-003).


## Como é que utilizamos os recursos de AI

O grupo utilizou o Claude como apoio à análise do repositório e à preparação deste relatório. A ferramenta ajudou a organizar a informação da Visão (E2), da SRS (E4) e dos artefactos OpenSpec relativos aos quatro slices do 1º incremento. As propostas foram revistas pelo grupo e comparadas com as regras de negócio, os requisitos não funcionais e os casos de teste da SRS. As decisões finais de arquitetura e o conteúdo deste relatório são da responsabilidade do grupo.
O grupo utilizou o OpenSpec para organizar o trabalho segundo a abordagem spec-driven. As skills do OpenSpec (explore, update-change, apply-change, verify-change, sync-specs e archive-change) estão em .agents/skills, e cada slice do 1º incremento tem uma change com ficheiros de proposta, desenho, especificação e tarefas. 
Na preparação das changes, o grupo reviu os ficheiros design.md e as tarefas tendo em conta as BR, os RNF e os CT da SRS. As tarefas de teste especificam os valores e os resultados esperados definidos nos CT. Os testes a implementar deverão usar esses valores e verificar esses resultados, conforme previsto no ADR-002.


# Arquitetura do sistema

## Objetivos gerais


- Os gestores de operações devem poder consultar, através de uma aplicação web, o estado, o stock e as validades das máquinas de vending da DPVending.

- O sistema deve receber dados dos sensores IoT instalados nas máquinas para apoiar essa consulta. A disponibilidade e a atualidade dos dados dependem da ligação das máquinas à Internet e da integração com os sensores.

- A aplicação deve apresentar a hora da última atualização dos dados, para que os utilizadores consigam distinguir informação recente de informação desatualizada.

- Os técnicos de reposição e manutenção devem poder consultar as tarefas e as intervenções planeadas através da aplicação, respeitando as permissões associadas ao seu perfil.

- A arquitetura deve permitir testar a aplicação web automaticamente com Playwright.

- Uma máquina só é monitorizada depois de registada e com sensores associados (BR-01); se não houver ligação, o registo falha e não fica nenhum estado parcial.

- Os dados têm de aparecer em até 30 segundos (RNF-01) e as páginas principais carregar em até 3 segundos (RNF-02). Sem dados há mais de 10 minutos (CR-01), a máquina passa a Offline (BR-03) e a interface mostra os últimos dados com a hora (RNF-06).

- O sistema deve suportar pelo menos 1000 máquinas sem que os tempos de carregamento aumentem mais de 20% (RNF-10) e funcionar nas duas versões mais recentes de Chrome, Edge, Firefox e Safari (RNF-09).

- O acesso exige autenticação e respeita os perfis (RNF-07).

- Os sensores enviam as leituras para um broker de mensagens (MQTT, ADR-005), que desacopla os sensores do sistema; o formato e a frequência das mensagens ainda não estão definidos e dependem dos equipamentos.

## Requisitos com impacto na arquitetura

*Tabela 1: Resumo dos requisitos não funcionais com impacto na arquitetura.*

| **Requisitos** | **Descrição**                                                                                                                                                                                   |
|----------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| RNF-01         | Os dados recebidos das máquinas devem aparecer no sistema em até 30 segundos.                                                                                                                   |
| RNF-02         | As páginas principais, incluindo o mapa, a lista de máquinas e os alertas, devem carregar em até 3 segundos.                                                                                    |
| RNF-04         | As funções destinadas aos técnicos devem poder ser utilizadas num telemóvel, sem necessidade de ampliar o ecrã.                                                                                 |
| RNF-05         | A plataforma deve estar disponível fora do horário de funcionamento da empresa.                                                                                                                 |
| RNF-06         | Quando uma máquina estiver offline, o sistema deve indicar esse estado e a hora da última atualização, em vez de apresentar os últimos dados como atuais.                                       |
| RNF-07         | O acesso deve exigir autenticação, respeitar as permissões dos perfis e impedir o acesso de um cliente aos dados de outra entidade.                                                             |
| RNF-09         | A aplicação deve funcionar nas duas versões mais recentes de Chrome, Edge, Firefox e Safari.                                                                                                    |
| RNF-10         | O sistema deve suportar pelo menos 1000 máquinas sem que os tempos de carregamento definidos no RNF-02 aumentem mais de 20%.                                                                    |
| RNF-11         | A interface deve apresentar os textos no idioma do utilizador. Isto pode exigir que os textos da interface sejam organizados de forma a suportar a tradução.                                    |
| RNF-12         | A informação partilhada deve poder ser integrada nos sistemas dos parceiros segundo a norma EVA-DTS; a SRS define como objetivo que 95% dos pedidos estejam disponíveis em até 5 minutos.       |

## Vista geral da arquitetura

<img src="../../assets/Diagramas/packageDiagram.png" style="width:6.2in;height:5.9in" />

*Figura 1: Vista lógica da arquitetura (diagrama de pacotes), feita no 1.º incremento. A cinzento: módulos que ainda não estavam implementados (os Alertas entraram no 2.º incremento).*

A articulação entre os módulos decorre da seguinte forma:
A Aplicação Web (camada de interface) comunica apenas com a API de serviços, que expõe os casos de uso aos módulos do domínio.

- **Gestão de máquinas e estado:** regista máquinas, associa sensores, cria o gémeo digital e calcula o estado (Online, Com alerta, Offline) a partir da última leitura. Consulta o Repositório de dados dos clientes para validar o cliente associado e o Repositório de dados do sistema para guardar e consultar máquinas, associações a sensores e leituras.

- **Gestão de stock e validades:** consulta no Repositório de dados do sistema o stock por produto e lote e aplica os estados de stock (BR-04) e de validade (BR-05), os filtros e a pesquisa por nome.

- **Integração com sensores IoT:** recebe as leituras encaminhadas pelo Broker MQTT, valida-as, associa-as à máquina correspondente e guarda-as, com a hora de origem, no Repositório de dados do sistema; é a única fronteira entre o sistema e os sensores.

- **Broker MQTT:** recebe as mensagens publicadas pelos sensores e disponibiliza-as ao módulo de Integração com sensores IoT. Desacopla os sensores dos restantes módulos; o formato e a frequência das mensagens dependem dos equipamentos e ainda têm de ser confirmados.
- **Repositório de dados dos clientes:** guarda os dados necessários para validar o cliente associado a uma máquina.
- **Repositório de dados do sistema:** guarda os dados das máquinas, as associações a sensores, as leituras, os produtos, o stock  e os lotes.
- **Repositório de dados dos parceiros:** destina-se aos dados necessários à integração com parceiros, prevista para um incremento futuro.

Entram no 1.º incremento a Aplicação Web, a API de serviços, a Gestão de máquinas e estado, a Gestão de stock e validades, a Integração com sensores IoT, o Broker MQTT, o Repositório de dados dos clientes e o Repositório de dados do sistema. No 2.º incremento entram o mapa da rede (UC-04.S1) e o módulo de Alertas (épico #3: UC-05.S1, UC-05.S2 e UC-06.S1), que na Figura 1 ainda aparece a cinzento: compara cada leitura recebida com os parâmetros de alerta da máquina, cria os alertas e regista o seu tratamento, e a classificação «Com alerta» passa a ler os alertas ativos (ADR-004). Ficam para incrementos futuros a Integração com parceiros e o respetivo Repositório de dados dos parceiros.

## Integração de sistemas e dispositivos

O God’s Eye deverá receber dados dos sensores IoT associados às máquinas de vending. Esses dados poderão incluir o estado operacional, a temperatura, o stock e as validades por lote, desde que os sensores e os sistemas de cada máquina disponibilizem essa informação.

A integração será feita através do módulo de integração IoT representado na vista da arquitetura. Quando receber dados, o sistema deverá associá-los à máquina correspondente e guardar a hora da leitura, para que os utilizadores possam distinguir dados recentes de dados desatualizados. Se uma máquina deixar de enviar dados, o sistema deverá apresentar a última leitura recebida com a respetiva hora e indicar que a máquina está offline, conforme definido na SRS.

Os sensores publicam as leituras num broker de mensagens MQTT (ADR-005), e o módulo de Integração com sensores IoT subscreve-as. O formato das mensagens, a frequência de envio e o processo de instalação e identificação dos sensores ainda não estão definidos: dependem das capacidades dos equipamentos e têm de ser confirmados antes da implementação, incluindo se os sensores suportam MQTT. Por isso este desenho não assume que os sensores já fornecem todos os dados necessários.

A partilha de necessidades de reposição com fornecedores e transportadoras está prevista para um incremento posterior. O formato dos dados e a forma de comunicação com cada parceiro terão de ser definidos com base nos sistemas e acordos disponíveis.

Os diagramas seguintes mostram as duas interações do 1.º incremento com os sensores. A mensagem de leitura é provisória: contém os dados que a SRS precisa (identificação do sensor, hora da leitura, temperatura, estado operacional, stock e lotes) e será ajustada quando o protocolo ficar definido.


<img src="../../assets/Diagramas/sequenceDiagram.png" style="width:6.45in;height:4.4in" alt="Diagrama de sequência do registo de máquina" />

*Figura 2: Diagrama de sequência do registo de uma máquina (UC-01.S1).*

No registo, a máquina só é guardada e o gémeo digital só é criado depois de a ligação ser verificada e o sensor ser associado (BR-01). Sem ligação, o fluxo termina com a mensagem «Falha de ligação ao sensor» e nada é guardado (CT-01.2).

<img src="../../assets/Diagramas/sequenceDiagram2.png" style="width:6.45in;height:4.4in" alt="Diagrama de sequência da receção de leituras e consulta" />

*Figura 3: Diagrama de sequência da receção de leituras IoT e da consulta do estado e do stock (UC-02.S1, UC-03.S1 e UC-03.S2).*

Cada leitura chega ao sistema através do broker e é guardada com a hora de origem. O estado (Online, Com alerta, Offline) não é guardado: calcula-se na consulta, a partir da hora da última leitura e dos alertas ativos, com prioridade para Offline (mais de 10 minutos sem dados, BR-03 alterada pelo CR-01). Em Offline, a API devolve os últimos dados com a hora da última atualização, assinalados como não atuais (RNF-06).

## Decisões de arquitetura (ADR)

*Tabela 2: Decisões de arquitetura.*

| **ADR** | **Decisão**                                                                                                                                                                                                                                                | **Alternativas consideradas**                                                                                                                                                         | **Consequências**                                                                                                                                                                                     |
|---------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| ADR-001 | Frontend: React + TypeScript (Vite). Backend: Node.js + TypeScript (Fastify), API REST. Base de dados: PostgreSQL. Testes E2E: Playwright.                                                                                                                 | Next.js full-stack (chamadas diretas, sem API separada): afastado porque a API deve servir outros frontends e parceiros. Java/Spring Boot com páginas no servidor. SQLite ou MongoDB. | Uma só linguagem nas duas camadas e Playwright nativo em TypeScript. PostgreSQL trata bem consultas por lote e validade e a escala de 1000 máquinas. Custa manter dois projetos (frontend e backend). |
| ADR-002 | Estratégia de teste (revista na Iteração 5): dois níveis, ambos em Playwright — testes à API (fixture request) para regras de negócio e valores de fronteira, e testes de ponta a ponta pela interface para o fluxo principal de cada slice. ID do CT no título de cada teste; webServer no playwright.config; seed reposto antes de cada execução; pipeline GitHub Actions em cada pull request e integração no main. | Manter Vitest + Supertest para as regras de negócio. Só testes E2E. Testes manuais. | Cada CT tem pelo menos um teste Playwright e cada slice um teste E2E; o pipeline protege os dois incrementos de regressões. Exige PostgreSQL e broker MQTT no pipeline (docker compose) e testes com dados próprios para correrem em paralelo. |
| ADR-003 | API REST em JSON com contrato OpenAPI em docs/api/openapi.yaml. Não há endpoints fora do contrato.                                                                                                                                                         | GraphQL. RPC. Chamadas diretas da interface à lógica.                                                                                                                                 | Vários frontends e parceiros reutilizam a mesma API; o contrato serve de base aos testes de API. Exige manter o contrato atualizado.                                                                  |
| ADR-004 | O estado da máquina é calculado na consulta: Offline se passaram mais de 10 minutos desde a última leitura (CR-01) (prioridade sobre Com alerta); cada leitura guarda a hora de origem.                                                                            | Guardar o estado e atualizá-lo por tarefa periódica.                                                                                                                                  | Evita mostrar um estado desatualizado e cumpre RNF-06. Cada consulta faz um pequeno cálculo, atenuado por índice na última leitura da máquina.                                                        |
| ADR-005 | Os sensores publicam as leituras num broker MQTT; o módulo de Integração com sensores IoT subscreve os tópicos. O simulador do 1.º incremento publica no mesmo broker.                                                                                         | Envio direto por HTTP para a API; fila AMQP ou Kafka; consulta periódica aos sensores.                                                                                                  | Desacopla sensores e aplicação, mas acrescenta um componente a operar e exige confirmar suporte MQTT e autenticação nos sensores reais.                                                           |
| ADR-006 | Separar logicamente os dados dos clientes, do sistema e dos parceiros. No 1.º incremento usam-se os repositórios de clientes e do sistema; o de parceiros fica para o futuro. A localização física ainda está por definir.                                  | Um único repositório; repositórios lógicos separados por responsabilidade.                                                                                                               | Clarifica responsabilidades e acessos, com maior complexidade de configuração e manutenção. Não implica, por si só, servidores ou tecnologias distintos.                                        |
| ADR-007 | Mapa da rede (UC-04) na Aplicação Web com a biblioteca Leaflet e mosaicos do OpenStreetMap; coordenadas guardadas no Repositório de dados do sistema. Se o serviço de mapas falhar, a Aplicação Web passa ao modo de contingência (lista de máquinas com filtro de estado). | Google Maps ou Mapbox (chave de API e custos); desenhar o mapa só com SVG, sem mosaicos. | Sem custos nem chaves de API; dependência de um serviço externo, tratada pelo modo de contingência (CT-04.2). Em produção, a política de uso do OpenStreetMap obriga a um fornecedor de mosaicos próprio ou contratado. |

## Alinhamento com processo (OpenSpec)

O desenho chega ao agente pelo `openspec/config.yaml`, que injeta em cada artefacto (proposal, specs, design e tasks) o contexto de arquitetura e as regras de desenho. O excerto abaixo resume as entradas relevantes do ficheiro atual:

```yaml
context: |
  Escrever todos os artefactos em português de Portugal.
  Projeto: God's Eye (DPVending), monitorização de máquinas de vending a partir de sensores IoT.
  Requisitos: SRS em docs/srs/E4b-SRS.md (cópia em Markdown do E4b; BR, RNF e casos de teste CT-nn.k); as specs têm origem na SRS.
  Pedidos de alteração (change requests): docs/cr/CR-nn.md.
  Atores: Administrador do sistema, Gestor de operações, Técnico de reposição e manutenção.
  Arquitetura: docs/design/E5-Desenho.md. Camadas: Interface, Lógica do domínio, Infraestrutura.
  Módulos: Aplicação Web, API de serviços, Gestão de máquinas e estado, Gestão de stock e validades,
  Integração com sensores IoT, Broker MQTT, Alertas, Repositório de dados dos clientes e Repositório de dados do sistema;
  futuros: Integração com parceiros e Repositório de dados dos parceiros.
  Decisões: docs/adr/ (ADR-001 stack; ADR-002 estratégia de teste; ADR-004 estado derivado; ADR-005 broker MQTT; ADR-006 separação lógica dos repositórios; ADR-007 mapa da rede).
  Contrato da API: docs/api/openapi.yaml. Não criar endpoints fora do contrato.
  Integração IoT através de MQTT (ADR-005); o simulador do 1.º incremento publica no broker.
  Leituras IoT não são recebidas pela API REST. Os repositórios são separados logicamente (ADR-006);
  tecnologia e localização física ainda por confirmar.
```

rules:

design:

\- Indicar os módulos (E5 2.3) e os endpoints afetados.

\- Referir os ADR aplicáveis; um desvio à arquitetura exige um ADR novo.

tasks:

\- Cada scenario tem uma tarefa de teste.

\- O nome de cada teste começa pelo ID do caso de teste (CT-nn.k).

\- Os testes do slice passam antes do arquivo.

No E5 fica o que vale para todo o produto: vista lógica, ADR, contrato da API e mapeamento slice → módulos. No \`design.md\` de cada change fica o fluxo e as decisões locais do slice (ordem dos passos, regras aplicadas, riscos), que referem os módulos e os endpoints da Tabela 4 sem os redefinir. As specs descrevem apenas comportamento observável, com origem na SRS (BR, RNF e CT); o que pode mudar sem alterar o comportamento visível (módulos, endpoints, tecnologia) pertence ao desenho. Uma decisão que contrarie um ADR exige um ADR novo.

# Interface de serviços

A interface de serviços é uma API REST em JSON que separa a Aplicação Web da lógica do domínio (ADR-003). Serve este frontend e pode servir outros e, mais tarde, parceiros. O contrato completo está em docs/api/openapi.yaml; a Tabela 3 resume os endpoints do 1.º e do 2.º incrementos.

## API de serviços

*Tabela 3: Contrato da API de serviços de acesso ao backend.*

| **Coleção (recurso)** | **Ponto de acesso (method + *path*)**                                             | **Funcionalidade/mensagem**                                                                                                                                                     |
|-----------------------|-----------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| machines              | POST /api/machines                                                                | Registar uma máquina, associar o sensor e criar o gémeo digital. 201 em caso de sucesso; 502 «Falha de ligação ao sensor» sem ligação. |
| machines              | GET /api/machines                                                                 | Listar as máquinas com estado, hora da última atualização e coordenadas (latitude, longitude) para o mapa e a lista de contingência; filtro opcional ?estado=online\|alerta\|offline. |
| machines              | GET /api/machines/{id}                                                            | Estado de uma máquina: classificação, temperatura, dados operacionais e hora da última leitura.                                                                                 |
| alerts                | GET /api/alerts                                                                   | Listar os alertas (máquina, prioridade, estado, motivo e leitura que os gerou), mais recentes primeiro; usado para notificar o gestor na plataforma. |
| alerts                | GET /api/alerts/{id}; PATCH /api/alerts/{id}                                       | Detalhe do alerta (estado atual da máquina, situação já normalizada, histórico) e tratamento: «Em análise» ou «Tratado» com a ação tomada (BR-08). |
| sensor-reading-errors | GET /api/sensor-reading-errors?sensorId=                                          | Leituras de sensores rejeitadas por estarem incompletas ou corrompidas, com o motivo (UC-05 E1, RNF-06). |
| machines              | GET /api/machines/{id}/alert-parameters; PUT /api/machines/{id}/alert-parameters   | Parâmetros de alerta da máquina (intervalo de temperatura, stock mínimo, dias para o fim da validade), com os valores por defeito e validação («Valor de parâmetro inválido»). |
| stock                 | GET /api/machines/{id}/stock                                                      | Stock por produto (unidades, capacidade, mínimo, estado) com os lotes (validade e dias restantes).                                                                              |
| stock                 | GET /api/machines/{id}/stock?filtro=stock-baixo\|perto-validade\|expirado&q=leite | Filtrar por estado e pesquisar por nome do produto; os dois combinam-se. Com a máquina Offline devolve o último stock conhecido e a hora da última atualização.                 |
| history               | GET /api/machines/{id}/history?de=&ate=&tipo=produtos\|alertas\|intervencoes      | Histórico da máquina num período (por defeito os últimos 7 dias, no máximo 90): temperatura ao longo do período com o intervalo aceitável, produtos que lá estiveram, alterações de stock, alertas e intervenções com a ação tomada (UC-12.S1, BR-08). |

 

## Mapeamento dos slices para a API e os módulos

*Tabela 4: Mapeamento slice → endpoint (se aplicável) → módulo.*

| **Slice**                               | **Endpoint(s) (se aplicável)**            | **Módulo(s)**                                                                                                  |
|-----------------------------------------|-------------------------------------------|----------------------------------------------------------------------------------------------------------------|
| UC-01.S1                                | POST /api/machines                        | Aplicação Web; API de serviços; Gestão de máquinas e estado; Repositório de dados dos clientes; Repositório de dados do sistema; Integração com sensores IoT; Broker MQTT |
| UC-02.S1                                | GET /api/machines; GET /api/machines/{id} | Aplicação Web; API de serviços; Gestão de máquinas e estado; Repositório de dados do sistema                   |
| UC-03.S1                                | GET /api/machines/{id}/stock              | Aplicação Web; API de serviços; Gestão de stock e validades; Repositório de dados do sistema                  |
| UC-03.S2                                | GET /api/machines/{id}/stock?filtro=&q=   | Aplicação Web; API de serviços; Gestão de stock e validades; Repositório de dados do sistema                  |
| UC-04.S1                                | GET /api/machines; GET /api/machines?estado= | Aplicação Web (mapa da rede, Leaflet + OpenStreetMap, ADR-007); API de serviços; Gestão de máquinas e estado; Repositório de dados do sistema |
| UC-05.S1                                | GET /api/alerts (leituras via MQTT, ADR-005) | Aplicação Web (notificação); API de serviços; Alertas; Integração com sensores IoT; Gestão de máquinas e estado; Repositório de dados do sistema |
| UC-05.S2                                | GET /api/alerts?prioridade=&estado=&maquinaId=; GET /api/alerts/{id}; PATCH /api/alerts/{id}; GET /api/sensor-reading-errors | Aplicação Web (secção Alertas); API de serviços; Alertas; Integração com sensores IoT (validação das leituras); Gestão de máquinas e estado; Repositório de dados do sistema |
| UC-06.S1                                | GET /api/machines/{id}/alert-parameters; PUT /api/machines/{id}/alert-parameters | Aplicação Web (secção Parâmetros de alerta); API de serviços; Alertas; Gestão de stock e validades; Repositório de dados do sistema |
| UC-12.S1                                | GET /api/machines/{id}/history?de=&ate=&tipo= | Aplicação Web (secção Histórico da máquina); API de serviços; Gestão de máquinas e estado; Gestão de stock e validades; Alertas; Repositório de dados do sistema |
