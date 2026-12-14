## Why

Implementa o pedido de alteração CR-01: ver `docs/cr/CR-01.md`.

## What Changes

- A máquina passa a «Offline» quando está mais de 10 minutos sem enviar dados (antes, 15 minutos) (BR-03 alterada).
- O stock deixa de ser indicado como atual ao fim do mesmo limite.
- O caso de teste CT-02.2 e os testes de fronteira da BR-03 passam a usar o novo limite.

## Capabilities

### New Capabilities

### Modified Capabilities
- `estado-maquinas`: o scenario CT-02.2 passa a usar o limite de 10 minutos.

## Impact

Afeta a Gestão de máquinas e estado e a Gestão de stock e validades (limite de dados atuais), o seed de testes (máquina offline com a última leitura há 12 minutos), os testes CT-02.2 e o texto do ADR-004.
