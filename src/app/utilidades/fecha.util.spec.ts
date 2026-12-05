import {
  aTimestamp,
  fechaATimestamp,
  iso8601ATimestamp,
  timestampAFecha,
  timestampAFechaISO,
  timestampAISO8601,
  valorAISO8601,
} from './fecha.util';

describe('fecha.util', () => {
  // 2026-12-04 00:00:00 en Bogotá (UTC-5) = 05:00 UTC.
  const TS = Date.UTC(2026, 11, 4, 5, 0, 0);

  it('convierte timestamp a ISO8601 en hora de Bogotá', () => {
    expect(timestampAISO8601(TS)).toBe('2026-12-04 00:00:00');
    expect(timestampAFechaISO(TS)).toBe('2026-12-04');
  });

  it('convierte ISO8601 a timestamp', () => {
    expect(iso8601ATimestamp('2026-12-04')).toBe(TS);
    expect(iso8601ATimestamp('2026-12-04 00:00:00')).toBe(TS);
    expect(iso8601ATimestamp('2026-12-04T00:00:00')).toBe(TS);
    expect(iso8601ATimestamp('2026-12-04 00:00:00.000 COT')).toBe(TS);
    expect(iso8601ATimestamp('2026-12-04T05:00:00Z')).toBe(TS);
    expect(iso8601ATimestamp('2026-12-04T00:00:00-05:00')).toBe(TS);
  });

  it('ida y vuelta Date del datepicker <-> timestamp sin correr el día', () => {
    const fecha = timestampAFecha(TS)!;
    expect(fecha.getFullYear()).toBe(2026);
    expect(fecha.getMonth()).toBe(11);
    expect(fecha.getDate()).toBe(4);
    expect(fechaATimestamp(fecha)).toBe(TS);
    expect(fechaATimestamp(new Date(2026, 11, 4))).toBe(TS);
  });

  it('acepta timestamp numérico, en texto o cadena ISO', () => {
    expect(aTimestamp(TS)).toBe(TS);
    expect(aTimestamp(String(TS))).toBe(TS);
    expect(aTimestamp('2026-12-04')).toBe(TS);
    expect(valorAISO8601(TS)).toBe('2026-12-04 00:00:00');
  });

  it('devuelve null o vacío con valores nulos, vacíos o inválidos', () => {
    expect(aTimestamp(null)).toBeNull();
    expect(aTimestamp(undefined)).toBeNull();
    expect(aTimestamp('')).toBeNull();
    expect(aTimestamp('no es fecha')).toBeNull();
    expect(timestampAFecha(null)).toBeNull();
    expect(fechaATimestamp(null)).toBeNull();
    expect(timestampAISO8601(null)).toBe('');
    expect(valorAISO8601('')).toBe('');
  });
});
