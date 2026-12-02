/* Tema antes de pintar, para evitar un parpadeo de color.
   Va en un archivo aparte (no inline) para que la CSP no necesite 'unsafe-inline'. */
(function () {
  var t = null;
  try { t = localStorage.getItem('tema'); } catch (e) {}
  if (!t) t = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
})();
