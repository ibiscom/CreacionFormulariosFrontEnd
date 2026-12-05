import { Route } from '@angular/router';
import { routes } from './app.routes';

/** Rutas de entrada que IBPM y la propia aplicación esperan encontrar (fase 0 del plan de migración). */
describe('app.routes', () => {
  const rutasCompletas = (lista: Route[], prefijo = ''): string[] =>
    lista.flatMap((ruta) => {
      const actual = [prefijo, ruta.path].filter((parte) => parte).join('/');
      return [actual, ...rutasCompletas(ruta.children ?? [], actual)];
    });

  const disponibles = rutasCompletas(routes);

  [
    'captura/lista-forms-captura',
    'captura/modelar-form-captura',
    'captura/ver-form-captura/:id',
    'captura/diligenciar-form-captura/:id',
    'consulta/lista-forms-consulta',
    'consulta/modelar-form-consulta',
    'consulta/consultar-form-consulta/:id',
    'seleccion-tabla',
    'plantillas/crear-plantilla',
    'htm/invocar-componente-captura/:id',
    'htm/invocar-formulario-consulta/:id',
    'htm/invocar-formulario-evt-inicio/:id',
    'htm/plantilla-formulario-consulta-htm',
    'htm/plantilla-formulario-evt-inicio-htm',
    'htm/plantilla-formulario-detalle-normal-htm',
    'detalle/plantilla-form-detalle',
    'detalle/diligenciar-form-detalle',
  ].forEach((ruta) => {
    it(`should define the route ${ruta}`, () => {
      expect(disponibles).toContain(ruta);
    });
  });
});
