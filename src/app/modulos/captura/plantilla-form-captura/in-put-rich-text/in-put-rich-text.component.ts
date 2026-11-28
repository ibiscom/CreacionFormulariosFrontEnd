import {
  Component,
  Input,
  Inject,
  PLATFORM_ID,
  OnInit,
  OnDestroy,
  ElementRef,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import type { ClassicEditor, EditorConfig } from 'ckeditor5';
import { cargarEditorClasico } from '../../../../utilidades/ckeditor.util';
import { PlantillaFormCapturaComponent } from '../plantilla-form-captura.component';
import { InPutRichTextEntity } from '../../../../entidades/forms-captura/in-put-rich-text.entity';
import { asignarValorCampo, getFieldPayloadValue } from '../../../../utilidades/field-value.util';

@Component({
  selector: 'frm-in-put-rich-text',
  imports: [CKEditorModule, MatFormFieldModule, MatInputModule],
  templateUrl: './in-put-rich-text.component.html',
  styleUrl: './in-put-rich-text.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  host: { ngSkipHydration: '' },
})
export class InPutRichTextComponent implements OnInit, OnDestroy {
  @Input() public inPutRichTextEntity?: InPutRichTextEntity;
  @Input() public verFormularioCmp?: PlantillaFormCapturaComponent;

  public editorData: string = '';
  public editor?: typeof ClassicEditor;
  public editorConfig: EditorConfig = {};
  public isBrowser: boolean = false; // Inicializar en false para seguridad de SSR
  public capturedData: string = '';
  private editorResizeObserver?: ResizeObserver;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private hostElementRef: ElementRef<HTMLElement>,
    private cdr: ChangeDetectorRef,
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  async ngOnInit(): Promise<void> {
    console.debug('Input Rich Text:', this.inPutRichTextEntity);
    this.editorData = String(getFieldPayloadValue(this.inPutRichTextEntity?.valor) ?? '');

    // Solo cargar CKEditor en el lado del navegador
    if (this.isBrowser) {
      try {
        const { editor, config } = await cargarEditorClasico();
        this.editorConfig = config;
        this.editor = editor;
        this.cdr.markForCheck();
      } catch (err) {
        console.error('CKEditor load failed, falling back to textarea', err);
        this.editor = undefined;
      }
    }
  }

  public updateValue(value: string): void {
    this.editorData = value;
    asignarValorCampo(this.inPutRichTextEntity, value);
  }

  public onReady(editorInstance: any) {
    console.debug('Editor is ready to use!', editorInstance);
    this.capturedData = editorInstance.getData();
    this.applyEditorLayout(editorInstance);
  }

  public onEditorChange($event: any) {
    this.capturedData = $event.editor.getData();
    asignarValorCampo(this.inPutRichTextEntity, this.capturedData);
    //console.debug('Editor data changed:', this.capturedData);
  }

  ngOnDestroy(): void {
    this.editorResizeObserver?.disconnect();
    this.editorResizeObserver = undefined;
  }

  public sanitizedStyle(): string | undefined {
    const raw = this.inPutRichTextEntity?.style;
    return raw;
  }

  public sanitizedContainerStyle(): string | undefined {
    const raw = this.inPutRichTextEntity?.styleContenedor as string | undefined;
    console.debug('Container style:', raw);
    return raw;
  }

  private applyEditorLayout(editorInstance: any): void {
    if (!this.isBrowser) {
      return;
    }

    requestAnimationFrame(() => {
      const editableElement = editorInstance?.ui?.getEditableElement?.() as HTMLElement | null;
      const toolbarElement = editorInstance?.ui?.view?.toolbar?.element as HTMLElement | null;
      const editorElement = editableElement?.closest('.ck-editor') as HTMLElement | null;
      const editorMainElement = editableElement?.closest('.ck-editor__main') as HTMLElement | null;
      const editorTopElement = toolbarElement?.closest('.ck-editor__top') as HTMLElement | null;
      const stickyPanelElement = toolbarElement?.closest('.ck-sticky-panel') as HTMLElement | null;
      const stickyPanelContentElement = toolbarElement?.closest(
        '.ck-sticky-panel__content',
      ) as HTMLElement | null;
      const richTextFieldElement = this.hostElementRef.nativeElement.querySelector(
        '.rich-text-field',
      ) as HTMLElement | null;

      const setElementWidth = (element: HTMLElement | null, width: string): void => {
        if (!element) {
          return;
        }

        element.style.display = 'block';
        element.style.setProperty('width', width, 'important');
        element.style.setProperty('max-width', width, 'important');
        element.style.setProperty('box-sizing', 'border-box', 'important');
      };

      const syncWidths = (): void => {
        const widthSource = richTextFieldElement ?? editorElement ?? editableElement;
        const sourceRect = widthSource?.getBoundingClientRect();
        const sourceWidth = sourceRect ? Math.floor(sourceRect.width) : 0;
        if (sourceWidth <= 0) {
          return;
        }

        const syncedWidth = `${sourceWidth}px`;

        setElementWidth(editorElement, syncedWidth);
        setElementWidth(editorTopElement, syncedWidth);
        setElementWidth(stickyPanelElement, syncedWidth);
        setElementWidth(stickyPanelContentElement, syncedWidth);
        setElementWidth(editorMainElement, syncedWidth);
        setElementWidth(toolbarElement, syncedWidth);
        setElementWidth(editableElement, syncedWidth);

        if (editableElement) {
          editableElement.style.setProperty('padding-left', '0', 'important');
          editableElement.style.setProperty('padding-right', '0', 'important');
        }

        if (toolbarElement) {
          toolbarElement.style.setProperty('flex-wrap', 'wrap', 'important');
        }
      };

      syncWidths();

      this.editorResizeObserver?.disconnect();
      this.editorResizeObserver = new ResizeObserver(() => {
        syncWidths();
      });

      if (richTextFieldElement) {
        this.editorResizeObserver.observe(richTextFieldElement);
      } else if (editorElement) {
        this.editorResizeObserver.observe(editorElement);
      }
    });
  }
}
