import { BooleanString } from './boolean-string.type';
import { ComponenteBaseEntity } from './componente-base.entity';
import { FilaDetalleEntity } from './fila-detalle.entity';
import { ValorStringEntity } from './valor-string.entity';

/**
 * Componente TablaDetalle (formulario.objetos.componentes.TablaDetalle del legado).
 *
 * La tabla solo muestra los registros; no se editan en ella. El botón "+" abre el formulario
 * `nombreFormulario` para insertar y la selección de una fila abre `nombreFormularioEdicion`
 * (o `nombreFormulario` si no está definido) con los datos guardados.
 */
export interface TableDetailsEntity
  extends Omit<ComponenteBaseEntity, 'valoresTemporales' | 'detallesASerAgregados' | 'edicion'> {
  tipoComponente: 'TablaDetalles' | string;
  idColumna: string;
  valor: ValorStringEntity;
  valorDefecto: ValorStringEntity;
  opciones?: ValorStringEntity[];
  titulos?: string[];
  /** Filas de ejemplo de versiones anteriores del front (`{ valores: string[] }`). Solo lectura. */
  columnas?: { valores: string[] }[];
  /**
   * true cuando el registro padre ya existe en base de datos (setEdicion del legado): las filas se
   * consultan, guardan y eliminan en el backend. false: las filas son temporales y se guardan con el padre.
   */
  edicion?: BooleanString;
  /** Identificador del registro padre (identificadorForaneo del legado). Lo debe enviar el backend. */
  identificadorForaneo?: string | number | null;
  /** Filas temporales (valoresTemporales del legado) mientras el padre no se ha guardado. */
  valoresTemporales?: FilaDetalleEntity[];
  /** Datos de las filas temporales por idColumna (detallesASerAgregados del legado). */
  detallesASerAgregados?: Record<string, unknown>[];
}
