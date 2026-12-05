import { TestBed } from '@angular/core/testing';
import { DetalleNavegacionService, ContextoFormularioDetalle } from './detalle-navegacion.service';
import { FormularioJSONEntity } from '../entidades/forms-captura/formulario-json.entity';
import { TableDetailsEntity } from '../entidades/forms-captura/table-details.entity';

describe('DetalleNavegacionService', () => {
  let service: DetalleNavegacionService;

  const contexto = (url: string, formularioPadre?: FormularioJSONEntity): ContextoFormularioDetalle => ({
    tablaDetalle: {} as TableDetailsEntity,
    nombreFormularioDetalle: 'formHijo',
    modo: 'nuevo',
    edicion: false,
    idRegistroPadre: null,
    identificador: null,
    indiceTemporal: null,
    urlRetorno: url,
    formularioPadre,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DetalleNavegacionService);
  });

  it('apila contextos y al cerrar deja el formulario padre para restaurarlo una sola vez', () => {
    const padre = { titulo: 'Padre' } as FormularioJSONEntity;
    service.abrir(contexto('/captura/diligenciar-form-captura/p', padre));
    service.abrir(contexto('/detalle/plantilla-form-detalle'));

    expect(service.cerrar()).toBe('/detalle/plantilla-form-detalle');
    expect(service.cerrar()).toBe('/captura/diligenciar-form-captura/p');
    expect(service.contextoActual()).toBeUndefined();

    expect(service.restaurarFormulario('/captura/diligenciar-form-captura/p')).toBe(padre);
    expect(service.restaurarFormulario('/captura/diligenciar-form-captura/p')).toBeUndefined();
  });
});
