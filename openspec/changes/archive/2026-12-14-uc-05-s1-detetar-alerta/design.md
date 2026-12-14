## Context

Ver `proposal.md` para a motivação e `specs/alertas/spec.md` para o contrato observável. Esta change implementa o slice UC-05.S1 (fluxo básico, passos 1 a 4) e assenta no UC-04.S1, que criou a tabela `machine_alerts` e o cálculo de «Com alerta» a partir dos alertas ativos.

- Módulos (E5, Tabela 4): Integração com sensores IoT; Alertas (passa a fazer parte do 2.º incremento); Gestão de máquinas e estado; API de serviços; Aplicação Web; Repositório de dados do sistema.
- Endpoint: `GET /api/alerts`, acrescentado a `docs/api/openapi.yaml`.
- ADR aplicáveis: ADR-002 (testes), ADR-003 (contrato da API), ADR-004 (estado derivado: «Com alerta» = há alertas ativos, Offline tem prioridade), ADR-005 (leituras via MQTT; não entram pela API REST), ADR-006 (Repositório de dados do sistema).

## Goals / Non-Goals

**Goals:**
- Criar um alerta «Alta» quando a temperatura sai do intervalo aceitável (BR-06, BR-07, CT-05.1).
- Notificar o gestor na plataforma em 30 segundos ou menos (RNF-01).

**Non-Goals:**
- Consultar o detalhe, filtrar e tratar alertas (UC-05.S2).
- Configurar os parâmetros por máquina (UC-06.S1); neste slice usa-se o intervalo por defeito de 2 °C a 8 °C.
- Alertas de stock e de validade.

## Decisions

- **Onde se avalia a leitura:** o `MachineRegistrationService` recebe as leituras do sensor (ADR-005); depois de guardar cada leitura chama `AlertService.evaluateReading`. Assim a avaliação fica no módulo de Alertas e a Integração IoT não conhece as regras.
- **Sem duplicados:** só se cria um alerta se a máquina não tiver já um alerta ativo (estado diferente de «Tratado») do mesmo tipo. Leituras altas seguidas não enchem a lista.
- **Limite:** 8 °C exatos não geram alerta; só valores acima do máximo ou abaixo do mínimo.
- **Notificação:** a Aplicação Web consulta `GET /api/alerts` a cada 5 segundos e mostra um aviso para cada alerta criado depois de a página abrir, com a prioridade, a máquina e o motivo, e um atalho para o estado da máquina. Não há notificações por email ou push neste incremento.
- **Dados guardados no alerta:** tipo, prioridade, estado, motivo, valor lido e hora da leitura (para o detalhe do UC-05.S2).

## Risks / Trade-offs

- [Consulta periódica em vez de notificação em tempo real] → Cumpre o RNF-01 (30 s) com pouco código; WebSockets ou Server-Sent Events ficam para mais tarde se a carga o justificar.
- [As leituras só são subscritas para sensores registados enquanto a API está a correr (comportamento herdado do UC-01.S1)] → Registado nas limitações do E6.
