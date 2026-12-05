/**
 * Conversión de fechas entre el backend y la presentación.
 *
 * - Backend (Java 11): la fecha viaja como timestamp numérico, milisegundos
 *   desde epoch (lo que entregan `Date#getTime()`, `Instant#toEpochMilli()` y
 *   Jackson por defecto para `java.util.Date`/`Timestamp`).
 * - Presentación y captura: cadena tipo ISO8601 sin `T`
 *   (`YYYY-MM-DD HH:mm:ss`) o un `Date` para el datepicker.
 *
 * La hora de pared se interpreta siempre en la zona del negocio
 * (`America/Bogota`), no en la del navegador, para que un navegador con otra
 * zona no corra el día al convertir.
 */

export const ZONA_HORARIA_NEGOCIO = 'America/Bogota';

/** Valor de fecha tal como puede llegar del backend o de formularios viejos. */
export type ValorFechaEntrada = number | string | Date | null | undefined;

interface PartesFecha {
  anio: number;
  mes: number; // 1-12
  dia: number;
  hora: number;
  minuto: number;
  segundo: number;
}

const formateadores = new Map<string, Intl.DateTimeFormat>();

function obtenerFormateador(zona: string): Intl.DateTimeFormat {
  let formateador = formateadores.get(zona);
  if (!formateador) {
    formateador = new Intl.DateTimeFormat('en-US', {
      timeZone: zona,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formateadores.set(zona, formateador);
  }
  return formateador;
}

/** Hora de pared de un instante en la zona indicada. */
function partesEnZona(timestamp: number, zona: string): PartesFecha {
  const partes: Record<string, number> = {};
  for (const parte of obtenerFormateador(zona).formatToParts(new Date(timestamp))) {
    if (parte.type !== 'literal') {
      partes[parte.type] = Number(parte.value);
    }
  }
  return {
    anio: partes['year'],
    mes: partes['month'],
    dia: partes['day'],
    hora: partes['hour'] === 24 ? 0 : partes['hour'],
    minuto: partes['minute'],
    segundo: partes['second'],
  };
}

/** Instante (ms epoch) que corresponde a una hora de pared en la zona indicada. */
function timestampDesdePartes(p: PartesFecha, zona: string, milisegundos = 0): number {
  const comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo, milisegundos);
  // Desfase de la zona en ese instante; se recalcula una vez por si hay cambio de horario.
  let resultado = comoUtc - desfaseZona(comoUtc, zona);
  resultado = comoUtc - desfaseZona(resultado, zona);
  return resultado;
}

function desfaseZona(timestamp: number, zona: string): number {
  const p = partesEnZona(timestamp, zona);
  const comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo);
  return comoUtc - (timestamp - (((timestamp % 1000) + 1000) % 1000));
}

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0');
}

function esTimestampValido(valor: number): boolean {
  return Number.isFinite(valor) && !isNaN(new Date(valor).getTime());
}

/**
 * Lee una cadena de fecha (ISO8601 con o sin `T`, `YYYY-MM-DD`,
 * `YYYY-MM-DD HH:mm:ss[.SSS] [ZONA]`) y devuelve el timestamp.
 * Si la cadena trae zona explícita (`Z`, `-05:00`) se respeta; si no, se toma
 * como hora de Bogotá.
 */
function timestampDesdeCadena(texto: string, zona: string): number | null {
  const limpio = texto.trim();
  if (!limpio) {
    return null;
  }

  // Timestamp que llegó como texto (p. ej. "1733288400000").
  if (/^-?\d{9,}$/.test(limpio)) {
    const numero = Number(limpio);
    return esTimestampValido(numero) ? numero : null;
  }

  const coincidencia = limpio.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?)?\s*(Z|[+-]\d{2}:?\d{2})?(?:\s+[A-Za-z_/]{2,})?$/,
  );
  if (coincidencia) {
    const [, anio, mes, dia, hora, minuto, segundo, fraccion, desfase] = coincidencia;
    const milisegundos = fraccion ? Number(fraccion.substring(0, 3).padEnd(3, '0')) : 0;
    if (desfase) {
      // La cadena trae su propia zona: el navegador la interpreta bien.
      const iso = `${anio}-${mes}-${dia}T${hora ?? '00'}:${minuto ?? '00'}:${segundo ?? '00'}.${String(milisegundos).padStart(3, '0')}${desfase.length === 5 ? desfase.replace(/(\d{2})(\d{2})$/, '$1:$2') : desfase}`;
      const instante = new Date(iso).getTime();
      return esTimestampValido(instante) ? instante : null;
    }
    const partes: PartesFecha = {
      anio: Number(anio),
      mes: Number(mes),
      dia: Number(dia),
      hora: Number(hora ?? 0),
      minuto: Number(minuto ?? 0),
      segundo: Number(segundo ?? 0),
    };
    if (partes.mes < 1 || partes.mes > 12 || partes.dia < 1 || partes.dia > 31) {
      return null;
    }
    return timestampDesdePartes(partes, zona, milisegundos);
  }

  // Último intento: lo que entienda el navegador (p. ej. formatos RFC).
  const instante = new Date(limpio).getTime();
  return esTimestampValido(instante) ? instante : null;
}

/**
 * Normaliza cualquier valor de fecha (timestamp numérico, timestamp en texto,
 * cadena ISO8601 o `Date`) a timestamp en milisegundos. Vacío o inválido → null.
 */
export function aTimestamp(
  valor: ValorFechaEntrada,
  zona: string = ZONA_HORARIA_NEGOCIO,
): number | null {
  if (valor === null || valor === undefined) {
    return null;
  }
  if (typeof valor === 'number') {
    return esTimestampValido(valor) ? valor : null;
  }
  if (valor instanceof Date) {
    return fechaATimestamp(valor, zona);
  }
  if (typeof valor === 'string') {
    return timestampDesdeCadena(valor, zona);
  }
  return null;
}

/** Timestamp (ms) → `YYYY-MM-DD HH:mm:ss` en hora de Bogotá. */
export function timestampAISO8601(
  timestamp: number | null | undefined,
  zona: string = ZONA_HORARIA_NEGOCIO,
): string {
  if (timestamp === null || timestamp === undefined || !esTimestampValido(timestamp)) {
    return '';
  }
  const p = partesEnZona(timestamp, zona);
  return (
    `${p.anio}-${dosDigitos(p.mes)}-${dosDigitos(p.dia)} ` +
    `${dosDigitos(p.hora)}:${dosDigitos(p.minuto)}:${dosDigitos(p.segundo)}`
  );
}

/** Timestamp (ms) → `YYYY-MM-DD` en hora de Bogotá. */
export function timestampAFechaISO(
  timestamp: number | null | undefined,
  zona: string = ZONA_HORARIA_NEGOCIO,
): string {
  return timestampAISO8601(timestamp, zona).substring(0, 10);
}

/** Cadena ISO8601 (con o sin `T`) → timestamp (ms). Vacía o inválida → null. */
export function iso8601ATimestamp(
  texto: string | null | undefined,
  zona: string = ZONA_HORARIA_NEGOCIO,
): number | null {
  return texto ? timestampDesdeCadena(texto, zona) : null;
}

/**
 * Timestamp (ms) → `Date` para el datepicker. El `Date` resultante muestra en el
 * navegador la misma hora de pared que tiene ese instante en Bogotá, de modo
 * que el día no cambia aunque el navegador esté en otra zona.
 */
export function timestampAFecha(
  timestamp: number | null | undefined,
  zona: string = ZONA_HORARIA_NEGOCIO,
): Date | null {
  if (timestamp === null || timestamp === undefined || !esTimestampValido(timestamp)) {
    return null;
  }
  const p = partesEnZona(timestamp, zona);
  return new Date(p.anio, p.mes - 1, p.dia, p.hora, p.minuto, p.segundo);
}

/**
 * `Date` del datepicker → timestamp (ms). Toma la hora de pared que ve el
 * usuario y la interpreta en Bogotá (inverso de `timestampAFecha`).
 */
export function fechaATimestamp(
  fecha: Date | null | undefined,
  zona: string = ZONA_HORARIA_NEGOCIO,
): number | null {
  if (!(fecha instanceof Date) || isNaN(fecha.getTime())) {
    return null;
  }
  return timestampDesdePartes(
    {
      anio: fecha.getFullYear(),
      mes: fecha.getMonth() + 1,
      dia: fecha.getDate(),
      hora: fecha.getHours(),
      minuto: fecha.getMinutes(),
      segundo: fecha.getSeconds(),
    },
    zona,
    fecha.getMilliseconds(),
  );
}

/** Cualquier valor de fecha → `Date` para el datepicker (null si vacío o inválido). */
export function valorAFecha(
  valor: ValorFechaEntrada,
  zona: string = ZONA_HORARIA_NEGOCIO,
): Date | null {
  return timestampAFecha(aTimestamp(valor, zona), zona);
}

/** Cualquier valor de fecha → `YYYY-MM-DD HH:mm:ss` ('' si vacío o inválido). */
export function valorAISO8601(
  valor: ValorFechaEntrada,
  zona: string = ZONA_HORARIA_NEGOCIO,
): string {
  return timestampAISO8601(aTimestamp(valor, zona), zona);
}
