# E4b — SRS (cópia de trabalho em Markdown)

Projeto: DPVending — God's Eye · Grupo: Luís Oliveira [125016], Tomás Cardoso [125050], Margarida Teixeira [126011], Jéssica Zheng [126541]

Esta é a cópia em Markdown da SRS usada pelo agente de IA (OpenSpec). Contém as secções necessárias aos 1.º e 2.º incrementos (épicos #1 e #2). A versão completa e oficial do documento está em `assets/E4b-SRS/`. Quando a SRS muda, as duas versões são atualizadas no mesmo commit.

## 3.3 Roadmap indicativo (épicos dos incrementos)

| Épico | Casos de utilização | Slices |
| --- | --- | --- |
| #1 Representação digital de uma máquina individual | UC-01 Registar máquina e ativar gémeo digital; UC-02 Consultar estado de uma máquina; UC-03 Consultar stock e validades por lote | UC-01.S1, UC-02.S1, UC-03.S1, UC-03.S2 |
| #2 Apresentação digital da rede de máquinas | UC-04 Visualizar mapa de rede das máquinas | UC-04.S1 |

Épicos seguintes (fora dos incrementos): #3 Alertas e notificações (UC-05, UC-06), #4 Gestão de rotas (UC-07 a UC-09), #5 Interligação entre parceiros (UC-10, UC-11), #6 Histórico (UC-12), #7 Algoritmos de previsão (UC-13), #8 Interface do cliente (UC-14 a UC-17), #9 Administração e segurança (UC-18 a UC-20), #10 Gestão da oferta alimentar e conformidade (UC-21 a UC-24).

## 3.4 Especificação das interações

### UC-01 — Registar máquina e ativar gémeo digital

- **Ator primário:** Administrador do sistema. **Atores de suporte:** Sistema de IoT da máquina.
- **Objetivo:** registar a máquina contratada no sistema e associar informação dos sensores de IoT de modo a permitir a monitorização.
- **Pré-condições:** a máquina tem sensores de IoT integrados com ligação à Internet; já existe um perfil de administrador e um perfil associado ao cliente.
- **Pós-condições:** a máquina fica registada com dados associados à localização; o sistema passa a receber dados em tempo real da máquina.
- **Fluxo básico:**
  1. O administrador regista a ativação da máquina.
  2. O administrador associa informações como a localização, modelo e a entidade que a contratou.
  3. O sistema conecta-se à máquina e associa os sensores de IoT à máquina.
  4. O sistema cria a representação da máquina.
- **Fluxos alternativos:** A1 Alterar dados de uma máquina já registada (regressa ao passo 2). A2 Registar várias máquinas seguidas (regressa ao passo 1).
- **Fluxos de exceção:** E1 Dados em falta ou máquina repetida: o sistema indica o problema e regressa ao passo 2. E2 Máquina sem ligação: no passo 3, se o sistema não consegue ligar-se à máquina, mostra uma mensagem de erro e deixa tentar de novo; termina sem a máquina ativada.
- **BR:** BR-01. **RNF:** RNF-01, RNF-07. **Slices:** UC-01.S1.

### UC-02 — Consultar estado de uma máquina

- **Ator primário:** Gestor de operações. **Atores de suporte:** Sistema de IoT da máquina.
- **Objetivo:** verificar o correto funcionamento da máquina.
- **Fluxo básico:**
  1. O sistema obtém o estado da máquina.
  2. O sistema emite um alerta em caso de desconformidade no funcionamento.
  3. O gestor verifica os alertas.
  4. Em caso de anormalidade de funcionamento, o gestor age em conformidade.
- **Fluxos alternativos:** A1 Escolher a máquina pelo mapa ou pela pesquisa (antes do passo 1). A2 Ver o detalhe de um alerta (ver UC-05).
- **Fluxos de exceção:** E1 Máquina offline: o sistema mostra o estado «Offline» e os últimos dados recebidos, com a hora. E2 Falha ao carregar os dados: mensagem de erro e nova tentativa.
- **BR:** BR-02, BR-03, BR-06. **RNF:** RNF-01, RNF-02, RNF-06. **Slices:** UC-02.S1.

### UC-03 — Consultar stock e validades por lote

- **Ator primário:** Gestor de operações. **Atores de suporte:** Sistema de IoT da máquina.
- **Objetivo:** consultar o stock, o tipo de produto e a validade por lote de cada máquina.
- **Fluxo básico:**
  1. O gestor seleciona uma máquina (a partir da lista ou do mapa).
  2. O sistema apresenta o stock por produto: quantidade atual, quantidade máxima e lotes presentes.
  3. O sistema apresenta, para cada lote, a data de validade e os dias que faltam.
  4. O sistema destaca os produtos abaixo do stock mínimo e os lotes perto do fim da validade ou já expirados.
- **Fluxos alternativos:** A1 Filtrar produtos por estado (stock baixo, perto da validade, expirados). A2 Pesquisar produto pelo nome.
- **Fluxos de exceção:** E1 Máquina offline: mostra o último stock conhecido, com a hora da última atualização (BR-03). E2 Sem dados de stock: mensagem a explicar.
- **BR:** BR-03, BR-04, BR-05. **RNF:** RNF-02, RNF-06. **Slices:** UC-03.S1, UC-03.S2.

### UC-04 — Visualizar mapa de rede das máquinas

- **Ator primário:** Gestor de operações.
- **Objetivo:** o gestor vê a localização e o estado de todas as máquinas da rede e identifica as que precisam de mais «atenção».
- **Fluxo básico:**
  1. O gestor abre o mapa da rede.
  2. O sistema mostra todas as máquinas no mapa, com cor conforme o estado (online, com alerta ou offline).
  3. O gestor filtra por estado ou pesquisa uma máquina ou morada.
  4. O gestor seleciona uma máquina e vê um resumo.
  5. O gestor abre o estado completo da máquina (UC-02).
- **Fluxos alternativos:** A1 Pesquisar por morada ou máquina. A2 Filtrar por estado.
- **Fluxos de exceção:** E1 Mapa indisponível (o sistema mostra a lista de máquinas).
- **BR:** BR-02, BR-03. **RNF:** RNF-02, RNF-06. **Slices:** UC-04.S1 (FB + E1).

## 3.5 Slices dos casos de utilização

| Slice | UC | Fluxos cobertos | Valor entregue | Estado | Épico |
| --- | --- | --- | --- | --- | --- |
| UC-01.S1 | UC-01 | Fluxo básico | Máquina registada e gémeo digital criado após associação dos sensores IoT | Implemented | 1 |
| UC-02.S1 | UC-02 | Fluxo básico | Consulta do estado operacional da máquina e apresentação dos dados recebidos | Implemented | 1 |
| UC-03.S1 | UC-03 | Fluxo básico | Consulta do stock por produto, quantidades e lotes existentes na máquina | Implemented | 1 |
| UC-03.S2 | UC-03 | FB + A1 + A2 + E1 | Consulta filtrada e pesquisa de produtos, incluindo o último stock conhecido quando a máquina está offline (BR-03) | Implemented | 1 |
| UC-04.S1 | UC-04 | Fluxo básico + E1 | Visualização da localização e do estado de todas as máquinas da rede no mapa, com lista de contingência quando o mapa está indisponível | Implemented | 2 |

## 3.6 Casos de teste (critérios de aceitação)

| ID | Slice | DADO (contexto) | QUANDO (ação) | ENTÃO (resultado observável) | BR / RNF |
| --- | --- | --- | --- | --- | --- |
| CT-01.1 | UC-01.S1 | Máquina de vending com ligação à Internet e sensores IoT instalados | Regista o identificador do sensor e associa a localização, modelo e cliente | A máquina é guardada e o gémeo digital começa a receber dados em tempo real (primeiros dados no máximo 1 minuto depois do registo) | BR-01, RNF-01 |
| CT-01.2 | UC-01.S1 | Máquina de vending sem ligação à Internet e sensores IoT instalados | Tenta registar e ativar a máquina | O sistema apresenta uma mensagem de erro («Falha de ligação ao sensor») e interrompe o registo | RNF-07 |
| CT-02.1 | UC-02.S1 | Máquina registada, online e com sensores a enviar dados em tempo real | Seleciona a máquina para consultar os dados | O sistema indica o estado «Online», a temperatura atual e os dados de funcionamento | BR-02, RNF-01 |
| CT-02.2 | UC-02.S1 | Máquina sem transmissão de dados há mais de 15 minutos | Seleciona a máquina no mapa | O sistema indica o estado «Offline» e apresenta a data do último dado recebido | BR-03, RNF-06 |
| CT-03.1 | UC-03.S1 | Máquina com 10 unidades de «Leite com Chocolate» registadas e lotes válidos | O gestor consulta o stock e validades da máquina | Apresenta a lista de produtos, quantidades, capacidade máxima e dias restantes para o fim da validade de cada lote | BR-04, RNF-02 |
| CT-03.2 | UC-03.S2 | Máquina com lote de produto com data de validade expirada há 1 dia | O gestor consulta a listagem de stock por lote | O lote aparece destacado a vermelho com a etiqueta «Expirado» e aviso de remoção obrigatória | BR-05 |
| CT-04.1 | UC-04.S1 | Rede com 20 máquinas ativas em Aveiro | Abre a vista geral do mapa de rede | O mapa renderiza todos os pontos com cores associadas ao estado (verde = «Online», amarelo = «Alerta», cinzento = «Offline») | BR-02, RNF-02 |
| CT-04.2 | UC-04.S1 | Ligação ao serviço de mapas indisponível | Abre o separador de visualização da rede | O sistema aciona o modo de contingência e mostra a lista de máquinas com filtro de estado | RNF-06 |

## 3.7 Correspondência com o OpenSpec e rastreabilidade

| UC | Slice | Casos de teste | BR / RNF | Change OpenSpec | Estado do slice |
| --- | --- | --- | --- | --- | --- |
| UC-01 | UC-01.S1 | CT-01.1, CT-01.2 | BR-01, RNF-01, RNF-07 | uc-01-s1-registar-maquina (arquivada) | Implemented |
| UC-02 | UC-02.S1 | CT-02.1, CT-02.2 | BR-02, BR-03, RNF-01, RNF-06 | uc-02-s1-consultar-estado (arquivada) | Implemented |
| UC-03 | UC-03.S1 | CT-03.1 | BR-04, RNF-02 | uc-03-s1-consultar-stock (arquivada) | Implemented |
| UC-03 | UC-03.S2 | CT-03.2 | BR-05 | uc-03-s2-filtrar-stock (arquivada) | Implemented |
| UC-04 | UC-04.S1 | CT-04.1, CT-04.2 | BR-02, RNF-02, RNF-06 | uc-04-s1-mapa-rede | Implemented |

## 4.1 Regras do negócio

| ID | Descrição | UC |
| --- | --- | --- |
| BR-01 | Uma máquina só passa a ser monitorizada depois de estar registada no sistema e de ter os sensores IoT associados. | UC-01, UC-02 |
| BR-02 | Uma máquina está sempre num de três estados: «Online» (a enviar dados), «Com alerta» (tem pelo menos um alerta ativo) ou «Offline» (sem ligação). | UC-02, UC-04, UC-14 |
| BR-03 | Uma máquina passa a «Offline» quando está mais de 15 minutos sem enviar dados. Enquanto estiver offline, o sistema mostra os últimos dados recebidos com a hora da última atualização. | UC-02, UC-03, UC-04, UC-05 |
| BR-04 | Um produto está em «Stock baixo» quando as unidades ficam abaixo do stock mínimo definido para ele nessa máquina, e «Esgotado» quando chegam a zero. | UC-03, UC-05, UC-06 |
| BR-05 | Um lote está «Perto da validade» quando a validade acaba dentro do número de dias definido nos parâmetros de alerta (por defeito, 7 dias) e «Expirado» quando a data já passou. Produtos expirados têm de ser retirados da máquina. | UC-03, UC-05, UC-06, UC-23 |
| BR-06 | Cada máquina tem um intervalo de temperatura aceitável. Se a temperatura sair desse intervalo, o sistema cria um alerta de prioridade alta. | UC-02, UC-05, UC-06 |
| BR-07 | Os alertas têm prioridade «Alta», «Média» ou «Baixa» e passam pelos estados «Por tratar», «Em análise» e «Tratado». | UC-05 |

(BR-08 a BR-19 dizem respeito a épicos fora dos incrementos; ver a SRS completa.)

## 4.2 Requisitos não funcionais relevantes

| ID | Categoria | Descrição | Métrica / critério de aceitação |
| --- | --- | --- | --- |
| RNF-01 | Eficiência de desempenho | Os dados enviados pelas máquinas têm de aparecer atualizados no sistema com pouco atraso. | No máximo 30 s entre a leitura do sensor e a atualização no ecrã. |
| RNF-02 | Eficiência de desempenho | As páginas principais (mapa, lista de máquinas e alertas) têm de carregar depressa com a rede toda. | Carregamento em 3 s ou menos. |
| RNF-06 | Fiabilidade | O sistema não pode mostrar dados antigos como se fossem atuais. | Dados de máquinas offline aparecem sempre com a hora da última atualização e o estado «Offline» (BR-03). |
| RNF-07 | Segurança | O acesso exige autenticação e respeita as permissões do perfil e a separação entre entidades. | Nenhum acesso a dados de outra entidade nos testes e toda a comunicação por HTTPS. |
| RNF-09 | Compatibilidade | A plataforma tem de funcionar nos browsers atuais. | Últimas duas versões de Chrome, Edge, Firefox e Safari. |
| RNF-10 | Eficiência de desempenho | O sistema tem de aguentar a expansão a nível nacional. | Pelo menos 1000 máquinas, sem os tempos do RNF-02 piorarem mais de 20%. |
| RNF-11 | Usabilidade | A interface está de acordo com o idioma do utilizador. | Todos os textos em idioma do sistema. |
