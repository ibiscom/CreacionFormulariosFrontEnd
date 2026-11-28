import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { CookieService } from 'ngx-cookie-service';

import {
  COOKIE_USUARIO_IBPM,
  USUARIO_POR_DEFECTO,
  UsuarioSesionService,
} from './usuario-sesion.service';

describe('UsuarioSesionService', () => {
  let cookies: Record<string, string>;

  function crearServicio(plataforma: 'browser' | 'server' = 'browser'): UsuarioSesionService {
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: plataforma },
        { provide: CookieService, useValue: { get: (nombre: string) => cookies[nombre] ?? '' } },
      ],
    });
    return TestBed.inject(UsuarioSesionService);
  }

  beforeEach(() => {
    cookies = {};
    spyOn(console, 'warn');
  });

  it('retorna el usuario de la cookie de IBPM', () => {
    cookies[COOKIE_USUARIO_IBPM] = ' jperez ';
    expect(crearServicio().obtenerUsuario()).toBe('jperez');
  });

  it('usa el usuario por defecto si la cookie no existe', () => {
    const servicio = crearServicio();
    expect(servicio.obtenerUsuarioCookie()).toBeNull();
    expect(servicio.obtenerUsuario()).toBe(USUARIO_POR_DEFECTO);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it('no lee cookies fuera del navegador (SSR)', () => {
    cookies[COOKIE_USUARIO_IBPM] = 'jperez';
    const servicio = crearServicio('server');
    expect(servicio.obtenerUsuarioCookie()).toBeNull();
    expect(servicio.obtenerUsuario()).toBe(USUARIO_POR_DEFECTO);
  });
});
