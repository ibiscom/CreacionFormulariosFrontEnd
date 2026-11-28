import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CookieService } from 'ngx-cookie-service';

/** Cookie que deja IBPM al iniciar sesión, con el usuario autenticado. */
export const COOKIE_USUARIO_IBPM = 'userName';

/**
 * Usuario usado cuando la cookie de IBPM no existe (por ejemplo, al abrir la app
 * directamente sin pasar por IBPM o durante el prerender/SSR).
 * TODO: Temporal mientras se define el mecanismo definitivo de autenticación.
 */
export const USUARIO_POR_DEFECTO = 'nmesau';

/**
 * Punto único para obtener el usuario de la sesión de IBPM.
 * Hoy se lee de la cookie `userName`; si cambia la fuente (token, header, etc.)
 * solo se debe ajustar este servicio.
 */
@Injectable({
  providedIn: 'root',
})
export class UsuarioSesionService {
  private readonly cookieService = inject(CookieService);
  private readonly esNavegador = isPlatformBrowser(inject(PLATFORM_ID));
  private avisoFallbackMostrado = false;

  /** Usuario de la cookie de IBPM, o `null` si no existe o no se puede leer (SSR). */
  public obtenerUsuarioCookie(): string | null {
    if (!this.esNavegador) {
      return null;
    }
    const usuario = this.cookieService.get(COOKIE_USUARIO_IBPM)?.trim();
    return usuario ? usuario : null;
  }

  /** Usuario de la sesión de IBPM, con {@link USUARIO_POR_DEFECTO} como respaldo. */
  public obtenerUsuario(): string {
    const usuario = this.obtenerUsuarioCookie();
    if (usuario) {
      return usuario;
    }
    if (this.esNavegador && !this.avisoFallbackMostrado) {
      this.avisoFallbackMostrado = true;
      console.warn(
        `No se encontró la cookie '${COOKIE_USUARIO_IBPM}' de IBPM; se usa el usuario por defecto '${USUARIO_POR_DEFECTO}'.`,
      );
    }
    return USUARIO_POR_DEFECTO;
  }
}
