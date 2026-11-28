import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { InvocarFormularioConsultaComponent } from './invocar-formulario-consulta.component';

describe('InvocarFormularioConsultaComponent', () => {
  let component: InvocarFormularioConsultaComponent;
  let fixture: ComponentFixture<InvocarFormularioConsultaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvocarFormularioConsultaComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(InvocarFormularioConsultaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
