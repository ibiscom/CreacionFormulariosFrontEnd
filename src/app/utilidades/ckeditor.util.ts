import type { ClassicEditor, EditorConfig } from 'ckeditor5';

/** Bundle de estilos de CKEditor declarado en angular.json con `inject: false`. */
const CKEDITOR_STYLES_HREF = 'ckeditor5.css';

export interface EditorClasicoCargado {
  editor: typeof ClassicEditor;
  config: EditorConfig;
}

let cargaEnCurso: Promise<EditorClasicoCargado> | undefined;

/**
 * Carga perezosa de CKEditor 5 (paquete `ckeditor5`) con el mismo conjunto de plugins y
 * barra de herramientas que traía `@ckeditor/ckeditor5-build-classic`, que fue descontinuado.
 * Solo debe invocarse en el navegador (isPlatformBrowser): CKEditor manipula el DOM.
 */
export function cargarEditorClasico(): Promise<EditorClasicoCargado> {
  cargaEnCurso ??= importarEditor().catch((err: unknown) => {
    cargaEnCurso = undefined;
    throw err;
  });
  return cargaEnCurso;
}

async function importarEditor(): Promise<EditorClasicoCargado> {
  cargarEstilos();

  const [ck, { default: traduccionesEs }] = await Promise.all([
    import('ckeditor5'),
    import('ckeditor5/translations/es.js'),
  ]);

  return {
    editor: ck.ClassicEditor,
    config: {
      licenseKey: 'GPL',
      language: 'es',
      translations: [traduccionesEs],
      plugins: [
        ck.Essentials,
        ck.Autoformat,
        ck.BlockQuote,
        ck.Bold,
        ck.Italic,
        ck.Heading,
        ck.Image,
        ck.ImageCaption,
        ck.ImageStyle,
        ck.ImageToolbar,
        ck.ImageInsertViaUrl,
        ck.Indent,
        ck.Link,
        ck.List,
        ck.MediaEmbed,
        ck.Paragraph,
        ck.PasteFromOffice,
        ck.Table,
        ck.TableToolbar,
        ck.TextTransformation,
      ],
      toolbar: [
        'undo',
        'redo',
        '|',
        'heading',
        '|',
        'bold',
        'italic',
        '|',
        'link',
        'insertImage',
        'insertTable',
        'blockQuote',
        'mediaEmbed',
        '|',
        'bulletedList',
        'numberedList',
        'outdent',
        'indent',
      ],
      image: {
        toolbar: [
          'imageStyle:inline',
          'imageStyle:block',
          'imageStyle:side',
          '|',
          'toggleImageCaption',
          'imageTextAlternative',
        ],
      },
      table: {
        contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'],
      },
    },
  };
}

function cargarEstilos(): void {
  if (document.querySelector(`link[href="${CKEDITOR_STYLES_HREF}"]`)) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = CKEDITOR_STYLES_HREF;
  document.head.appendChild(link);
}
