export interface ParamsFormHTMEntity {
  idFormulario: string;
  tipoFormulario: string;
  numHerramienta: number;
  cadenaRepresentacion: string;
  objetosWorkflow: ObjetoWorkflowHTMEntity;
  // Datos de la tarea (requeridos por endTask / ToolFormEngineDTO).
  nombreW?: string;
  numTarea?: number | null;
  nombreTarea?: string;
  numRepeticionTarea?: number | null;
  instancia?: string;
  simulacion?: boolean;
}

export interface ObjetoWorkflowHTMEntity {
  [key: string]: string;
}
