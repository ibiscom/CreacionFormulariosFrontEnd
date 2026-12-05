import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FilaDetalleEntity } from '../../../../entidades/forms-captura/fila-detalle.entity';
import { FormularioJSONEntity } from '../../../../entidades/forms-captura/formulario-json.entity';
import { TableDetailsEntity } from '../../../../entidades/forms-captura/table-details.entity';
import {
  DetalleNavegacionService,
  ModoFormularioDetalle,
} from '../../../../utilidades/detalle-navegacion.service';
import { getFieldPayloadValue } from '../../../../utilidades/field-value.util';
import { TablaDetalleService } from './tabla-detalle.service';
import {
  columnasTablaDetalle,
  cumpleCantidadMinima,
  tituloColumna,
} from './tabla-detalle.util';

/** Lo que la tabla necesita del formulario que la contiene (plantillas de captura, detalle y HTM). */
export interface ContenedorTablaDetalle {
  formulario?: FormularioJSONEntity;
  /** 'ver' en la plantilla de captura de solo consulta: no se agregan ni eliminan registros. */
  modo?: string;
}

const FILAS_POR_PAGINA_DEFECTO = 5;
const FILAS_POR_PAGINA_MAXIMO = 100;

/**
 * Tabla detalle (TablaDetalle del legado, plantillaFormulario.jspx).
 *
 * Solo muestra los registros diligenciados. Los datos no se editan en la tabla:
 * - "+" abre el formulario detalle (`nombreFormulario`) para insertar (agregarDetalle).
 * - Seleccionar una fila abre el formulario de edición (`nombreFormularioEdicion`, o el de
 *   inserción si no hay uno propio) con los datos guardados (seleccionarDetalleRowSelector).
 * - Eliminar borra el registro, con confirmación (eliminarDetalle / eliminarDetalleTemporal).
 *
 * Si el registro padre ya existe (`edicion` + `identificadorForaneo`), las filas se consultan en
 * el backend; si no, son temporales: viven en `valoresTemporales` y se guardan con el padre.
 */
@Component({
  selector: 'frm-table-details',
  imports: [],
  templateUrl: './table-details.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './table-details.component.scss',
})
export class TableDetailsComponent implements OnInit, OnChanges, OnDestroy {
  @Input() public tableDetailsEntity?: TableDetailsEntity;
  @Input() public verFormularioCmp?: ContenedorTablaDetalle;

  private readonly router = inject(Router);
  private readonly navegacion = inject(DetalleNavegacionService);
  private readonly tablaDetalleService = inject(TablaDetalleService);

  public columnas: string[] = [];
  public filas: FilaDetalleEntity[] = [];
  public cargando = false;
  public mensajeError = '';
  public pagina = 0;
  public filasPorPagina = FILAS_POR_PAGINA_DEFECTO;
  public filaPorEliminar: FilaDetalleEntity | null = null;

  private consulta?: Subscription;

  public ngOnInit(): void {
    this.inicializar();
  }

  public ngOnChanges(): void {
    this.inicializar();
  }

  public ngOnDestroy(): void {
    this.consulta?.unsubscribe();
  }

  /** true cuando el padre ya está guardado y las filas viven en el backend. */
  public get edicion(): boolean {
    const tabla = this.tableDetailsEntity;
    return (
      this.asBool(tabla?.edicion) &&
      tabla?.identificadorForaneo !== undefined &&
      tabla?.identificadorForaneo !== null &&
      String(tabla.identificadorForaneo) !== ''
    );
  }

  public get mostrarBotonAgregar(): boolean {
    return !this.soloLectura && this.flagConDefectoTrue(this.tableDetailsEntity?.mostrarBotonAgregar);
  }

  public get mostrarBotonBuscar(): boolean {
    return this.edicion && this.flagConDefectoTrue(this.tableDetailsEntity?.mostrarBotonBuscar);
  }

  public get mostrarBotonEliminar(): boolean {
    return !this.soloLectura && this.flagConDefectoTrue(this.tableDetailsEntity?.mostrarBotonEliminar);
  }

  public get soloLectura(): boolean {
    return this.asBool(this.tableDetailsEntity?.readOnly) || this.verFormularioCmp?.modo === 'ver';
  }

  public get titulos(): string[] {
    return this.columnas.map((columna) => tituloColumna(this.tableDetailsEntity, columna));
  }

  public get gridTemplate(): string {
    const columnasDatos = Math.max(this.columnas.length, 1);
    return `repeat(${columnasDatos}, minmax(0, 1fr)) 96px`;
  }

  public get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.filas.length / this.filasPorPagina));
  }

  public get filasPagina(): FilaDetalleEntity[] {
    const inicio = this.pagina * this.filasPorPagina;
    return this.filas.slice(inicio, inicio + this.filasPorPagina);
  }

  public get cumpleMinimo(): boolean {
    return cumpleCantidadMinima(this.tableDetailsEntity, this.filas);
  }

  public get cantidadMinima(): number {
    return Number(this.tableDetailsEntity?.cantidadMinima ?? 0) || 0;
  }

  /** Consulta de nuevo las filas (botón Buscar del legado; en modo temporal relee la memoria). */
  public cargar(): void {
    const tabla = this.tableDetailsEntity;
    this.consulta?.unsubscribe();
    this.mensajeError = '';

    if (!tabla) {
      this.filas = [];
      return;
    }

    if (!this.edicion) {
      this.filas = tabla.valoresTemporales ?? [];
      this.ajustarPagina();
      return;
    }

    this.cargando = true;
    this.consulta = this.tablaDetalleService
      .consultarDetalles(tabla, tabla.identificadorForaneo as string | number)
      .subscribe({
        next: (filas) => {
          this.filas = filas;
          this.cargando = false;
          this.ajustarPagina();
          if (filas.length === 0) {
            this.mensajeError = `No hay datos en la tabla: ${tabla.nombre ?? ''}`;
          }
        },
        error: () => {
          this.filas = [];
          this.cargando = false;
          this.mensajeError = 'No se pudo realizar la consulta';
        },
      });
  }

  public cambiarFilasPorPagina(valor: string | number): void {
    const numero = Math.trunc(Number(valor));
    if (!Number.isFinite(numero) || numero < 1 || numero > FILAS_POR_PAGINA_MAXIMO) {
      return;
    }
    this.filasPorPagina = numero;
    if (this.tableDetailsEntity) {
      this.tableDetailsEntity.pagSize = String(numero);
    }
    this.ajustarPagina();
  }

  public irAPagina(pagina: number): void {
    this.pagina = Math.min(Math.max(pagina, 0), this.totalPaginas - 1);
  }

  /** Botón "+": abre el formulario detalle vacío para insertar un registro. */
  public agregar(): void {
    const nombreFormulario = this.tableDetailsEntity?.nombreFormulario?.trim();
    if (!nombreFormulario) {
      this.mensajeError = 'La tabla detalle no tiene configurado el formulario para agregar registros.';
      return;
    }
    this.abrirFormularioDetalle(nombreFormulario, 'nuevo', null, null);
  }

  /** Selección de una fila: abre el formulario detalle con los datos guardados para modificarlos. */
  public seleccionar(fila: FilaDetalleEntity): void {
    const tabla = this.tableDetailsEntity;
    const nombreFormulario =
      tabla?.nombreFormularioEdicion?.trim() || tabla?.nombreFormulario?.trim();
    if (!nombreFormulario) {
      this.mensajeError = 'La tabla detalle no tiene configurado el formulario de edición.';
      return;
    }

    if (this.edicion) {
      this.abrirFormularioDetalle(nombreFormulario, 'edicion', fila.identificador, null);
      return;
    }

    const indice = this.filas.indexOf(fila);
    this.abrirFormularioDetalle(nombreFormulario, 'edicion', null, indice >= 0 ? indice : null);
  }

  public pedirConfirmacionEliminar(fila: FilaDetalleEntity, evento?: Event): void {
    evento?.stopPropagation();
    this.filaPorEliminar = fila;
  }

  public cancelarEliminar(evento?: Event): void {
    evento?.stopPropagation();
    this.filaPorEliminar = null;
  }

  public confirmarEliminar(evento?: Event): void {
    evento?.stopPropagation();
    const fila = this.filaPorEliminar;
    const tabla = this.tableDetailsEntity;
    this.filaPorEliminar = null;
    if (!fila || !tabla) {
      return;
    }

    if (!this.edicion) {
      const indice = this.filas.indexOf(fila);
      if (indice >= 0) {
        tabla.valoresTemporales?.splice(indice, 1);
        tabla.detallesASerAgregados?.splice(indice, 1);
      }
      this.cargar();
      return;
    }

    if (fila.identificador === null) {
      return;
    }

    this.cargando = true;
    this.tablaDetalleService
      .eliminarDetalle(tabla, tabla.identificadorForaneo as string | number, fila.identificador)
      .subscribe({
        next: () => this.cargar(),
        error: () => {
          this.cargando = false;
          this.mensajeError = 'No se pudo eliminar el registro';
        },
      });
  }

  public valorCelda(fila: FilaDetalleEntity, columna: string): string {
    return this.formatear(fila.valores?.[columna]);
  }

  private abrirFormularioDetalle(
    nombreFormularioDetalle: string,
    modo: ModoFormularioDetalle,
    identificador: string | number | null,
    indiceTemporal: number | null,
  ): void {
    const tabla = this.tableDetailsEntity;
    if (!tabla) {
      return;
    }

    this.navegacion.abrir({
      tablaDetalle: tabla,
      nombreFormularioDetalle,
      modo,
      edicion: this.edicion,
      idRegistroPadre: this.edicion ? (tabla.identificadorForaneo as string | number) : null,
      identificador,
      indiceTemporal,
      urlRetorno: this.router.url,
      formularioPadre: this.verFormularioCmp?.formulario,
    });
    void this.router.navigate(['/detalle/plantilla-form-detalle']);
  }

  private inicializar(): void {
    const tabla = this.tableDetailsEntity;
    this.columnas = columnasTablaDetalle(tabla);
    const pagSize = Math.trunc(Number(tabla?.pagSize));
    this.filasPorPagina =
      Number.isFinite(pagSize) && pagSize >= 1 && pagSize <= FILAS_POR_PAGINA_MAXIMO
        ? pagSize
        : FILAS_POR_PAGINA_DEFECTO;

    if (tabla && !tabla.valoresTemporales && Array.isArray(tabla.columnas) && tabla.columnas.length) {
      // Filas de ejemplo antiguas ({ valores: string[] }): se muestran como temporales.
      tabla.valoresTemporales = tabla.columnas.map((fila) => ({
        identificador: null,
        valores: Object.fromEntries(this.columnas.map((c, i) => [c, fila.valores?.[i] ?? ''])),
      }));
    }

    this.cargar();
  }

  private ajustarPagina(): void {
    this.pagina = Math.min(this.pagina, this.totalPaginas - 1);
  }

  private formatear(valor: unknown): string {
    const simple =
      valor !== null && typeof valor === 'object' ? getFieldPayloadValue(valor) : valor;
    if (simple === null || simple === undefined) {
      return '';
    }
    if (typeof simple === 'boolean') {
      return simple ? 'Sí' : 'No';
    }
    return String(simple);
  }

  private flagConDefectoTrue(valor: unknown): boolean {
    return valor === undefined || valor === null || valor === '' ? true : this.asBool(valor);
  }

  private asBool(valor: unknown): boolean {
    return valor === true || valor === 'true';
  }
}
