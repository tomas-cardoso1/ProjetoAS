# ADR-002 — Estratégia de teste

**Estado:** aceite (revisto na Iteração 5; substitui a versão do 1.º incremento)

## Contexto
A SRS define casos de teste (CT-nn.k) com valores de entrada e resultado esperado. A aplicação tem de ser testável com Playwright (RT-1) e, a partir da Iteração 5, cada change entra no ramo principal por pull request, com os testes dos dois incrementos a correr no pipeline. A cadeia de rastreabilidade é: caso de teste (SRS) → scenario (OpenSpec) → teste Playwright → resultado no pipeline.

A versão anterior deste ADR usava Vitest e Supertest para as regras de negócio. Esses testes não exercitam a API real (usam serviços simulados) nem correm com o Playwright, por isso não fecham a cadeia de rastreabilidade.

## Decisão
Dois níveis de teste, ambos em Playwright (`@playwright/test`, pasta `frontend/e2e`):

| Nível | Pasta e projeto Playwright | O que verifica |
| --- | --- | --- |
| Testes à API | `frontend/e2e/api/*.api.spec.ts`, projeto `api` (fixture `request`, `baseURL` da API) | Regras de negócio (BR) e valores de fronteira, contra a API REST real e a base de dados de teste |
| Ponta a ponta (E2E) | `frontend/e2e/*.spec.ts`, projeto `e2e` (navegador Chromium) | Fluxo principal de cada slice, pela interface |

- **Mínimo:** cada caso de teste da SRS tem pelo menos um teste Playwright e cada slice tem pelo menos um teste de ponta a ponta.
- **Convenção de nomes:** o título de cada teste começa pelo ID do caso de teste (ex.: `test('CT-04.1 Mapa com as 20 máquinas …')`); `npx playwright test --grep "CT-04"` corre os testes de um caso de utilização.
- **Seletores:** atributos `data-testid` estáveis.
- **Arranque da aplicação:** `webServer` no `playwright.config.ts` arranca a API (porta 3001) e a Aplicação Web (porta 5174).
- **Dados de teste:** o `globalSetup` aplica o esquema e repõe o seed conhecido (`dbReset`) antes de cada execução. Os testes correm em paralelo, por isso não repõem a base de dados antes de cada teste: cada teste usa dados próprios (identificadores, sensores e máquinas com o ID do CT) e não altera os dados do seed usados por outros.
- **Simuladores:** os sensores IoT são simulados pelo `SensorSimulator` (`backend/src/simulator.ts`), que publica no broker MQTT (ADR-005). O serviço externo de mapas é substituído nos testes por respostas locais (`page.route`), para o teste não depender da rede e para simular a indisponibilidade (CT-04.2).
- **Pipeline:** GitHub Actions (`.github/workflows/ci.yml`) em cada pull request e em cada integração no `main`: compilação do backend e do frontend (TypeScript em modo estrito), análise estática do frontend com o `oxlint`, PostgreSQL e Mosquitto com `docker compose`, testes Playwright dos dois incrementos, testes unitários Vitest e `openspec validate --all --strict`. O relatório HTML do Playwright fica guardado como artefacto da execução. Um pull request só é integrado com o pipeline a passar (proteção do ramo `main`).
- **Testes unitários:** os testes Vitest do backend (`backend/tests`) correm no pipeline como verificação rápida das funções de domínio, mas não contam para o mínimo por caso de teste.

## Alternativas consideradas
- Manter Vitest + Supertest para as regras de negócio: afastado, porque não testa a API real nem fica no mesmo relatório que os testes E2E.
- Só testes E2E pela interface: mais lentos e frágeis para valores de fronteira.
- Testes manuais antes de cada entrega.

## Consequências
Cada CT tem pelo menos um teste automático com os valores e o resultado esperado da SRS, e o pipeline protege os dois incrementos de regressões. O pipeline precisa de PostgreSQL e de um broker MQTT (docker compose) e demora mais do que só compilar. Os testes têm de usar dados próprios para poderem correr em paralelo.
