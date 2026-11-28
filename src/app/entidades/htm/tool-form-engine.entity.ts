import { FormularioJSONEntity } from '../forms-captura/formulario-json.entity';
import { ObjetoWorkflowHTMEntity } from './params-form-htm.entity';

/**
 * Equivalente front del DTO de backend `ToolFormEngineDTO`
 * (htm.aplicacion.control.spring.model.ToolFormEngineDTO).
 * Es el cuerpo esperado por `POST /formHTM/endTask?userName=...`.
 */
export interface ToolFormEngineEntity {
  /** Nombre del proceso */
  nombreW: string;
  /** Número de la tarea */
  numTarea: number | null;
  /** Nombre de la tarea */
  nombreTarea: string;
  /** Número de repetición de la tarea */
  numRepeticionTarea: number | null;
  /** Número de instancia del proceso */
  instancia: string;
  /** Número de la herramienta */
  numHerramienta: number | null;
  /** Identificador del formulario */
  idFormulario: string;
  /** Tipo de formulario */
  tipoFormulario: string;
  /** Indica si la tarea se ejecuta en modo simulación */
  simulacion: boolean;
  /** Mapa con la lista de los objetos workflow */
  objetosWorkflow: ObjetoWorkflowHTMEntity;
  /**
   * Formulario de captura con la información de la pantalla
   * (backend: formulario.objetos.Formulario, el mismo objeto que retorna loadForm).
   */
  formulario: FormularioJSONEntity;
}
