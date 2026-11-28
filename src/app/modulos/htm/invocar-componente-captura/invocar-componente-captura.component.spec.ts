import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { InvocarComponenteCapturaComponent } from './invocar-componente-captura.component';

describe('InvocarComponenteCapturaComponent', () => {
  let component: InvocarComponenteCapturaComponent;
  let fixture: ComponentFixture<InvocarComponenteCapturaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvocarComponenteCapturaComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(InvocarComponenteCapturaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
