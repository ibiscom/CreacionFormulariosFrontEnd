import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PlantillaFormCapturaComponent } from '../plantilla-form-captura.component';

import { VisorComponent } from './visor.component';

describe('Visor', () => {
  let component: VisorComponent;
  let fixture: ComponentFixture<VisorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VisorComponent],
      providers: [{ provide: PlantillaFormCapturaComponent, useValue: {} }],
    }).compileComponents();

    fixture = TestBed.createComponent(VisorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
