# Despliegue en IIS, Apache o nginx

La aplicación se despliega como **sitio estático** (HTML + JS + CSS). No se necesita Node.js en el servidor.

## 1. Generar la build

```bash
npm run build:static
```

La salida queda en `dist/CreacionFormulariosFrontEnd-static/browser/`. **Ese es el contenido que se copia al servidor**: `index.html`, bundles `*.js`/`*.css`, `ckeditor5.css`, y además `web.config` (IIS) y `.htaccess` (Apache), que se incluyen solos.

### En una subcarpeta (ej. `https://servidor/CreacionFormularios/`)

```bash
npm run build:static -- --base-href /CreacionFormularios/
```

La barra inicial y la final son obligatorias. El `web.config` y el `.htaccess` funcionan igual en una subcarpeta. En nginx hay que ajustar el `location` (ver abajo).

> Desde Git Bash en Windows: anteponer `MSYS_NO_PATHCONV=1`, porque si no, Git Bash convierte `/CreacionFormularios/` en una ruta de Windows. En CMD o PowerShell no hace falta.

## 2. El API: proxy inverso de `/apiForms`

El front llama al backend con la ruta relativa `/apiForms/rs/v1/...` (`creacionFormulariosApiUrl` en `src/environments/environment.ts`). El servidor web debe reenviarla al backend quitando el prefijo `/apiForms`, igual que hace `proxy.conf.js` con `ng serve`:

```
/apiForms/rs/v1/form/getForm  ->  https://<backend>/CreacionFormularios/rs/v1/form/getForm
```

- La ruta empieza en `/`, así que **el proxy va en la raíz del sitio** aunque la app esté en una subcarpeta.
- Al pasar por el mismo origen no hay problemas de CORS, y el certificado autofirmado del backend lo gestiona el servidor web, no el navegador.
- La URL del backend cambia por ambiente: ajustarla en el archivo de cada servidor. La de los ejemplos (`https://192.168.1.104:7432/CreacionFormularios/`) es la de desarrollo.

## 3. Configuración por servidor

Las tres configuraciones hacen lo mismo:
1. **Fallback de rutas**: una URL como `/captura/ver-form-captura/123` no es un archivo, así que se responde con `index.html` y Angular resuelve la ruta. Sin esto, recargar la página o abrir un enlace directo (por ejemplo desde un iframe de IBPM) da 404.
2. **Proxy de `/apiForms`** al backend.
3. **`index.html` sin caché**, para que tras cada despliegue el navegador cargue los bundles nuevos.

### IIS — `iis/web.config`

1. Instalar **URL Rewrite** y, para el proxy, **Application Request Routing (ARR)**.
2. En IIS Manager: servidor > *Application Request Routing Cache* > *Server Proxy Settings* > marcar **Enable proxy**.
3. Copiar el contenido de la build al sitio o aplicación.
4. En el `web.config` desplegado, **descomentar la regla `API CreacionFormularios`** y poner la URL del backend.

Si la app se monta como *aplicación* dentro de un sitio (subcarpeta), la regla del proxy debe ir en el `web.config` del **sitio raíz**, porque la ruta `/apiForms` está en la raíz.

### Apache — `apache/.htaccess` + `apache/creacion-formularios.conf`

1. Habilitar módulos: `a2enmod rewrite headers proxy proxy_http ssl` (Debian/Ubuntu) o su equivalente en `httpd.conf`.
2. Copiar el contenido de la build al `DocumentRoot`. El `.htaccess` ya viene incluido: el fallback y la caché.
3. Usar `creacion-formularios.conf` como base del VirtualHost: el proxy de `/apiForms` y `AllowOverride All`. El proxy va en el VirtualHost porque `ProxyPass` no se permite dentro de `.htaccess`.

### nginx — `nginx/creacion-formularios.conf`

1. Copiar el contenido de la build a `root` (`/var/www/creacion-formularios` en el ejemplo).
2. Copiar el `.conf` a `/etc/nginx/conf.d/`, ajustar `server_name` y `proxy_pass`, y ejecutar `nginx -t && nginx -s reload`.
3. Para una subcarpeta (`--base-href /CreacionFormularios/`), copiar la build a `/var/www/creacion-formularios/CreacionFormularios/` y cambiar el fallback por:
   ```nginx
   location /CreacionFormularios/ {
       try_files $uri $uri/ /CreacionFormularios/index.html;
   }
   ```
   y el `location = /index.html` por `location = /CreacionFormularios/index.html`.

nginx ignora el `web.config` y el `.htaccess` que vienen en la build; se pueden dejar o borrar.

## 4. Verificación tras desplegar

- Abrir una ruta profunda directamente (por ejemplo `/captura/lista-forms-captura`) y **recargar con F5**: debe cargar la pantalla, no un 404.
- En las herramientas de desarrollo > Red: las llamadas a `/apiForms/rs/v1/...` deben responder del backend (no 404/502), y `index.html` debe traer `Cache-Control: no-cache`.
- Embebida en IBPM: el servidor **no** debe enviar `X-Frame-Options: DENY`/`SAMEORIGIN` ni `Content-Security-Policy: frame-ancestors` restrictivo, porque IBPM carga los formularios en un iframe.

## Nota: build SSR

`npm run build` sigue generando la build con SSR y prerender (`dist/CreacionFormulariosFrontEnd/`, que requiere Node.js con `server.ts`). **No sirve para IIS, Apache ni nginx**: para esos servidores usar siempre `npm run build:static`.
