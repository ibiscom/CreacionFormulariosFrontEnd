import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { FormularioJSONEntity } from '../../../entidades/forms-captura/formulario-json.entity';

@Injectable({
  providedIn: 'root',
})
export class PlantillaFormCapturaService {
  constructor(private http: HttpClient) {}

  public getFormulario(formName: string): Observable<unknown> {
    return this.http.get<unknown>(
      `${environment.creacionFormulariosApiUrl}/form/getForm?formName=${formName}`,
    );
  }

  public guardarFormulario(formData: FormularioJSONEntity): Observable<unknown> {
    return this.http.post<unknown>(
      `${environment.creacionFormulariosApiUrl}/form/saveForm`,
      formData,
    );
  }
}
