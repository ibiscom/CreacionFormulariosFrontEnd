import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { PlantillaFormDetalleComponent } from './plantilla-form-detalle.component';
import { DetalleNavegacionService } from '../../../utilidades/detalle-navegacion.service';
import { PlantillaFormCapturaService } from '../../captura/plantilla-form-captura/plantilla-form-captura.service';
import { TableDetailsEntity } from '../../../entidades/forms-captura/table-details.entity';
import { FormularioJSONEntity } from '../../../entidades/forms-captura/formulario-json.entity';
import { TablaDetalleService } from '../../captura/plantilla-form-captura/table-details/tabla-detalle.service';

function formularioDetalle(): FormularioJSONEntity {
  return {
    titulo: 'Hijo',
    descripcion: '',
    nuevo: 'true',
    edicion: 'true',
    eliminable: 'true',
    seccionesFormulario: {
      s1: {
        titulo: 'Datos',
        expandido: 'false',
        componentesIzq: {
          nombre: {
            nombre: 'Nombre',
            idColumna: 'Hijo|nombre',
            tipoComponente: 'InPutText',
            textType: 'true',
            visible: 'true',
            valor: { class: 'java.lang.String', '': '' },
          },
        },
        componentesCent: '',
        componentesDer: '',
      },
    },
  } as unknown as FormularioJSONEntity;
}

describe('PlantillaFormDetalleComponent', () => {
  let component: PlantillaFormDetalleComponent;
  let fixture: ComponentFixture<PlantillaFormDetalleComponent>;

  const configurar = async () => {
    await TestBed.configureTestingModule({
      imports: [PlantillaFormDetalleComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  };

  it('should create', async () => {
    await configurar();
    fixture = TestBed.createComponent(PlantillaFormDetalleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    expect(component).toBeTruthy();
    expect(component.contexto).toBeUndefined();
  });

  describe('abierto desde una tabla detalle', () => {
    let tabla: TableDetailsEntity;
    let navegacion: DetalleNavegacionService;
    let router: Router;

    beforeEach(async () => {
      await configurar();
      tabla = {
        nombre: 'Hijos',
        idColumna: 'Persona|hijos',
        columnaRelacion: 'Hijo|persona',
        nombresOrganizados: { '0': 'nombre' },
      } as unknown as TableDetailsEntity;
      navegacion = TestBed.inject(DetalleNavegacionService);
      router = TestBed.inject(Router);
      spyOn(router, 'navigateByUrl').and.resolveTo(true);
      spyOn(TestBed.inject(PlantillaFormCapturaService), 'getFormulario').and.callFake(() =>
        of({ respuesta: formularioDetalle() }),
      );
    });

    const abrir = (parcial: Record<string, unknown>) => {
      navegacion.abrir({
        tablaDetalle: tabla,
        nombreFormularioDetalle: 'formHijo',
        modo: 'nuevo',
        edicion: false,
        idRegistroPadre: null,
        identificador: null,
        indiceTemporal: null,
        urlRetorno: '/captura/diligenciar-form-captura/padre',
        ...parcial,
      });
      fixture = TestBed.createComponent(PlantillaFormDetalleComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    };

    const campoNombre = () =>
      (component.formulario.seccionesFormulario['s1'].componentesIzq as Record<string, any>)['nombre'];

    it('padre sin guardar: "Agregar" crea una fila temporal en la tabla y "Regresar" vuelve al padre', () => {
      abrir({});
      expect(component.formulario.titulo).toBe('Hijo');
      expect(component.tablaDetalleEnEdicion).toBeFalse();

      campoNombre().valor = { class: 'java.lang.String', '': 'Ana' };
      component.agregarDetalle();

      expect(tabla.valoresTemporales?.length).toBe(1);
      expect(tabla.valoresTemporales?.[0].valores).toEqual({ nombre: 'Ana' });
      expect(tabla.detallesASerAgregados?.[0]).toEqual({ 'Hijo|nombre': 'Ana' });
      expect(component.contexto?.modo).toBe('edicion');

      // Un segundo "Agregar" sobre el mismo registro lo actualiza, no lo duplica.
      campoNombre().valor = { class: 'java.lang.String', '': 'Ana María' };
      component.agregarDetalle();
      expect(tabla.valoresTemporales?.length).toBe(1);
      expect(tabla.valoresTemporales?.[0].valores['nombre']).toBe('Ana María');

      component.regresarAnteriorFormulario();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/captura/diligenciar-form-captura/padre');
    });

    it('modificar fila temporal: carga el formulario con los datos guardados', () => {
      tabla.valoresTemporales = [
        { identificador: null, valores: { nombre: 'Luis' }, datos: { 'Hijo|nombre': 'Luis' } },
      ];
      abrir({ modo: 'edicion', indiceTemporal: 0 });
      expect(campoNombre().valor['']).toBe('Luis');
    });

    it('padre guardado: carga el registro del servicio y lo guarda con Editar', fakeAsync(() => {
      const servicio = TestBed.inject(TablaDetalleService);
      const tablaGuardada = { ...tabla, edicion: 'true', identificadorForaneo: 9 } as TableDetailsEntity;
      let identificador: string | number = '';
      servicio.consultarDetalles(tablaGuardada, 9).subscribe((filas) => (identificador = filas[0].identificador!));
      tick(400);

      tabla = tablaGuardada;
      abrir({ modo: 'edicion', edicion: true, idRegistroPadre: 9, identificador });
      tick(400);
      expect(component.tablaDetalleEnEdicion).toBeTrue();
      expect(campoNombre().valor['']).toBe('nombre 1');

      campoNombre().valor = { class: 'java.lang.String', '': 'Cambiado' };
      component.editarFormulario();
      tick(400);

      let nombre: unknown;
      servicio.consultarDetalles(tablaGuardada, 9).subscribe((filas) => (nombre = filas[0].valores['nombre']));
      tick(400);
      expect(nombre).toBe('Cambiado');
      expect(component.mensajes[0]).toBe('El registro ha sido guardado satisfactoriamente');
    }));
  });
});
