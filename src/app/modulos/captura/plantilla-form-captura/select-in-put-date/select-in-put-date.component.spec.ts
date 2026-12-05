import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SelectInPutDateComponent } from './select-in-put-date.component';

describe('SelectInPutDateComponent', () => {
  let component: SelectInPutDateComponent;
  let fixture: ComponentFixture<SelectInPutDateComponent>;
  // 2026-12-04 00:00:00 en Bogotá.
  const TS = Date.UTC(2026, 11, 4, 5, 0, 0);

  function crear(entidad: object): void {
    fixture = TestBed.createComponent(SelectInPutDateComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('selectInPutDateEntity', entidad);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectInPutDateComponent],
    }).compileComponents();
  });

  it('should create', () => {
    crear({});
    expect(component).toBeTruthy();
  });

  it('muestra el timestamp del backend como fecha y lo conserva en el formulario', () => {
    const entidad = { valor: { class: 'java.util.Date', value: TS } };
    crear(entidad);
    expect(component.dateValue?.getDate()).toBe(4);
    expect(entidad.valor.value).toBe(TS);
  });

  it('normaliza a timestamp una fecha que llega como cadena ISO', () => {
    const entidad: Record<string, unknown> = { valor: { class: 'string', '': '2026-12-04' } };
    crear(entidad);
    expect((entidad['valor'] as Record<string, unknown>)['']).toBe(TS);
  });

  it('guarda como timestamp la fecha que escoge el usuario', () => {
    const entidad: Record<string, unknown> = { valorDefecto: { class: 'string', '': '' } };
    crear(entidad);
    component.updateDateValue(new Date(2026, 11, 4));
    expect((entidad['valor'] as Record<string, unknown>)['']).toBe(TS);
    component.updateDateValue(null);
    expect((entidad['valor'] as Record<string, unknown>)['']).toBeNull();
  });
});
