import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListaFormsCapturaComponent } from './lista-forms-captura.component';

describe('ListaFormsCapturaComponent', () => {
  let component: ListaFormsCapturaComponent;
  let fixture: ComponentFixture<ListaFormsCapturaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaFormsCapturaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaFormsCapturaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
