import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { TableDetailsComponent } from './table-details.component';
import { TableDetailsEntity } from '../../../../entidades/forms-captura/table-details.entity';
import { DetalleNavegacionService } from '../../../../utilidades/detalle-navegacion.service';

function crearTabla(parcial: Partial<TableDetailsEntity> = {}): TableDetailsEntity {
  return {
    nombre: 'Hijos',
    tipoComponente: 'TablaDetalles',
    idColumna: 'Persona|hijos',
    columnaRelacion: 'Hijo|persona',
    nombreFormulario: 'formHijo',
    nombreFormularioEdicion: 'formHijoEdicion',
    nombresOrganizados: { '0': 'nombre', '1': 'edad' },
    nombresColumnas: { nombre: 'Nombre', edad: 'Edad' },
    pagSize: '2',
    ...parcial,
  } as unknown as TableDetailsEntity;
}

describe('TableDetailsComponent', () => {
  let component: TableDetailsComponent;
  let fixture: ComponentFixture<TableDetailsComponent>;
  let router: Router;
  let navegacion: DetalleNavegacionService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableDetailsComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TableDetailsComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    navegacion = TestBed.inject(DetalleNavegacionService);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('muestra las columnas en el orden de nombresOrganizados con sus títulos', () => {
    fixture.componentRef.setInput('tableDetailsEntity', crearTabla());
    fixture.detectChanges();
    expect(component.columnas).toEqual(['nombre', 'edad']);
    expect(component.titulos).toEqual(['Nombre', 'Edad']);
  });

  it('padre sin guardar: muestra las filas temporales paginadas y no edita en la tabla', () => {
    const tabla = crearTabla({
      valoresTemporales: [
        { identificador: null, valores: { nombre: 'Ana', edad: 3 } },
        { identificador: null, valores: { nombre: 'Luis', edad: 5 } },
        { identificador: null, valores: { nombre: 'Eva', edad: 7 } },
      ],
    });
    fixture.componentRef.setInput('tableDetailsEntity', tabla);
    fixture.detectChanges();

    expect(component.edicion).toBeFalse();
    expect(component.filasPagina.length).toBe(2);
    expect(component.totalPaginas).toBe(2);
    expect(fixture.nativeElement.querySelector('input[type="text"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ana');
  });

  it('el botón + abre el formulario de inserción con el contexto de la tabla', () => {
    const tabla = crearTabla();
    fixture.componentRef.setInput('tableDetailsEntity', tabla);
    fixture.detectChanges();

    component.agregar();

    const contexto = navegacion.contextoActual();
    expect(contexto?.nombreFormularioDetalle).toBe('formHijo');
    expect(contexto?.modo).toBe('nuevo');
    expect(contexto?.tablaDetalle).toBe(tabla);
    expect(router.navigate).toHaveBeenCalledWith(['/detalle/plantilla-form-detalle']);
  });

  it('seleccionar una fila temporal abre el formulario de edición con su posición', () => {
    const tabla = crearTabla({
      valoresTemporales: [
        { identificador: null, valores: { nombre: 'Ana' } },
        { identificador: null, valores: { nombre: 'Luis' } },
      ],
    });
    fixture.componentRef.setInput('tableDetailsEntity', tabla);
    fixture.detectChanges();

    component.seleccionar(component.filas[1]);

    const contexto = navegacion.contextoActual();
    expect(contexto?.nombreFormularioDetalle).toBe('formHijoEdicion');
    expect(contexto?.modo).toBe('edicion');
    expect(contexto?.indiceTemporal).toBe(1);
  });

  it('eliminar una fila temporal pide confirmación y la quita', () => {
    const tabla = crearTabla({
      valoresTemporales: [
        { identificador: null, valores: { nombre: 'Ana' } },
        { identificador: null, valores: { nombre: 'Luis' } },
      ],
      detallesASerAgregados: [{ 'Hijo|nombre': 'Ana' }, { 'Hijo|nombre': 'Luis' }],
    });
    fixture.componentRef.setInput('tableDetailsEntity', tabla);
    fixture.detectChanges();

    component.pedirConfirmacionEliminar(component.filas[0]);
    expect(tabla.valoresTemporales?.length).toBe(2);
    component.confirmarEliminar();

    expect(tabla.valoresTemporales?.map((f) => f.valores['nombre'])).toEqual(['Luis']);
    expect(tabla.detallesASerAgregados?.length).toBe(1);
  });

  it('padre guardado: consulta, elimina en el servicio y vuelve a consultar', fakeAsync(() => {
    fixture.componentRef.setInput(
      'tableDetailsEntity',
      crearTabla({ edicion: 'true', identificadorForaneo: 77 }),
    );
    fixture.detectChanges();
    tick(400);

    expect(component.edicion).toBeTrue();
    expect(component.filas.length).toBe(3);

    component.pedirConfirmacionEliminar(component.filas[0]);
    component.confirmarEliminar();
    tick(400);
    tick(400);

    expect(component.filas.length).toBe(2);
  }));

  it('en modo ver no permite agregar ni eliminar', () => {
    fixture.componentRef.setInput('tableDetailsEntity', crearTabla());
    fixture.componentRef.setInput('verFormularioCmp', { modo: 'ver' });
    fixture.detectChanges();
    expect(component.mostrarBotonAgregar).toBeFalse();
    expect(component.mostrarBotonEliminar).toBeFalse();
  });
});
