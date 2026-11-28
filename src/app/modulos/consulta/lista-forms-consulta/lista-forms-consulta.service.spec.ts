import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { ListaFormulariosConsultaService } from './lista-forms-consulta.service';

describe('ListaFormulariosConsultaService', () => {
  let service: ListaFormulariosConsultaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ListaFormulariosConsultaService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
