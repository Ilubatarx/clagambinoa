# clagambinoa.cl — portafolio (dirección "Isoterma")

Sitio estático + un PHP para el formulario. Sin frameworks ni build.

```
index.html      Las 4 vistas (Inicio, Proyectos, Sobre mí, Contacto) y SEO
css/styles.css  Marco, temas light/dark/mono, responsive (800 / 1100 px)
js/main.js      Temas, navegación sin recarga, fondo WebGL, formulario
contacto.php    Envía el formulario con mail() y responde JSON (PHP 7.4+)
js/tema.js      Aplica el tema antes de pintar (archivo aparte por la CSP)
.htaccess       HTTPS, cabeceras de seguridad (CSP, HSTS...), bloqueo de archivos ocultos
```

## Publicar en cPanel
1. Subir todo a `public_html/` (con su aprobación).
2. Subir también `descargas/Cristian_La_Gambino_A_CV.pdf`.
3. El formulario envía desde la cuenta existente `no-reply@clagambinoa.cl` hacia `contacto@clagambinoa.cl`.
4. Requiere PHP 7.4 o superior.

## Notas
- Las capturas de Ruta Food y TecReport se cargan desde `yupanadev.clagambinoa.cl/img/`.
- Las fuentes Geist vienen de Google Fonts; se pueden autoalojar más adelante.
- Accesibilidad: con `prefers-reduced-motion` o el botón "Movimiento" el fondo queda quieto y deja de redibujar.
  Sin WebGL se muestra un fondo SVG estático. Equipos modestos usan menos resolución.

## Seguridad
- `.htaccess` fuerza HTTPS, quita listados de carpetas, bloquea `.git`, `.env`, `README.md`, respaldos, y envía
  CSP sin `'unsafe-inline'` en scripts, HSTS, X-Frame-Options, nosniff, Referrer-Policy y Permissions-Policy.
- `contacto.php`: solo POST desde el propio dominio (anti-CSRF por Origin/Referer), máx. 16 KB, campo trampa,
  límite por IP (1 cada 60 s y 5 por hora; IP guardada como hash en `~/tmp/contacto`, fuera de `public_html`),
  limpieza de caracteres de control, sin cookies ni sesiones.
- Opcional: `~/config/contacto.php` (fuera de `public_html`) puede devolver
  `['destino' => '...', 'remitente' => '...', 'origenes' => ['https://clagambinoa.cl']]` para no tener direcciones en el código.
- Si se agrega un script inline nuevo, hay que moverlo a un archivo `.js` o la CSP lo bloqueará.
