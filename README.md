# Projeto de AS — God's Eye

**Versão:** v0.2.3 (2.º incremento e UC-12.S1) · Última atualização: 17/12/2026

## Elementos do grupo

- Luís Oliveira [125016]
- Tomás Cardoso [125050]
- Margarida Teixeira [126011]
- Jéssica Zheng [126541]

## Descrição

Projeto desenvolvido no âmbito da unidade curricular de Análise de Sistemas (AS). O God's Eye (DPVending) monitoriza uma rede de máquinas de vending a partir de sensores IoT: estado de cada máquina, stock e validades, mapa da rede e alertas.

## Incrementos entregues

| Incremento | Tag | Conteúdo |
|---|---|---|
| 1.º | v0.1 | Épico #1: UC-01.S1 registar máquina, UC-02.S1 consultar estado, UC-03.S1 e UC-03.S2 stock e validades |
| 2.º | v0.2 | Épico #2: UC-04.S1 mapa da rede. Épico #3: UC-05.S1 detetar alerta, UC-05.S2 tratar alertas, UC-06.S1 parâmetros de alerta. CR-01: máquina Offline ao fim de 10 minutos sem dados. Antecipado do épico #6: UC-12.S1 histórico de uma máquina |

## Organização do repositório

| Pasta | Conteúdo |
|---|---|
| `backend/` | API de serviços (Node.js, Fastify), integração IoT (MQTT), simulador de sensores e testes unitários (Vitest) |
| `frontend/` | Aplicação Web (React, Vite) e testes Playwright: `e2e/` (ponta a ponta) e `e2e/api/` (testes à API) |
| `docs/srs/` | SRS em Markdown (E4b), usada pelo agente |
| `docs/design/`, `docs/adr/`, `docs/api/` | E5 Desenho, decisões de arquitetura (ADR-001 a ADR-007) e contrato OpenAPI |
| `docs/cr/` | Pedidos de alteração (CR-01) |
| `docs/qa/` | Relatórios do Lighthouse da v0.2 |
| `openspec/` | Configuração, specs consolidadas (`specs/`) e changes arquivadas (`changes/archive/`) |
| `assets/` | Entregáveis em PDF de cada iteração, diagramas, protótipos e apresentações. Os PDF da SRS (E4b) e do Desenho (E5) são os entregues nas iterações 3 e 4; a versão atual destes documentos é a de `docs/srs/` e `docs/design/` |
| `.github/workflows/` | Pipeline de integração contínua |

## Agente e ferramentas de IA

| | |
|---|---|
| **Agentes** | Codex (GPT-6-Luna) na Iteração 4; Claude na Iteração 5 (2.º incremento, testes Playwright e pipeline) |
| **Versão do OpenSpec** | 1.17.0 |

As skills do OpenSpec usadas pelo agente estão em `.agents/skills`. O uso de IA e a forma como o grupo verificou os testes gerados estão descritos no E6 (secção 1.2).

## Como correr a aplicação

Requisitos: Docker Desktop e Node.js 22.

1. Base de dados e broker MQTT: `docker compose up -d`
2. Backend (pasta `backend`): `npm install`, `npm run db:reset` e `npm run dev`
3. Frontend (pasta `frontend`): `npm install` e `npm run dev`, e abrir http://localhost:5173
4. Simulador de sensores (opcional, pasta `backend`): `npm run simulador`
5. Para medir com o Lighthouse, usar a versão de produção do frontend: `npm run build` e `npm run preview`, e abrir http://localhost:4173. O servidor de desenvolvimento (`npm run dev`) não junta nem comprime o código, por isso dá tempos de carregamento muito piores.

Os dados de teste (`npm run db:reset`) usam a hora em que são criados: ao fim de 10 minutos sem leituras as máquinas passam a Offline (BR-03, CR-01). Para voltar a ter máquinas online, basta correr de novo `npm run db:reset`.

## Testes

- Unitários (pasta `backend`): `npm test`
- Playwright, à API e de ponta a ponta (pasta `frontend`, com o `docker compose` a correr): `npm run test:e2e`
- Só os testes de um caso de utilização: `npx playwright test --grep "CT-05"`
- Specs: `npx -y @fission-ai/openspec@1.17.0 validate --all --strict`

O pipeline (`.github/workflows/ci.yml`) corre a compilação (TypeScript em modo estrito), a análise estática com o oxlint, a validação das specs, todos os testes Playwright e os testes unitários Vitest em cada pull request. O ramo `main` só aceita pull requests aprovados e com o pipeline a passar.
