import { Component, Input, ChangeDetectionStrategy, OnDestroy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { FormularioJSONEntity } from '../../../entidades/forms-captura/formulario-json.entity';
import { FormularioConsultaJSONEntity } from '../../../entidades/forms-consulta/formulario-consulta-json.entity';
import { ComponenteBaseEntity } from '../../../entidades/forms-captura/componente-base.entity';
import { ComponentesEntity } from '../../../entidades/forms-captura/componentes.entity';
import { SeccionEntity } from '../../../entidades/forms-captura/seccion.entity';
import { SeccionesFormularioEntity } from '../../../entidades/forms-captura/secciones-formulario.entity';
import { SelectItemEntity } from '../../../entidades/forms-captura/select-item.entity';
import { getFieldPayloadValue, setFieldPayloadValue } from '../../../utilidades/field-value.util';
import { DetalleNavegacionService } from '../../../utilidades/detalle-navegacion.service';
import { SeccionComponent } from '../../captura/plantilla-form-captura/seccion/seccion.component';
import { PlantillaFormularioHtmService } from './plantilla-formulario-htm.service';
import { ParamsFormHTMEntity } from '../../../entidades/htm/params-form-htm.entity';
import { ToolFormEngineEntity } from '../../../entidades/htm/tool-form-engine.entity';
import { CartaEntity } from '../../../entidades/plantillas/carta.entity';
import { CrearPlantillaService } from '../../plantillas/crear-plantilla/crear-plantilla.service';

@Component({
  selector: 'htm-plantilla-formulario-htm',
  imports: [FormsModule, SeccionComponent],
  templateUrl: './plantilla-formulario-htm.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './plantilla-formulario-htm.component.scss',
})
export class PlantillaFormularioHtmComponent implements OnDestroy {
  @Input() public padre?: any;

  /** Parametros de invocacion desde HTM (tarea, herramienta, objetos workflow). Requeridos por endTask y saveForm. */
  @Input() public paramsHtm?: ParamsFormHTMEntity;

  private readonly router = inject(Router);
  private readonly detalleNavegacion = inject(DetalleNavegacionService);

  constructor(
    public plantillaFormularioHtmService: PlantillaFormularioHtmService,
    private crearPlantillaService: CrearPlantillaService,
  ) {}

  @Input() public set formularioInput(
    value: FormularioJSONEntity | FormularioConsultaJSONEntity | unknown,
  ) {
    if (!value) {
      return;
    }

    // Al regresar de un formulario detalle se recupera lo diligenciado (y las filas temporales).
    const restaurado = this.detalleNavegacion.restaurarFormulario(this.router.url);
    const formularioNormalizado = restaurado ?? this.normalizarFormularioInput(value);
    if (!formularioNormalizado) {
      this.addMensaje('No fue posible interpretar la estructura del formulario recibido.');
      return;
    }

    this.formulario = formularioNormalizado;
    this.seedComponentValues();
    this.actualizarCartas();
  }

  public formulario: FormularioJSONEntity = {
    titulo: 'Formulario HTM',
    descripcion: 'Migracion Angular equivalente de plantilla JSF/ICEFaces.',
    seccionesFormulario: {
      Seccion_1: {
        titulo: 'Datos basicos',
        descripcion: 'Seccion migrada de ejemplo para validacion y captura.',
        guardado: 'false',
        expandido: 'true',
        componentesIzq: {
          txtNombre: this.createComponent({
            id: 'txtNombre',
            nombre: 'Nombre',
            tipoComponente: 'InPutText',
            textType: 'true',
            valor: 'Usuario demo',
          }),
          txtObservacion: this.createComponent({
            id: 'txtObservacion',
            nombre: 'Observacion',
            tipoComponente: 'InPutTextArea',
            textAreaType: 'true',
            valor: '',
          }),
          chkActivo: this.createComponent({
            id: 'chkActivo',
            nombre: 'Activo',
            tipoComponente: 'SelectBooleanCheckBox',
            checkBoxType: 'true',
            valor: 'true',
          }),
          selectTipo: this.createComponent({
            id: 'selectTipo',
            nombre: 'Tipo',
            tipoComponente: 'SelectOneListBox',
            listBoxType: 'true',
            valor: 'A',
            items: [
              { label: 'Seleccione', value: '' },
              { label: 'Tipo A', value: 'A' },
              { label: 'Tipo B', value: 'B' },
            ],
          }),
        },
        componentesCent: '',
        componentesDer: '',
      },
    },
    entidades: {},
    entidadPrincipal: '',
    entidadesRelacionadas: {},
    idFormularioPadre: 'vacio',
    nuevo: 'true',
    edicion: 'true',
    eliminable: 'true',
    diligenciable: 'true',
    consultable: 'true',
    plantillasMostrables: 'true',
    htmlAyuda:
      '<p>Ayuda de formulario migrada.</p><p>Personaliza este contenido desde backend.</p>',
  };

  public mensajes: string[] = [];
  public componentValues: Record<string, string | boolean> = {};
  public clicksGuardar = 0;

  /**
   * Cartas (plantillas) del formulario. Equivale a listaCartas de PresentacionFormularioRequestBean
   * del legado, sin el item vacio inicial (ese se agrega en el HTML).
   */
  public cartas: CartaEntity[] = [];
  /** Legado: formulario.isPlantillasMostrables(); null se toma como false. */
  public mostrarCartas = false;
  /** idCarta de la carta seleccionada; '' equivale al item "vacio" del legado. */
  public cartaSeleccionada = '';
  public tipoHoja = 'letter';

  public popupFirmaVisible = false;
  public ventanaAyudaVisible = false;
  public popupMensajePostTerminacionTareaVisible = false;
  public popupMensajeVisualizarErroresEnvioMailVisible = false;
  public mensajePostTerminacionTarea = 'La tarea fue finalizada correctamente.';
  public mensajeNoEnvioMail = 'No fue posible enviar todos los correos configurados.';
  public urlPopupFirma = 'about:blank';

  private cartasSubscription?: Subscription;
  private nombreFormularioCartas?: string;

  public ngOnInit(): void {
    this.seedComponentValues();
    this.actualizarCartas();
  }

  public ngOnDestroy(): void {
    this.cartasSubscription?.unsubscribe();
  }

  /** Legado: isHayCartas() => listaCartas.size() > 1 (la lista incluye un item vacio). */
  public get hayCartas(): boolean {
    return this.cartas.length > 0;
  }

  public get secciones(): SeccionEntity[] {
    return Object.values(this.formulario.seccionesFormulario ?? {});
  }

  public toggleSeccion(seccion: SeccionEntity): void {
    seccion.expandido = this.asBool(seccion.expandido) ? 'false' : 'true';
  }

  public asBool(value: unknown): boolean {
    return value === true || value === 'true';
  }

  public hasComponentFlag(componente: ComponenteBaseEntity, flagName: string): boolean {
    return this.asBool((componente as unknown as Record<string, unknown>)[flagName]);
  }

  public getComponentList(componentes: ComponentesEntity | ''): ComponenteBaseEntity[] {
    if (componentes === '') {
      return [];
    }

    const values = Object.values(componentes);
    return values.flatMap((entry) => (Array.isArray(entry) ? entry : entry ? [entry] : []));
  }

  public getColumnGridTemplate(seccion: SeccionEntity): string {
    const occupiedColumns = [
      seccion.componentesIzq,
      seccion.componentesCent,
      seccion.componentesDer,
    ].filter((column) => this.getComponentList(column).length > 0).length;

    return `repeat(${Math.max(occupiedColumns, 1)}, minmax(0, 1fr))`;
  }

  public componentKey(componente: ComponenteBaseEntity): string {
    return componente.id ?? componente.nombre;
  }

  public getComponentValue(componente: ComponenteBaseEntity): string | boolean {
    const key = this.componentKey(componente);
    const stored = this.componentValues[key];
    if (stored !== undefined) {
      return stored;
    }

    const payloadValue = getFieldPayloadValue(componente.valor);

    if (this.asBool(componente.checkBoxType)) {
      return payloadValue === true || payloadValue === 'true';
    }

    return payloadValue !== undefined && payloadValue !== null ? String(payloadValue) : '';
  }

  public setComponentValue(componente: ComponenteBaseEntity, value: string | boolean): void {
    this.componentValues[this.componentKey(componente)] = value;

    const newPayload = setFieldPayloadValue(componente.valor, value);
    if (newPayload !== componente.valor) {
      (componente as unknown as { valor: unknown }).valor = newPayload;
    }
  }

  public getComponentValueAsString(componente: ComponenteBaseEntity): string {
    return String(this.getComponentValue(componente));
  }

  public getSelectItems(componente: ComponenteBaseEntity): Array<{ label: string; value: string }> {
    if (!componente.items) {
      return [];
    }

    return componente.items.map((item: unknown) => {
      const safeItem = item as Partial<SelectItemEntity> & { label?: string; value?: unknown };
      const rawValue = safeItem.value as { value?: unknown } | string | undefined;

      return {
        label: safeItem.label ?? '',
        value:
          typeof rawValue === 'object' && rawValue
            ? String(rawValue.value ?? '')
            : String(rawValue ?? ''),
      };
    });
  }

  public getMostrarAsteriscoRojo(componente: ComponenteBaseEntity): boolean {
    return this.asBool(componente.obligatorio) || this.asBool(componente.obligatorioFuncional);
  }

  public addMensaje(message: string): void {
    this.mensajes = [message, ...this.mensajes].slice(0, 4);
  }

  public abrirVentanaAyuda(): void {
    this.ventanaAyudaVisible = true;
  }

  public cerrarVentanaAyuda(): void {
    this.ventanaAyudaVisible = false;
  }

  public abrirPopUpFirma(): void {
    this.popupFirmaVisible = true;
  }

  public cerrarPopUpFirma(): void {
    this.popupFirmaVisible = false;
  }

  public prevencionDobleClic(): boolean {
    this.clicksGuardar += 1;
    return this.clicksGuardar > 1;
  }

  public resetPrevencionDobleClic(): void {
    this.clicksGuardar = 0;
  }

  public guardarFormulario(): void {
    if (this.prevencionDobleClic()) {
      return;
    }

    if (!this.paramsHtm) {
      this.resetPrevencionDobleClic();
      this.addMensaje('No se recibieron los datos de la tarea; no es posible guardar el formulario.');
      return;
    }

    const toolFormEngine: ToolFormEngineEntity = this.plantillaFormularioHtmService.construirToolFormEngine(
      this.formulario,
      this.paramsHtm,
    );

    this.plantillaFormularioHtmService.guardarFormularioHTM(toolFormEngine).subscribe({
      next: (response) => {
        this.resetPrevencionDobleClic();
        if (response?.codigo === 200 || response?.codigo === 201) {
          this.addMensaje('Formulario guardado.');
        } else {
          this.addMensaje(response?.mensaje || 'No fue posible guardar el formulario.');
        }
      },
      error: (error) => {
        this.resetPrevencionDobleClic();
        console.error('Error al guardar el formulario HTM:', error);
        this.addMensaje(error?.error?.mensaje || 'No fue posible guardar el formulario.');
      },
    });
  }

  public editarFormulario(): void {
    this.addMensaje('Registro actualizado.');
  }

  public eliminarRegistro(): void {
    this.addMensaje('Registro eliminado.');
  }

  public nuevoRegistro(): void {
    this.componentValues = {};
    this.seedComponentValues();
    this.resetPrevencionDobleClic();
    this.addMensaje('Campos limpiados.');
  }

  public refrescarPagina(): void {
    this.addMensaje('Pagina refrescada.');
  }

  public terminarFormulario(): void {
    if (!this.paramsHtm) {
      this.addMensaje('No se recibieron los datos de la tarea; no es posible terminar el formulario.');
      return;
    }

    const toolFormEngine: ToolFormEngineEntity = this.plantillaFormularioHtmService.construirToolFormEngine(
      this.formulario,
      this.paramsHtm,
    );

    this.plantillaFormularioHtmService.terminarFormulario(toolFormEngine).subscribe({
      next: (response) => {
        if (response?.codigo === 200 || response?.codigo === 201) {
          this.popupMensajePostTerminacionTareaVisible = true;
          this.addMensaje('Formulario terminado correctamente.');
        } else {
          this.addMensaje(response?.mensaje || 'No fue posible terminar el formulario.');
        }
      },
      error: (error) => {
        console.error('Error al terminar el formulario HTM:', error);
        this.addMensaje(error?.error?.mensaje || 'No fue posible terminar el formulario.');
      },
    });
  }

  public cerrarPopUpMensajePostTerminacionTarea(): void {
    this.popupMensajePostTerminacionTareaVisible = false;
  }

  public cancelarPopupMensajeVisualizarErroresEnvioMail(): void {
    this.popupMensajeVisualizarErroresEnvioMailVisible = false;
  }

  public continuarPopupMensajeVisualizarErroresEnvioMail(): void {
    this.popupMensajeVisualizarErroresEnvioMailVisible = false;
    this.popupMensajePostTerminacionTareaVisible = true;
  }

  /**
   * Calcula mostrarCartas y carga las cartas del formulario, como en el init de
   * PresentacionFormularioRequestBean del legado.
   * TODO: CrearPlantillaService.getPlantillas es un mock. El legado ademas filtra las cartas
   * por la compania del usuario (carta.compania == userCompania); hacerlo en backend o
   * cuando el front tenga la compania del usuario.
   */
  private actualizarCartas(): void {
    this.mostrarCartas = this.asBool(this.formulario.plantillasMostrables);

    const nombreFormulario = this.formulario.nombreUnicoFormulario ?? this.formulario.titulo;
    if (!nombreFormulario || nombreFormulario === this.nombreFormularioCartas) {
      return;
    }
    this.nombreFormularioCartas = nombreFormulario;

    this.cartasSubscription?.unsubscribe();
    this.cartas = [];
    this.cartaSeleccionada = '';
    this.cartasSubscription = this.crearPlantillaService.getPlantillas(nombreFormulario).subscribe({
      next: (cartas) => {
        this.cartas = cartas.filter((carta) => !!carta.idCarta);
      },
      error: (error) => {
        console.error('Error al cargar las cartas del formulario:', error);
        this.cartas = [];
      },
    });
  }

  public generarPlantilla(): void {
    this.addMensaje(`Plantilla generada (${this.cartaSeleccionada}, ${this.tipoHoja}).`);
  }

  private seedComponentValues(): void {
    for (const seccion of this.secciones) {
      for (const componente of this.getComponentList(seccion.componentesIzq)) {
        this.seedComponente(componente);
      }
      for (const componente of this.getComponentList(seccion.componentesCent)) {
        this.seedComponente(componente);
      }
      for (const componente of this.getComponentList(seccion.componentesDer)) {
        this.seedComponente(componente);
      }
    }
  }

  private seedComponente(componente: ComponenteBaseEntity): void {
    const key = this.componentKey(componente);
    if (key in this.componentValues) {
      return;
    }

    const defaultValue = getFieldPayloadValue(componente.valor);
    if (this.asBool(componente.checkBoxType)) {
      this.componentValues[key] = defaultValue === true || defaultValue === 'true';
      return;
    }

    this.componentValues[key] =
      defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : '';
  }

  private createComponent(partial: {
    id: string;
    nombre: string;
    tipoComponente: string;
    valor?: string;
    items?: Array<{ label: string; value: string }>;
    textType?: 'true';
    textAreaType?: 'true';
    checkBoxType?: 'true';
    listBoxType?: 'true';
  }): ComponenteBaseEntity {
    return {
      cambiado: 'false',
      observadores: '',
      id: partial.id,
      nombre: partial.nombre,
      tipoDato: 'string',
      tipoComponente: partial.tipoComponente,
      descripcion: partial.nombre,
      valor: { class: 'java.lang.String', value: partial.valor ?? '' },
      ultimoId: '0',
      obligatorio: 'false',
      obligatorioFuncional: 'false',
      readOnly: 'false',
      guardado: 'false',
      cumpleValidaciones: 'true',
      opcionExtra: 'false',
      integerType: 'false',
      textType: partial.textType ?? 'false',
      dateType: 'false',
      separadorType: 'false',
      checkBoxType: partial.checkBoxType ?? 'false',
      textAreaType: partial.textAreaType ?? 'false',
      listBoxType: partial.listBoxType ?? 'false',
      listBoxCustomizedType: 'false',
      radioButtonType: 'false',
      listCompuestaType: 'false',
      grillaType: 'false',
      labelType: 'false',
      cargaMasivaType: 'false',
      mailType: 'false',
      searchButtonType: 'false',
      refreshButtonType: 'false',
      saveButtonType: 'false',
      linkType: 'false',
      linkToAFormType: 'false',
      linkFormToIfacesType: 'false',
      validacionesExpresiones: '',
      style: '',
      styleClass: '',
      styleContenedor: '',
      styleClassContenedor: '',
      columnClasses: 'columnaAlineacionVertical1,columnaAlineacionVertical2',
      claseEstilo: '',
      visible: 'true',
      filtro: 'false',
      relacionObservadorColumna: '',
      tablaDetalleType: 'false',
      richTextType: 'false',
      estaSujeto: 'false',
      esOrigenValidacion: 'false',
      componentesRelacionados: '',
      componentesNuevaValidacionEntreComponentes: '',
      arbolesExpresionNuevaValidacionEntreComponentes: '',
      operadorAritmetico: '',
      items: partial.items,
    };
  }

  private normalizarFormularioInput(
    value: FormularioJSONEntity | FormularioConsultaJSONEntity | unknown,
  ): FormularioJSONEntity | undefined {
    const payload = this.extractPayload(value);

    if (!payload || typeof payload !== 'object') {
      return undefined;
    }

    if (this.hasSeccionesFormulario(payload)) {
      return payload as FormularioJSONEntity;
    }

    if (!this.hasSeccionesFormularioConsulta(payload)) {
      return undefined;
    }

    const consulta = payload as FormularioConsultaJSONEntity;
    return {
      ...(consulta as unknown as Omit<FormularioJSONEntity, 'seccionesFormulario'>),
      seccionesFormulario: consulta.seccionesFormularioConsulta,
    };
  }

  private extractPayload(value: unknown): unknown {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return undefined;
      }
    }

    if (!value || typeof value !== 'object') {
      return value;
    }

    const raw = value as Record<string, unknown>;

    if (raw['respuesta'] !== undefined) {
      return this.extractPayload(raw['respuesta']);
    }

    const nestedPayload = raw['formulario'] ?? raw['data'] ?? raw['resultado'];
    if (nestedPayload !== undefined) {
      return this.extractPayload(nestedPayload);
    }

    return value;
  }

  private hasSeccionesFormulario(
    payload: unknown,
  ): payload is { seccionesFormulario: SeccionesFormularioEntity } {
    return !!payload && typeof payload === 'object' && 'seccionesFormulario' in payload;
  }

  private hasSeccionesFormularioConsulta(
    payload: unknown,
  ): payload is { seccionesFormularioConsulta: SeccionesFormularioEntity } {
    return !!payload && typeof payload === 'object' && 'seccionesFormularioConsulta' in payload;
  }

  ngAfterViewChecked(): void {
    this.padre?.refrescarAltura?.();
  }
}
