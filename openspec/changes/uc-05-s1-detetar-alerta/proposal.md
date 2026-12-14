## Why

O gestor de operações tem de ser avisado automaticamente quando uma máquina sai das condições normais, sem ter de consultar cada máquina (UC-05, épico #3, incluído no 2.º incremento). Este slice (UC-05.S1) entrega o fluxo básico até à notificação: deteção da condição anormal a partir da leitura do sensor, criação do alerta e notificação do gestor na plataforma (BR-06, BR-07).

## What Changes

- Cada leitura recebida de um sensor é comparada com o intervalo de temperatura aceitável da máquina (por defeito 2 °C a 8 °C).
- Fora do intervalo, o sistema cria um alerta de prioridade «Alta», no estado «Por tratar», com a máquina, o motivo e a leitura que o gerou; não duplica um alerta ativo do mesmo tipo.
- A máquina passa ao estado «Com alerta» (BR-02).
- A Aplicação Web notifica o gestor de cada alerta novo e mostra o número de alertas ativos.
- Novo endpoint `GET /api/alerts`.

## Capabilities

### New Capabilities
- `alertas`: deteção de condições anormais nas leituras dos sensores, criação de alertas e notificação do gestor.

### Modified Capabilities

## Impact

Afeta a Integração com sensores IoT (cada leitura guardada passa pelo módulo de Alertas), o novo módulo de Alertas, a API de serviços (`GET /api/alerts`), a Aplicação Web (notificação) e o Repositório de dados do sistema (tabela `machine_alerts`).
