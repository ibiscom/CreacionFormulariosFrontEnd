import { FilaDetalleEntity } from '../../../../entidades/forms-captura/fila-detalle.entity';
import { TableDetailsEntity } from '../../../../entidades/forms-captura/table-details.entity';

/**
 * Claves de las columnas mostrables, en orden (nombresOrganizados del legado). El modelador las
 * guarda como mapa indexado ({ "0": "col", "1": "col2" }); versiones anteriores, como arreglo o
 * como texto separado por comas.
 */
export function columnasTablaDetalle(tabla: TableDetailsEntity | undefined): string[] {
  const organizados = tabla?.nombresOrganizados as unknown;
  if (!organizados) {
    return [];
  }

  if (Array.isArray(organizados)) {
    return organizados.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof organizados === 'string') {
    return separarColumnas(organizados);
  }

  if (typeof organizados === 'object') {
    const entradas = Object.entries(organizados as Record<string, unknown>).sort(
      ([a], [b]) => ordenClave(a) - ordenClave(b),
    );
    const columnas: string[] = [];
    for (const [, valor] of entradas) {
      if (Array.isArray(valor)) {
        columnas.push(...valor.map((item) => String(item).trim()));
      } else if (typeof valor === 'string') {
        columnas.push(...separarColumnas(valor));
      }
    }
    return columnas.filter(Boolean);
  }

  return [];
}

/** Título de una columna: nombresColumnas[columna] o la propia clave. */
export function tituloColumna(tabla: TableDetailsEntity | undefined, columna: string): string {
  const nombre = tabla?.nombresColumnas?.[columna];
  return nombre !== undefined && nombre !== null && String(nombre).trim() !== ''
    ? String(nombre)
    : columna;
}

/**
 * Arma los valores mostrables de una fila a partir de lo diligenciado en el formulario detalle
 * (`datos` por idColumna `entidad|columna`). Una columna se toma por coincidencia exacta de la
 * clave o por el nombre de la columna (parte después de `|`).
 */
export function valoresFilaDesdeDatos(
  columnas: string[],
  datos: Record<string, unknown>,
): Record<string, unknown> {
  const valores: Record<string, unknown> = {};
  const claves = Object.keys(datos);

  for (const columna of columnas) {
    if (columna in datos) {
      valores[columna] = datos[columna];
      continue;
    }

    const nombreColumna = columna.includes('|') ? columna.split('|').pop()! : columna;
    const clave = claves.find((k) => (k.includes('|') ? k.split('|').pop() : k) === nombreColumna);
    valores[columna] = clave !== undefined ? datos[clave] : '';
  }

  return valores;
}

/** true si la tabla cumple la cantidad mínima de registros configurada (cantidadMinima del legado). */
export function cumpleCantidadMinima(
  tabla: TableDetailsEntity | undefined,
  filas: FilaDetalleEntity[],
): boolean {
  const minima = Number(tabla?.cantidadMinima ?? 0);
  return !Number.isFinite(minima) || minima <= 0 || filas.length >= minima;
}

function separarColumnas(texto: string): string[] {
  const limpio = texto.trim();
  if (!limpio) {
    return [];
  }

  if (limpio.startsWith('[') && limpio.endsWith(']')) {
    try {
      const parsed = JSON.parse(limpio);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // No es JSON: se separa por comas.
    }
  }

  return limpio
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function ordenClave(clave: string): number {
  const numero = Number(clave);
  return Number.isFinite(numero) ? numero : Number.MAX_SAFE_INTEGER;
}
