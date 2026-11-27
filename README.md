# clagambinoa.cl — portafolio (dirección "Isoterma")

Sitio estático + un PHP para el formulario. Sin frameworks ni build.

```
index.html      Las 4 vistas (Inicio, Proyectos, Sobre mí, Contacto) y SEO
css/styles.css  Marco, temas light/dark/mono, responsive (800 / 1100 px)
js/main.js      Temas, navegación sin recarga, fondo WebGL, formulario
contacto.php    Envía el formulario con mail() y responde JSON (PHP 8+)
```

## Publicar en cPanel
1. Subir todo a `public_html/` (con su aprobación).
2. Subir también `descargas/Cristian_La_Gambino_A_CV.pdf` y **no borrar** `public_html/descargas/infoport.apk`.
3. Crear en cPanel la cuenta `no-responder@clagambinoa.cl` (o cambiar `REMITENTE` en `contacto.php`).
4. Verificar que PHP sea 8.0 o superior.

## Notas
- Las capturas de Ruta Food y TecReport se cargan desde `yupanadev.clagambinoa.cl/img/`.
- Las fuentes Geist vienen de Google Fonts; se pueden autoalojar más adelante.
- Accesibilidad: con `prefers-reduced-motion` o el botón "Movimiento" el fondo queda quieto y deja de redibujar.
  Sin WebGL se muestra un fondo SVG estático. Equipos modestos usan menos resolución.
