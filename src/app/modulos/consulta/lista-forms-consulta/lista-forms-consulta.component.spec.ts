import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListaFormsConsultaComponent } from './lista-forms-consulta.component';

describe('ListaFormsConsultaComponent', () => {
  let component: ListaFormsConsultaComponent;
  let fixture: ComponentFixture<ListaFormsConsultaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaFormsConsultaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaFormsConsultaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
