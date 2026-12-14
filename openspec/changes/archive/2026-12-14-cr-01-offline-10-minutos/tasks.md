## 1. Implementação

- [x] 1.1 Atualizar a SRS: BR-03 e CT-02.2 com referência ao CR-01.
- [x] 1.2 Limite de 10 minutos em `status.ts` e `stock.ts`.
- [x] 1.3 Seed: máquina offline com a última leitura há 12 minutos.
- [x] 1.4 ADR-004, E5 e `docs/api/openapi.yaml` com o novo limite.

## 2. Testes Playwright (um por scenario)

- [x] 2.1 Teste à API "CT-02.1 Máquina online" sem alterações (continua a passar).
- [x] 2.2 Teste à API "CT-02.2 Máquina offline" com a última leitura há mais de 10 minutos; fronteira BR-03 com 9 minutos (Online) e 11 minutos (Offline).
- [x] 2.3 Teste E2E "CT-02.2" com a máquina do seed (12 minutos): Offline com a hora da última atualização.
- [x] 2.4 Testes unitários do estado (9, 10 e 11 minutos) e do stock (11 minutos).
- [x] 2.5 Correr todos os testes Playwright; têm de passar antes do arquivo.
