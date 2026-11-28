export function getFieldPayloadValue(payload: unknown): unknown {
  if (payload === null || payload === undefined) {
    return undefined;
  }

  if (Array.isArray(payload)) {
    return payload[0];
  }

  if (typeof payload === 'object') {
    const record = payload as Record<string, unknown>;

    if (record[''] !== undefined) {
      return record[''];
    }

    if (record['value'] !== undefined) {
      return record['value'];
    }
  }

  return payload;
}

export function setFieldPayloadValue(payload: unknown, value: unknown): unknown {
  if (Array.isArray(payload)) {
    payload[0] = value;
    return payload;
  }

  if (payload !== null && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;

    if ('value' in record) {
      record['value'] = value;
    }

    if ('' in record || !('value' in record)) {
      record[''] = value;
    }

    return payload;
  }

  return value;
}
/**
 * Escribe `value` en `entidad.valor` respetando la forma del payload.
 * Si `valor` llega null/undefined (el formulario no lo trae), lo crea con la
 * misma forma de `valorDefecto` ({class, value} o {class, '': ...}); si tampoco
 * hay valorDefecto usa {class: 'string' | 'boolean', '': value}.
 * Antes, en ese caso, el valor escogido por el usuario se perdía.
 */
export function asignarValorCampo(
  entidad: { valor?: unknown; valorDefecto?: unknown } | null | undefined,
  value: unknown,
): void {
  if (!entidad) {
    return;
  }

  const registro = entidad as Record<string, unknown>;
  const valorActual = registro['valor'];

  if (valorActual === null || valorActual === undefined) {
    registro['valor'] = crearPayloadValor(registro['valorDefecto'], value);
    return;
  }

  const nuevoValor = setFieldPayloadValue(valorActual, value);
  if (nuevoValor !== valorActual) {
    registro['valor'] = nuevoValor;
  }
}

function crearPayloadValor(plantilla: unknown, value: unknown): unknown {
  if (plantilla !== null && typeof plantilla === 'object' && !Array.isArray(plantilla)) {
    const defecto = plantilla as Record<string, unknown>;
    if ('value' in defecto) {
      return { class: defecto['class'] ?? 'java.lang.String', value };
    }
    return { class: defecto['class'] ?? claseSegunValor(value), '': value };
  }

  return { class: claseSegunValor(value), '': value };
}

function claseSegunValor(value: unknown): string {
  return typeof value === 'boolean' ? 'boolean' : 'string';
}
