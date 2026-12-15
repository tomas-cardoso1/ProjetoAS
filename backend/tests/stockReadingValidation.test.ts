import { describe, expect, it } from 'vitest';
import { stockReadingError } from '../src/stock/stock';

describe('Validação do stock de uma leitura (rejeitada à entrada, como no CT-05.2)', () => {
  const produto = { produtoId: 'agua-33', nome: 'Água 33 cl', unidades: 4, capacidadeMaxima: 20, stockMinimo: 3 };

  it('aceita produtos e lotes bem formados', () => {
    expect(stockReadingError([produto], [{ produtoId: 'agua-33', validade: '2027-01-31' }])).toBeNull();
  });

  it('rejeita um produto com unidades negativas ou campos em falta', () => {
    expect(stockReadingError([{ ...produto, unidades: -1 }], [])).toBe('Produto inválido na leitura de stock.');
    expect(stockReadingError([{ produtoId: 'agua-33' }], [])).toBe('Produto inválido na leitura de stock.');
  });

  it('rejeita um lote com data de validade inválida', () => {
    expect(stockReadingError([produto], [{ produtoId: 'agua-33', validade: '31/01/2027' }])).toBe('Data de validade inválida: 31/01/2027');
  });
});
