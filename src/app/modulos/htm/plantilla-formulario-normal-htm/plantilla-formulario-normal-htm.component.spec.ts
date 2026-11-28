import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { PlantillaFormularioNormalHtmComponent } from './plantilla-formulario-normal-htm.component';

describe('PlantillaFormularioNormalHtmComponent', () => {
  let component: PlantillaFormularioNormalHtmComponent;
  let fixture: ComponentFixture<PlantillaFormularioNormalHtmComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlantillaFormularioNormalHtmComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PlantillaFormularioNormalHtmComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
