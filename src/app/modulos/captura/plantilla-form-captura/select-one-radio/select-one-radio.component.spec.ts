import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SelectOneRadioComponent } from './select-one-radio.component';

describe('SelectOneRadioComponent', () => {
  let component: SelectOneRadioComponent;
  let fixture: ComponentFixture<SelectOneRadioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectOneRadioComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectOneRadioComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('selectOneRadioEntity', {});
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
