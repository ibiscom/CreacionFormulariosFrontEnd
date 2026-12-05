/**
 * Fila de una tabla detalle (TablaDetalle del legado).
 *
 * - `identificador`: id del registro detalle ya guardado (fila[1] en el legado). Es null en las
 *   filas temporales, que aún no existen en base de datos porque el formulario padre no se ha guardado.
 * - `valores`: lo que se muestra, por nombre de columna (claves de `nombresOrganizados`).
 * - `datos`: valores diligenciados en el formulario detalle por `idColumna` (`entidad|columna`).
 *   Con ellos se vuelve a llenar el formulario detalle al modificar la fila, y en las filas
 *   temporales viajan junto con el formulario padre (detallesASerAgregados del legado).
 */
export interface FilaDetalleEntity {
  identificador: string | number | null;
  valores: Record<string, unknown>;
  datos?: Record<string, unknown>;
}
