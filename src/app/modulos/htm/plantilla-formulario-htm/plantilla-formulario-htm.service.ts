import { Injectable } from '@angular/core';
import { FrmResponseEntity } from '../../../entidades/backend/frm-response.entity';
import { FormularioJSONEntity } from '../../../entidades/forms-captura/formulario-json.entity';
import { Observable, of } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ParamsFormHTMEntity } from '../../../entidades/htm/params-form-htm.entity';
import { ToolFormEngineEntity } from '../../../entidades/htm/tool-form-engine.entity';
import { UsuarioSesionService } from '../../../utilidades/usuario-sesion.service';


@Injectable({
  providedIn: 'root',
})
export class PlantillaFormularioHtmService {

   
  constructor(
    private http: HttpClient,
    private usuarioSesion: UsuarioSesionService,
  ) {}

  /**
   * Guarda el formulario diligenciado desde HTM sin terminar la tarea.
   * Recibe el mismo ToolFormEngineDTO que endTask.
   */
  public guardarFormularioHTM(toolFormEngine: ToolFormEngineEntity): Observable<FrmResponseEntity<any>> {
    const userName = this.usuarioSesion.obtenerUsuario();
    return this.http.post<FrmResponseEntity<any>>(
      `${environment.creacionFormulariosApiUrl}/formHTM/saveForm`,
      toolFormEngine,
      { params: { userName } },
    );
  }

  public editarFormularioHTM(formulario: FormularioJSONEntity) : Observable<FrmResponseEntity<any>> {
    return of({
      success: true,
      message: 'Formulario editado.',
      data: '',
    } as unknown as FrmResponseEntity<string>); 
    //TODO: Descomentar cuando se tenga el endpoint de edición de formulario normal HTM
    return this.http.put<FrmResponseEntity<any>>(
      `${environment.creacionFormulariosApiUrl}/form/updateForm`,
      formulario
    );
  }

  public eliminarRegistroFormularioHTM(formulario: FormularioJSONEntity) : Observable<FrmResponseEntity<any>> {
    return of({
      success: true,
      message: 'Formulario eliminado.',
      data: '',
    } as unknown as FrmResponseEntity<string>); 
    //TODO: Descomentar cuando se tenga el endpoint de eliminación de formulario normal HTM (se tiene que pasar el id del formulario a eliminar antes de llamar el metodo)
    return this.http.delete<FrmResponseEntity<any>>(
      `${environment.creacionFormulariosApiUrl}/form/deleteForm/${formulario.id }}`
    );
  }

  /**
   * Construye el cuerpo (ToolFormEngineDTO) esperado por endTask y saveForm a partir de los
   * parametros con los que se invoco el formulario desde HTM y del formulario diligenciado.
   */
  public construirToolFormEngine(
    formulario: FormularioJSONEntity,
    params?: ParamsFormHTMEntity,
  ): ToolFormEngineEntity {
    return {
      nombreW: params?.nombreW ?? '',
      numTarea: params?.numTarea ?? null,
      nombreTarea: params?.nombreTarea ?? '',
      numRepeticionTarea: params?.numRepeticionTarea ?? null,
      instancia: params?.instancia ?? '',
      numHerramienta: params?.numHerramienta ?? null,
      idFormulario: params?.idFormulario ?? '',
      tipoFormulario: params?.tipoFormulario ?? '',
      simulacion: params?.simulacion ?? false,
      objetosWorkflow: params?.objetosWorkflow ?? {},
      formulario,
    };
  }

  public terminarFormulario(toolFormEngine: ToolFormEngineEntity): Observable<FrmResponseEntity<any>> {
    const userName = this.usuarioSesion.obtenerUsuario();
    return this.http.post<FrmResponseEntity<any>>(
      `${environment.creacionFormulariosApiUrl}/formHTM/endTask`,
      toolFormEngine,
      { params: { userName } },
    );
  }
}
