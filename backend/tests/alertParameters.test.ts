import { describe, expect, it } from 'vitest';
import { validateAlertParameters } from '../src/alerts/alertParameters';

const valid = { temperaturaMinima: 2, temperaturaMaxima: 8, stockMinimo: 5, diasValidade: 7 };

describe('UC-06 E1 validação dos parâmetros de alerta', () => {
  it('valores válidos não têm erros', () => {
    expect(validateAlertParameters(valid)).toEqual([]);
    expect(validateAlertParameters({ ...valid, stockMinimo: null })).toEqual([]);
    expect(validateAlertParameters({ ...valid, stockMinimo: 0 })).toEqual([]);
  });

  it('stock mínimo negativo ou decimal é inválido', () => {
    expect(validateAlertParameters({ ...valid, stockMinimo: -1 })).toEqual(['stockMinimo']);
    expect(validateAlertParameters({ ...valid, stockMinimo: 2.5 })).toEqual(['stockMinimo']);
  });

  it('temperatura mínima igual ou acima da máxima é inválida', () => {
    expect(validateAlertParameters({ ...valid, temperaturaMinima: 8 })).toEqual(['temperaturaMinima', 'temperaturaMaxima']);
  });

  it('temperatura fora de -30 °C a 30 °C ou em texto é inválida', () => {
    expect(validateAlertParameters({ ...valid, temperaturaMaxima: 31 })).toEqual(['temperaturaMaxima']);
    expect(validateAlertParameters({ ...valid, temperaturaMinima: 'frio' })).toEqual(['temperaturaMinima']);
  });

  it('dias para o fim da validade fora de 1 a 90 são inválidos', () => {
    expect(validateAlertParameters({ ...valid, diasValidade: 0 })).toEqual(['diasValidade']);
    expect(validateAlertParameters({ ...valid, diasValidade: 91 })).toEqual(['diasValidade']);
  });
});
