import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MAT_DATE_FORMATS, DateAdapter } from '@angular/material/core';
import { PlantillaFormCapturaComponent } from '../plantilla-form-captura.component';
import { SelectInPutDateEntity } from '../../../../entidades/forms-captura/select-in-put-date.entity';
import { FormsModule } from '@angular/forms';
import { CustomDateAdapter } from '../../../../utilidades/custom-date-adapter';
import {
  asignarValorCampo,
  getFieldPayloadValue,
} from '../../../../utilidades/field-value.util';
import {
  aTimestamp,
  fechaATimestamp,
  timestampAFecha,
  ValorFechaEntrada,
} from '../../../../utilidades/fecha.util';

// Configuración del formato de fecha
export const MY_DATE_FORMATS = {
  parse: {
    dateInput: 'input',
  },
  display: {
    dateInput: 'input',
    monthYearLabel: 'MMM YYYY',
    dateA11yLabel: 'LL',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};

@Component({
  selector: 'frm-select-in-put-date',
  imports: [MatDatepickerModule, MatInputModule, MatFormFieldModule, FormsModule],
  providers: [
    { provide: DateAdapter, useClass: CustomDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: MY_DATE_FORMATS },
  ],
  templateUrl: './select-in-put-date.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './select-in-put-date.component.scss',
})
export class SelectInPutDateComponent {
  @Input() public selectInPutDateEntity?: SelectInPutDateEntity;
  @Input() public verFormularioCmp?: PlantillaFormCapturaComponent;
  public dateValue: Date | null = null;

  public constructor() {}

  public ngOnInit(): void {
    // El backend envía la fecha como timestamp (ms epoch, Java 11). Por
    // compatibilidad también se acepta una cadena ISO8601 o un timestamp en texto.
    const valorActual = getFieldPayloadValue(this.selectInPutDateEntity?.valor);
    const valorDefecto = getFieldPayloadValue(this.selectInPutDateEntity?.valorDefecto);
    const tieneValor = valorActual !== undefined && valorActual !== null && valorActual !== '';
    const timestamp = aTimestamp((tieneValor ? valorActual : valorDefecto) as ValorFechaEntrada);
    this.dateValue = timestampAFecha(timestamp);

    // En el objeto del formulario la fecha queda como timestamp: si no trae
    // 'valor' se toma el valor por defecto (mismo criterio que InPutText) y si
    // llegó como cadena ISO se normaliza a timestamp.
    if (this.selectInPutDateEntity && timestamp !== null && valorActual !== timestamp) {
      asignarValorCampo(this.selectInPutDateEntity, timestamp);
    }
    console.debug('Initial date value:', this.dateValue, 'timestamp:', timestamp);
  }

  public updateDateValue(fecha: Date | null) {
    // Se usa el valor emitido por ngModelChange: no depende del orden en que
    // Angular actualiza 'dateValue' a través del two-way binding.
    this.dateValue = fecha instanceof Date && !isNaN(fecha.getTime()) ? fecha : null;
    // La vista trabaja con Date (YYYY-MM-DD); el formulario guarda el timestamp.
    asignarValorCampo(this.selectInPutDateEntity, fechaATimestamp(this.dateValue));
    console.debug('Updated date value:', getFieldPayloadValue(this.selectInPutDateEntity?.valor));
  }

  public get matLabelClasses(): string {
    return this.obtenerColumnClasses()[0] ?? '';
  }

  public get matInputClasses(): string {
    const classes = this.obtenerColumnClasses();
    // Backward compatibility: if only one class is sent, keep applying it to input.
    return classes[1] ?? classes[0] ?? '';
  }

  private obtenerColumnClasses(): string[] {
    const columnClasses = this.selectInPutDateEntity?.columnClasses;

    if (!columnClasses) {
      return [];
    }

    return columnClasses
      .split(',')
      .map((cssClass) => cssClass.trim())
      .filter((cssClass) => cssClass.length > 0);
  }
}
