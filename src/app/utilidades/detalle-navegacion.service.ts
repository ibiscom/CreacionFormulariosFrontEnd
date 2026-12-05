import { Injectable } from '@angular/core';
import { FormularioJSONEntity } from '../entidades/forms-captura/formulario-json.entity';
import { TableDetailsEntity } from '../entidades/forms-captura/table-details.entity';

/** Modo en que se abre el formulario detalle. */
export type ModoFormularioDetalle = 'nuevo' | 'edicion';

/**
 * Datos con los que la tabla detalle abre el formulario detalle. Equivale a lo que el legado
 * dejaba en sesión ("tablaDetalle", "configuraciones", "mapaNavegacion", "formulariosAnteriores")
 * antes de redirigir a viewFormDetails.
 */
export interface ContextoFormularioDetalle {
  /** Tabla detalle del formulario padre (misma referencia que está dentro de `formularioPadre`). */
  tablaDetalle: TableDetailsEntity;
  /** Nombre del formulario detalle a cargar (`nombreFormulario` o `nombreFormularioEdicion`). */
  nombreFormularioDetalle: string;
  modo: ModoFormularioDetalle;
  /** true: el padre ya está guardado y el detalle se guarda en el backend. false: fila temporal. */
  edicion: boolean;
  /** Identificador del registro padre (identificadorForaneo). */
  idRegistroPadre: string | number | null;
  /** Registro detalle guardado que se modifica (modo edición con padre guardado). */
  identificador: string | number | null;
  /** Posición de la fila temporal que se modifica (modo edición sin padre guardado). */
  indiceTemporal: number | null;
  /** URL del formulario padre, para regresar (regresarAnteriorFormulario del legado). */
  urlRetorno: string;
  /** Formulario padre con lo diligenciado, para restaurarlo al regresar (mapaNavegacion). */
  formularioPadre?: FormularioJSONEntity;
}

/**
 * Navegación entre un formulario y sus formularios detalle. Guarda una pila porque un formulario
 * detalle también puede tener tablas detalle. Vive en memoria (singleton), igual que la sesión
 * del legado; al recargar el navegador se pierde.
 */
@Injectable({ providedIn: 'root' })
export class DetalleNavegacionService {
  private readonly pila: ContextoFormularioDetalle[] = [];
  private readonly formulariosPendientes = new Map<string, FormularioJSONEntity>();

  /** Registra el contexto del detalle que se va a abrir. */
  public abrir(contexto: ContextoFormularioDetalle): void {
    this.pila.push(contexto);
  }

  /** Contexto del formulario detalle abierto, o undefined si se entró a la ruta directamente. */
  public contextoActual(): ContextoFormularioDetalle | undefined {
    return this.pila[this.pila.length - 1];
  }

  /**
   * Cierra el detalle actual y deja el formulario padre listo para restaurarse en `urlRetorno`.
   * Devuelve la URL a la que hay que navegar.
   */
  public cerrar(): string | undefined {
    const contexto = this.pila.pop();
    if (!contexto) {
      return undefined;
    }

    if (contexto.formularioPadre) {
      this.formulariosPendientes.set(this.normalizarUrl(contexto.urlRetorno), contexto.formularioPadre);
    }

    return contexto.urlRetorno;
  }

  /**
   * Si se regresa de un formulario detalle a `url`, devuelve el formulario padre con lo que el
   * usuario había diligenciado (y las filas temporales agregadas) y lo saca de la lista.
   */
  public restaurarFormulario(url: string): FormularioJSONEntity | undefined {
    const clave = this.normalizarUrl(url);
    const formulario = this.formulariosPendientes.get(clave);
    this.formulariosPendientes.delete(clave);
    return formulario;
  }

  private normalizarUrl(url: string): string {
    return (url || '').split('#')[0];
  }
}
