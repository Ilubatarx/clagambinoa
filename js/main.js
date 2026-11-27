/* ==========================================================================
   clagambinoa.cl — comportamiento
   1. Temas (light / dark / mono) y preferencia de movimiento
   2. Navegación entre vistas sin recargar (hash + history)
   3. Fondo WebGL de isotermas (el cursor es una fuente de calor)
   4. Formulario de contacto con confirmación
   Sin dependencias. Todo el contenido existe en el HTML (SEO y accesibilidad).
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Paleta del shader por tema (RGB 0–1): fondo, línea y color de calor. */
  var PALETTE = {
    dark:  { back: [.043, .043, .051], ink: [.72, .72, .74], hot: [1, .42, .18], mono: 0, meta: '#0b0b0d' },
    light: { back: [.91, .902, .89],  ink: [.22, .22, .24], hot: [.86, .28, .08], mono: 0, meta: '#e8e6e3' },
    mono:  { back: [0, 0, 0],         ink: [.86, .86, .86], hot: [.86, .86, .86], mono: 1, meta: '#000000' }
  };

  var state = {
    theme: root.getAttribute('data-theme') || 'dark',
    still: reduceQuery.matches || store.get('movimiento') === 'off',
    view: 'inicio'
  };

  /* ---------- 1. Temas y movimiento ---------- */
  var themeButtons = document.querySelectorAll('[data-set-theme]');
  var motionButton = document.querySelector('.motion');
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(t) {
    if (!PALETTE[t]) t = 'dark';
    state.theme = t;
    root.setAttribute('data-theme', t);
    themeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setTheme === t)); });
    if (metaTheme) metaTheme.setAttribute('content', PALETTE[t].meta);
    if (gl) gl.requestDraw();
  }
  function applyMotion(still) {
    state.still = still;
    motionButton.setAttribute('aria-pressed', String(!still));
    motionButton.setAttribute('aria-label', still ? 'Activar movimiento del fondo' : 'Detener movimiento del fondo');
    if (gl) gl.requestDraw();
  }
  themeButtons.forEach(function (b) {
    b.addEventListener('click', function () { applyTheme(b.dataset.setTheme); store.set('tema', state.theme); });
  });
  motionButton.addEventListener('click', function () {
    applyMotion(!state.still);
    store.set('movimiento', state.still ? 'off' : 'on');
  });
  reduceQuery.addEventListener && reduceQuery.addEventListener('change', function (e) { applyMotion(e.matches); });

  /* ---------- 2. Vistas ---------- */
  var VIEWS = { 'inicio': 'Cristian La Gambino A. — Ingeniero de Ejecución en Informática',
                'proyectos': 'Proyectos — Cristian La Gambino A.',
                'sobre-mi': 'Sobre mí — Cristian La Gambino A.',
                'contacto': 'Contacto — Cristian La Gambino A.' };
  var mainEl = document.getElementById('contenido');
  var navLinks = document.querySelectorAll('[data-view]');

  function show(id, opts) {
    opts = opts || {};
    if (!VIEWS[id]) id = 'inicio';
    var prev = state.view;
    state.view = id;
    Object.keys(VIEWS).forEach(function (v) {
      var sec = document.getElementById(v);
      var on = v === id;
      sec.hidden = !on;
      sec.classList.toggle('is-entering', on && prev !== id && !opts.instant);
    });
    navLinks.forEach(function (a) {
      if (a.dataset.view === id && a.closest('.nav')) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = VIEWS[id];
    mainEl.scrollTop = 0;
    if (opts.focus) {
      var h = document.querySelector('#' + id + ' [tabindex="-1"]');
      if (h) h.focus({ preventScroll: true });
    }
    if (gl) gl.setDim(id === 'inicio' ? 0 : 1);
  }
  navLinks.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      var id = a.dataset.view;
      if (id !== state.view) history.pushState({ view: id }, '', id === 'inicio' ? location.pathname : '#' + id);
      show(id, { focus: true });
    });
  });
  window.addEventListener('popstate', function () { show(location.hash.slice(1) || 'inicio', { focus: true }); });

  /* ---------- 3. Fondo WebGL ---------- */
  var FRAG = [
    '#extension GL_OES_standard_derivatives : enable',
    'precision mediump float;',
    'uniform float t, mono, dim; uniform vec2 r, m; uniform vec3 back, ink, hot;',
    // Ruido simplex 2D (Ashima Arts / Stefan Gustavson, licencia MIT).
    'vec3 perm(vec3 x){return mod(((x*34.)+1.)*x,289.);}',
    'float sn(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod(i,289.);vec3 p=perm(perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));vec3 w=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);w=w*w;w=w*w;vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;w*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(w,g);}',
    'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<OCT;i++){s+=a*sn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
    // Línea antialiasada de grosor constante en píxeles para la curva de nivel k.
    'float iso(float k,float wd){float fw=max(fwidth(k),1e-4);return 1.-min(abs(fract(k-.5)-.5)/(fw*wd),1.);}',
    'void main(){',
    '  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y; float z=asp<1.?1.6:1.; vec2 p=vec2(uv.x*asp,uv.y)*z;',
    '  if(mono>.5) p=floor(p*110.)/110.;',
    '  vec2 mp=vec2(m.x*asp,m.y)*z; float d=distance(p,mp);',
    '  float heat=exp(-d*d*(asp<1.?6.:10.));',
    '  float T=.6*fbm(p*1.1+vec2(t*.012,-t*.008))+.9*heat;',
    '  float l=max(iso(T*16.,1.)*.4,iso(T*16./5.,1.8)*.95);',
    '  vec3 tint=mix(ink,hot,smoothstep(.15,.9,heat)*(1.-mono));',
    '  vec3 c=mix(back,tint,l*mix(.8,.3,dim));',   // en vistas de lectura el fondo se atenúa
    '  c=mix(c,hot,heat*.05*(1.-mono)*(1.-dim));',
    '  c+=(hash(gl_FragCoord.xy+fract(t)*97.)-.5)*.03;',
    '  gl_FragColor=vec4(c,1.);',
    '}'
  ].join('\n');

  var gl = (function initGL() {
    var cv = document.getElementById('gl');
    var ctx = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
    if (!ctx) { root.classList.add('no-gl'); return null; }
    ctx.getExtension('OES_standard_derivatives');

    // Equipos modestos: menos resolución y una octava menos de ruido.
    var small = Math.min(window.innerWidth, window.innerHeight) < 600;
    var weak = small || (navigator.hardwareConcurrency || 8) <= 4;
    var scale = weak ? .55 : .75;

    function compile(type, src) {
      var s = ctx.createShader(type);
      ctx.shaderSource(s, src); ctx.compileShader(s);
      if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) throw new Error(ctx.getShaderInfoLog(s));
      return s;
    }
    var prog = ctx.createProgram();
    try {
      ctx.attachShader(prog, compile(ctx.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
      ctx.attachShader(prog, compile(ctx.FRAGMENT_SHADER, '#define OCT ' + (weak ? 4 : 5) + '\n' + FRAG));
      ctx.linkProgram(prog);
      if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) throw new Error(ctx.getProgramInfoLog(prog));
    } catch (err) {
      console.warn('[isoterma] WebGL no disponible:', err.message);
      root.classList.add('no-gl');
      return null;
    }
    ctx.useProgram(prog);
    ctx.bindBuffer(ctx.ARRAY_BUFFER, ctx.createBuffer());
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
    var loc = ctx.getAttribLocation(prog, 'p');
    ctx.enableVertexAttribArray(loc);
    ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);
    var U = {};
    ['t', 'r', 'm', 'back', 'ink', 'hot', 'mono', 'dim'].forEach(function (n) { U[n] = ctx.getUniformLocation(prog, n); });

    var p0 = PALETTE[state.theme];
    var col = { back: p0.back.slice(), ink: p0.ink.slice(), hot: p0.hot.slice() };
    var mouse = [.68, .42], target = [.68, .42], lastPointer = -1e9;
    var dim = 0, dimTarget = 0, clock = 12, last = performance.now(), dirty = true, lastRead = 0;
    var readEl = document.getElementById('lectura');

    function lerp3(a, b, f) { var d = 0; for (var i = 0; i < 3; i++) { var s = (b[i] - a[i]) * f; a[i] += s; d += Math.abs(s); } return d; }

    window.addEventListener('pointermove', function (e) {
      target = [e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight];
      lastPointer = performance.now();
      if (state.still) dirty = true;
    }, { passive: true });
    window.addEventListener('resize', function () { dirty = true; });
    document.addEventListener('visibilitychange', function () { last = performance.now(); });

    // Lectura decorativa: posición del cursor y una temperatura simulada.
    function readout() {
      var T = -18 + 60 * (mouse[0] * .6 + mouse[1] * .4);
      readEl.textContent = 'x ' + mouse[0].toFixed(2) + ' · y ' + mouse[1].toFixed(2) + ' · ' + (T >= 0 ? '+' : '−') + Math.abs(T).toFixed(1) + ' °C';
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      var dt = Math.min((now - last) / 1000, .1); last = now;

      var dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
      var w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; ctx.viewport(0, 0, w, h); dirty = true; }

      var pal = PALETTE[state.theme];
      var change = lerp3(col.back, pal.back, .05) + lerp3(col.ink, pal.ink, .05) + lerp3(col.hot, pal.hot, .05);
      change += Math.abs(dimTarget - dim); dim += (dimTarget - dim) * .05;

      if (state.still) {
        // Modo quieto: el tiempo no avanza y solo se redibuja si algo cambia.
        mouse[0] += (target[0] - mouse[0]) * .2; mouse[1] += (target[1] - mouse[1]) * .2;
        if (!dirty && change < 1e-4) return;
        dirty = change >= 1e-4;
      } else {
        clock += dt;
        // Sin puntero reciente (o en táctil) la fuente de calor deriva sola.
        if (now - lastPointer > 2500) target = [.6 + .25 * Math.sin(clock * .21), .45 + .22 * Math.cos(clock * .16)];
        mouse[0] += (target[0] - mouse[0]) * .06; mouse[1] += (target[1] - mouse[1]) * .06;
      }

      ctx.uniform1f(U.t, clock);
      ctx.uniform2f(U.r, w, h);
      ctx.uniform2f(U.m, mouse[0], mouse[1]);
      ctx.uniform3fv(U.back, col.back); ctx.uniform3fv(U.ink, col.ink); ctx.uniform3fv(U.hot, col.hot);
      ctx.uniform1f(U.mono, pal.mono);
      ctx.uniform1f(U.dim, dim);
      ctx.drawArrays(ctx.TRIANGLES, 0, 3);

      if (now - lastRead > 120) { lastRead = now; readout(); }
    }
    requestAnimationFrame(frame);

    return {
      requestDraw: function () { dirty = true; },
      setDim: function (v) { dimTarget = v; dirty = true; }
    };
  })();

  /* ---------- 4. Formulario ---------- */
  var form = document.querySelector('.form');
  if (form) {
    var statusEl = form.querySelector('.status');
    var sendBtn = form.querySelector('.send');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      ['nombre', 'email', 'mensaje'].forEach(function (n) {
        var f = form.elements[n];
        var ok = f.value.trim() !== '' && (n !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
        f.setAttribute('aria-invalid', String(!ok));
        if (!ok && !bad) bad = f;
      });
      if (bad) { statusEl.textContent = 'Revisa los campos marcados.'; bad.focus(); return; }

      sendBtn.disabled = true;
      statusEl.textContent = 'Enviando…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (res) { return res.json().then(function (j) { return { ok: res.ok && j.ok, msg: j.message }; }); })
        .then(function (r) {
          statusEl.textContent = r.ok ? '✓ Mensaje enviado. Te respondo pronto.' : (r.msg || 'No se pudo enviar. Escríbeme a contacto@clagambinoa.cl.');
          if (r.ok) form.reset();
        })
        .catch(function () { statusEl.textContent = 'No se pudo enviar. Escríbeme a contacto@clagambinoa.cl.'; })
        .then(function () { sendBtn.disabled = false; });
    });
  }

  /* ---------- Arranque ---------- */
  applyTheme(state.theme);
  applyMotion(state.still);
  show(location.hash.slice(1) || 'inicio', { instant: true });
})();
