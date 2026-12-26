import {it,expect} from 'vitest';
import {validarFocal} from '../../src/nucleo/optica.js';
it('normaliza focales fijas y zoom',()=>{
  expect(validarFocal(' 50 ')).toBe('50');
  expect(validarFocal('55 – 250')).toBe('55-250');
});
it('rechaza focales incompatibles con la calculadora',()=>{
  for(const s of ['0','2001','300-75','18-','abc',''])expect(validarFocal(s)).toBeNull();
});
