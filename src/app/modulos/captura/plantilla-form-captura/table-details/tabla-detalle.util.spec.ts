import { TableDetailsEntity } from '../../../../entidades/forms-captura/table-details.entity';
import {
  columnasTablaDetalle,
  cumpleCantidadMinima,
  tituloColumna,
  valoresFilaDesdeDatos,
} from './tabla-detalle.util';

describe('tabla-detalle.util', () => {
  const tabla = (parcial: Record<string, unknown>) => parcial as unknown as TableDetailsEntity;

  it('lee nombresOrganizados como mapa indexado, arreglo o texto', () => {
    expect(columnasTablaDetalle(tabla({ nombresOrganizados: { '1': 'b', '0': 'a' } }))).toEqual(['a', 'b']);
    expect(columnasTablaDetalle(tabla({ nombresOrganizados: ['a', 'b'] }))).toEqual(['a', 'b']);
    expect(columnasTablaDetalle(tabla({ nombresOrganizados: 'a, b' }))).toEqual(['a', 'b']);
    expect(columnasTablaDetalle(undefined)).toEqual([]);
  });

  it('usa nombresColumnas como título o la clave si no hay', () => {
    const t = tabla({ nombresColumnas: { a: 'Columna A' } });
    expect(tituloColumna(t, 'a')).toBe('Columna A');
    expect(tituloColumna(t, 'b')).toBe('b');
  });

  it('arma los valores de la fila por idColumna o por nombre de columna', () => {
    const valores = valoresFilaDesdeDatos(['nombre', 'Hijo|edad', 'otro'], {
      'Hijo|nombre': 'Ana',
      'Hijo|edad': 4,
    });
    expect(valores).toEqual({ nombre: 'Ana', 'Hijo|edad': 4, otro: '' });
  });

  it('valida la cantidad mínima de registros', () => {
    const fila = { identificador: null, valores: {} };
    expect(cumpleCantidadMinima(tabla({ cantidadMinima: '' }), [])).toBeTrue();
    expect(cumpleCantidadMinima(tabla({ cantidadMinima: '2' }), [fila])).toBeFalse();
    expect(cumpleCantidadMinima(tabla({ cantidadMinima: '2' }), [fila, fila])).toBeTrue();
  });
});
