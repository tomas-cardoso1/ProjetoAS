## Context

Ver `proposal.md` para a motivação e as specs `parametros-alerta` e `alertas` para o contrato observável. Esta change implementa o slice UC-06.S1 (fluxo básico + E1) e assenta no UC-05.S1 e no UC-05.S2.

- Módulos (E5, Tabela 4): Alertas; Gestão de stock e validades; API de serviços; Aplicação Web; Repositório de dados do sistema.
- Endpoints: `GET /api/machines/{id}/alert-parameters` e `PUT /api/machines/{id}/alert-parameters`, em `docs/api/openapi.yaml`.
- ADR aplicáveis: ADR-002 (testes), ADR-003 (contrato da API), ADR-004 (estado derivado), ADR-006 (Repositório de dados do sistema).

## Goals / Non-Goals

**Goals:**
- Mostrar, alterar, validar e guardar os parâmetros de alerta de uma máquina (CT-06.1, CT-06.2).
- Usar os parâmetros guardados nas leituras que chegam a seguir, para a temperatura (BR-06) e para o stock (BR-04).

**Non-Goals:**
- A1 Aplicar os mesmos parâmetros a várias máquinas e A2 Repor os valores por defeito (ficam para um próximo slice).
- Alertas de validade a partir das leituras (os dias para o fim da validade já mudam o estado dos lotes no UC-03).

## Decisions

- **Uma linha por máquina** em `machine_alert_parameters`; sem linha, a API devolve os valores por defeito com `porDefeito: true`. Guardar faz *upsert*.
- **Regras de validação (E1):** temperaturas entre -30 °C e 30 °C, com mínima abaixo da máxima; stock mínimo inteiro ≥ 0 ou vazio; dias para o fim da validade inteiro de 1 a 90. A Aplicação Web aplica as mesmas regras e bloqueia a submissão; a API valida outra vez e devolve 400 com a lista de campos inválidos.
- **Quando se aplicam:** os parâmetros são lidos em cada leitura, por isso a leitura seguinte já usa os novos valores; os alertas que já existem não mudam.
- **Alerta de stock baixo:** prioridade «Média», um alerta ativo de stock por máquina, com os produtos abaixo do mínimo no motivo.

## Risks / Trade-offs

- [Mais uma consulta à base de dados por leitura] → É uma leitura por chave primária; aceitável para o volume do protótipo.
- [O stock mínimo da máquina substitui o de cada produto] → Mais simples para o gestor; um mínimo por produto e máquina fica para uma evolução.
