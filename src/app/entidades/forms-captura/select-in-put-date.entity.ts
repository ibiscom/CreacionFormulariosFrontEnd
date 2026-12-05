import { ComponenteBaseEntity } from './componente-base.entity';
import { ValorStringEntity } from './valor-string.entity';

/**
 * Valor de un SelectInPutDate. El backend (Java 11) envía y espera la fecha como
 * timestamp numérico (ms epoch); por compatibilidad puede llegar como cadena ISO8601.
 * Ver utilidades/fecha.util.ts.
 */
export interface ValorFechaEntity {
  class: string;
  ''?: number | string | null;
  value?: number | string | null;
}

/** Componente SelectInPutDate */
export interface SelectInPutDateEntity extends ComponenteBaseEntity {
  tipoComponente: 'SelectInPutDate' | string;
  idColumna: string;
  valor: ValorFechaEntity | ValorStringEntity;
  valorDefecto: ValorFechaEntity | ValorStringEntity;
}
