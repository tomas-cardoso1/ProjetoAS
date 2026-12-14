import { expect, test } from '@playwright/test';
import { onlineMachineId } from './support-api';

interface StockLot {
  validade: string;
  diasRestantes: number;
  estado: string;
  avisoRemocaoObrigatoria: string | null;
}

interface StockProduct {
  nome: string;
  unidades: number;
  capacidadeMaxima: number;
  estado: string;
  lotes: StockLot[];
}

interface MachineStock {
  produtos: StockProduct[];
}

test.describe('UC-03 Consultar stock e validades (API)', () => {
  test('CT-03.1 Consulta do stock e validades: 10 unidades de "Leite com Chocolate", capacidade e dias restantes por lote', async ({ request }) => {
    const response = await request.get(`/api/machines/${onlineMachineId}/stock`);

    expect(response.status()).toBe(200);
    const stock = (await response.json()) as MachineStock;
    const leite = stock.produtos.find((product) => product.nome === 'Leite com Chocolate');
    expect(leite).toBeDefined();
    expect(leite).toMatchObject({ unidades: 10, capacidadeMaxima: 20 });
    expect(leite?.lotes.map((lot) => lot.diasRestantes)).toEqual([5, 18]);
    expect(leite?.lotes.every((lot) => lot.estado !== 'Expirado')).toBe(true);
  });

  test('CT-03.2 Lote expirado há 1 dia: estado "Expirado" e aviso de remoção obrigatória', async ({ request }) => {
    const response = await request.get(`/api/machines/${onlineMachineId}/stock?filtro=expirado`);

    expect(response.status()).toBe(200);
    const stock = (await response.json()) as MachineStock;
    expect(stock.produtos.map((product) => product.nome)).toEqual(['Sumo de Laranja']);
    expect(stock.produtos[0]?.lotes).toEqual([
      expect.objectContaining({
        diasRestantes: -1,
        estado: 'Expirado',
        avisoRemocaoObrigatoria: 'Remoção obrigatória',
      }),
    ]);
  });

  test('CT-03.2 BR-05 fronteira: lote a 5 dias está "Perto da validade" e a 18 dias não', async ({ request }) => {
    const response = await request.get(`/api/machines/${onlineMachineId}/stock?q=Leite`);
    const stock = (await response.json()) as MachineStock;
    const lots = stock.produtos[0]?.lotes ?? [];
    expect(lots.map((lot) => [lot.diasRestantes, lot.estado])).toEqual([
      [5, 'Perto da validade'],
      [18, 'Dentro da validade'],
    ]);
  });
});
