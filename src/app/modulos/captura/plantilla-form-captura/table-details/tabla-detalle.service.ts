import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';
import { FilaDetalleEntity } from '../../../../entidades/forms-captura/fila-detalle.entity';
import { TableDetailsEntity } from '../../../../entidades/forms-captura/table-details.entity';
import { columnasTablaDetalle, valoresFilaDesdeDatos } from './tabla-detalle.util';

/** Datos para guardar (insertar o modificar) un registro detalle cuyo padre ya existe. */
export interface GuardarDetalleRequest {
  nombreFormulario: string;
  /** idColumna de la tabla detalle en el formulario padre (entidad|atributo lista). */
  idColumna: string;
  /** Columna foránea del detalle hacia el padre (entidad|columna). */
  columnaRelacion?: string;
  idRegistroPadre: string | number;
  /** null para insertar. */
  identificador: string | number | null;
  /** Valores diligenciados por idColumna (entidad|columna). */
  datos: Record<string, unknown>;
}

const LATENCIA_MS = 300;

/**
 * Registros de la tabla detalle.
 *
 * MOCK TEMPORAL: los microservicios de detalle aún no existen. Los datos viven en memoria (se
 * pierden al recargar) y se siembran con filas de ejemplo. Al conectar el backend se cambia cada
 * método por la llamada HttpClient, con la misma firma. Endpoints propuestos en cada método.
 */
@Injectable({ providedIn: 'root' })
export class TablaDetalleService {
  private readonly almacen = new Map<string, FilaDetalleEntity[]>();
  private secuencia = 1000;

  /**
   * Registros detalle del padre (realizarConsulta del legado).
   * Propuesto: POST /formDetail/getDetails
   * { idColumna, columnaRelacion, columnaPrimaria, identificadorForaneo, nombresOrganizados,
   *   expresionLogicaFiltro, columnaOrden, tipoOrdenamiento } → FilaDetalleEntity[]
   */
  public consultarDetalles(
    tabla: TableDetailsEntity,
    idRegistroPadre: string | number,
  ): Observable<FilaDetalleEntity[]> {
    const filas = this.obtenerFilas(tabla, idRegistroPadre);
    return of(filas.map((fila) => this.copiar(fila))).pipe(delay(LATENCIA_MS));
  }

  /**
   * Datos de un registro detalle guardado, para llenar el formulario de edición.
   * Propuesto: GET /formDetail/getDetail?formName=&columnaRelacion=&identificador=
   * → Record<idColumna, valor>
   */
  public obtenerDetalle(
    tabla: TableDetailsEntity,
    idRegistroPadre: string | number,
    identificador: string | number,
  ): Observable<Record<string, unknown>> {
    const fila = this.obtenerFilas(tabla, idRegistroPadre).find(
      (f) => String(f.identificador) === String(identificador),
    );
    if (!fila) {
      return throwError(() => new Error('El registro detalle no existe.'));
    }
    return of({ ...(fila.datos ?? {}) }).pipe(delay(LATENCIA_MS));
  }

  /**
   * Inserta o modifica un registro detalle y lo asocia al padre (guardarFormulario del detalle).
   * Propuesto: POST /formDetail/saveDetail  GuardarDetalleRequest → { identificador }
   */
  public guardarDetalle(
    tabla: TableDetailsEntity,
    request: GuardarDetalleRequest,
  ): Observable<{ identificador: string | number }> {
    const filas = this.obtenerFilas(tabla, request.idRegistroPadre);
    const valores = valoresFilaDesdeDatos(columnasTablaDetalle(tabla), request.datos);
    let identificador = request.identificador;

    if (identificador === null || identificador === undefined || identificador === '') {
      identificador = ++this.secuencia;
      filas.push({ identificador, valores, datos: { ...request.datos } });
    } else {
      const fila = filas.find((f) => String(f.identificador) === String(identificador));
      if (!fila) {
        return throwError(() => new Error('El registro detalle no existe.'));
      }
      fila.valores = valores;
      fila.datos = { ...request.datos };
    }

    return of({ identificador }).pipe(delay(LATENCIA_MS));
  }

  /**
   * Elimina un registro detalle guardado (eliminarDetalle del legado).
   * Propuesto: POST /formDetail/deleteDetail { columnaRelacion, identificador } → FrmResponse
   */
  public eliminarDetalle(
    tabla: TableDetailsEntity,
    idRegistroPadre: string | number,
    identificador: string | number,
  ): Observable<boolean> {
    const filas = this.obtenerFilas(tabla, idRegistroPadre);
    const indice = filas.findIndex((f) => String(f.identificador) === String(identificador));
    if (indice < 0) {
      return throwError(() => new Error('El registro detalle no existe.'));
    }
    filas.splice(indice, 1);
    return of(true).pipe(delay(LATENCIA_MS));
  }

  private obtenerFilas(tabla: TableDetailsEntity, idRegistroPadre: string | number): FilaDetalleEntity[] {
    const clave = `${tabla.columnaRelacion || tabla.idColumna || tabla.nombre}#${idRegistroPadre}`;
    let filas = this.almacen.get(clave);
    if (!filas) {
      filas = this.filasDeEjemplo(tabla);
      this.almacen.set(clave, filas);
    }
    return filas;
  }

  /** Filas de ejemplo para que la tabla se vea con datos mientras no hay backend. */
  private filasDeEjemplo(tabla: TableDetailsEntity): FilaDetalleEntity[] {
    const columnas = columnasTablaDetalle(tabla);
    if (columnas.length === 0) {
      return [];
    }

    const entidad = (tabla.columnaRelacion ?? '').split('|')[0] || 'Detalle';
    return [1, 2, 3].map((n) => {
      const datos: Record<string, unknown> = {};
      for (const columna of columnas) {
        const nombre = columna.includes('|') ? columna.split('|').pop() : columna;
        datos[`${entidad}|${nombre}`] = `${nombre} ${n}`;
      }
      return {
        identificador: ++this.secuencia,
        valores: valoresFilaDesdeDatos(columnas, datos),
        datos,
      };
    });
  }

  private copiar(fila: FilaDetalleEntity): FilaDetalleEntity {
    return { identificador: fila.identificador, valores: { ...fila.valores }, datos: { ...(fila.datos ?? {}) } };
  }
}
