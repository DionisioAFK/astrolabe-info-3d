/* Astrolabe 3D — recorrido cinematográfico guiado por scroll.
   La página es HTML real; el 3D vive detrás en un lienzo fijo.
   Cada sección tiene dos "planos" de cámara (inicio y fin) + un ambiente (luz, cielo, niebla). */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clamp, lerp, smooth, ease } from './util.js';
import { SCENES, crearTerreno, crearCielo, crearPinos, crearNieve } from './mundo.js';
import { puerta, pueblo, datos, cristales } from './escenas.js';
import { casa as crearCasa } from './casa.js';

const root = document.documentElement;
const canvas = document.getElementById('lienzo');
const q = new URLSearchParams(location.search);
const FORZAR = q.get('calidad') === 'max';
const FIJO = q.has('fijo');   // solo para pruebas: cámara sin inercia
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const movil = Math.min(screen.width, screen.height) < 700 || /Mobi|Android/i.test(navigator.userAgent);

function hayWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2')); } catch (e) { return false; }
}
function sinWebGL() { root.classList.add('sin-3d'); const a = document.getElementById('sin-webgl'); if (a) a.hidden = false; canvas.hidden = true; }
if (!hayWebGL()) { sinWebGL(); } else { try { iniciar(); } catch (e) { console.error(e); root.classList.remove('js'); sinWebGL(); } }

function iniciar() {
  root.classList.add('js');

  // ---------- Renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let pr = Math.min(window.devicePixelRatio || 1, movil ? 1.5 : 2);
  renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !movil;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#b4c3d6', 0.01);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 900);

  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;

  // ---------- Luz ----------
  const hemi = new THREE.HemisphereLight('#cfe0f5', '#46566e', 0.9); scene.add(hemi);
  const sol = new THREE.DirectionalLight('#ffe9c9', 2.5);
  sol.castShadow = !movil;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 220 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.6; sol.shadow.radius = 3;
  scene.add(sol, sol.target);

  // ---------- Mundo ----------
  const cielo = crearCielo(); scene.add(cielo);
  scene.add(crearTerreno({ movil }));
  scene.add(crearPinos({ movil }));
  const nieve = crearNieve({ movil }); scene.add(nieve);
  nieve.material.uniforms.px.value = pr;

  const casa = crearCasa({ movil });
  const TEMAS = ['inmigracion', 'quebec', 'dinero', 'aprende'];
  const defs = { inmigracion: puerta(), quebec: pueblo(), dinero: datos(), aprende: cristales() };
  casa.group.position.set(0, 0, 0); scene.add(casa.group);
  const lista = [];
  for (const id in defs) {
    const d = defs[id], s = SCENES[id];
    d.group.position.set(s.x, 0, s.z); scene.add(d.group);
    d.centro = new THREE.Vector3(s.x, 6, s.z);
    lista.push(d);
  }
  // las luces viven en la raíz de la escena: así nunca se enciende/apaga una luz (evita tirones al recompilar)
  scene.updateMatrixWorld(true);
  [casa, ...lista].forEach((d) => d.luces.forEach(([l]) => { const w = l.getWorldPosition(new THREE.Vector3()); scene.add(l); l.position.copy(w); }));

  // ---------- Ambientes (se mezclan entre secciones) ----------
  const M = (o) => ({
    top: new THREE.Color(o.top), bot: new THREE.Color(o.bot), sun: new THREE.Color(o.sun), sunI: o.sunI,
    sunDir: new THREE.Vector3(...o.sunDir).normalize(), hemiI: o.hemiI, exp: o.exp, fogD: o.fogD, bloom: o.bloom,
    aurora: o.aurora || 0, night: o.night || 0, dof: o.dof, env: o.env,
  });
  const AMB = {
    casa: M({ top: '#22396a', bot: '#8c9bc2', sun: '#ffb98a', sunI: 1.7, sunDir: [-0.6, 0.3, 0.75], hemiI: 0.75, exp: 1.0, fogD: 0.0095, bloom: 0.45, night: 0.3, dof: 0.0002, env: 0.45 }),
    puerta: M({ top: '#1b2f58', bot: '#7f8db8', sun: '#ffae80', sunI: 1.3, sunDir: [-0.5, 0.25, 0.8], hemiI: 0.7, exp: 1.0, fogD: 0.0095, bloom: 0.4, night: 0.4, dof: 0.0002, env: 0.4 }),
    cabana: M({ top: '#24396a', bot: '#a9a0b8', sun: '#ffb27a', sunI: 0.9, sunDir: [-0.9, 0.22, 0.45], hemiI: 0.45, exp: 1.08, fogD: 0.0035, bloom: 0.55, night: 0.3, dof: 0.0004, env: 0.28 }),
    inmigracion: M({ top: '#6d86b4', bot: '#ebcdb2', sun: '#ffc693', sunI: 2.09, sunDir: [0.6, 0.35, 0.7], hemiI: 0.85, exp: 1.02, fogD: 0.011, bloom: 0.55, dof: 0.0005, env: 0.5 }),
    quebec: M({ top: '#4d6a98', bot: '#ecbc9e', sun: '#ffb47d', sunI: 2.02, sunDir: [-0.7, 0.3, 0.55], hemiI: 0.8, exp: 1.03, fogD: 0.0105, bloom: 0.5, dof: 0.0005, env: 0.5 }),
    dinero: M({ top: '#0f1a34', bot: '#3b5479', sun: '#bcd4ff', sunI: 1.08, sunDir: [-0.4, 0.7, 0.6], hemiI: 0.6, exp: 1.08, fogD: 0.012, bloom: 0.7, night: 0.7, dof: 0.0005, env: 0.5 }),
    aprende: M({ top: '#050c1e', bot: '#1f3d60', sun: '#a9c6ff', sunI: 0.79, sunDir: [0.3, 0.6, 0.7], hemiI: 0.55, exp: 1.12, fogD: 0.0115, bloom: 0.8, night: 1, aurora: 1, dof: 0.0005, env: 0.5 }),
  };
  const AMB_DE = (id) => AMB[id] || AMB[id.split('-')[0]] || AMB.casa;

  // ---------- Planos de cámara: a (inicio de sección) y b (fin) ----------
  const P = (px, py, pz, tx, ty, tz, fov) => ({ pos: new THREE.Vector3(px, py, pz), tgt: new THREE.Vector3(tx, ty, tz), fov });
  const S = SCENES;
  const PLANOS = {
    casa: [P(-12, 5.8, 47, 0, 8, 0, 30), P(-6, 5.2, 36, 0, 6.2, 2, 34)],
    puerta: [P(-7, 4.6, 31, 0, 3, 4, 36), P(0.8, 2.7, 14.4, 0, 2.3, 6, 38)],
    llegada: [P(-1.5, 2.2, 0.8, -14, 1.8, 4.2, 52), P(-4.2, 2.2, 1.6, -16, 1.8, 6, 46)],
    hogar: [P(4.6, 2.5, 3.6, -0.6, 2.2, -5, 54), P(2.2, 2.7, 2.4, 0, 2.4, -5, 50)],
    inmigracion: [P(S.inmigracion.x - 10, 5.5, S.inmigracion.z + 58, S.inmigracion.x, 9, S.inmigracion.z, 38), P(S.inmigracion.x - 6, 10, S.inmigracion.z + 32, S.inmigracion.x, 10.5, S.inmigracion.z, 46)],
    quebec: [P(S.quebec.x + 32, 14, S.quebec.z + 36, S.quebec.x, 4, S.quebec.z - 2, 38), P(S.quebec.x + 8, 7.5, S.quebec.z + 31, S.quebec.x + 1, 6, S.quebec.z - 4, 36)],
    dinero: [P(S.dinero.x + 20, 9.5, S.dinero.z + 40, S.dinero.x, 8, S.dinero.z, 36), P(S.dinero.x - 4, 12, S.dinero.z + 31, S.dinero.x + 1, 8.5, S.dinero.z, 42)],
    aprende: [P(S.aprende.x - 26, 5.5, S.aprende.z + 34, S.aprende.x, 10, S.aprende.z, 34), P(S.aprende.x - 12, 12, S.aprende.z + 27, S.aprende.x, 10.5, S.aprende.z, 41)],
  };
  // pausa y cierre de cada tema: la cámara rodea y luego se aleja, a partir del plano principal
  TEMAS.forEach((id) => {
    const c = defs[id].centro, b = PLANOS[id][1];
    const rel = b.pos.clone().sub(c), girado = new THREE.Vector3(rel.x * Math.cos(0.55) + rel.z * Math.sin(0.55), rel.y + 2.5, -rel.x * Math.sin(0.55) + rel.z * Math.cos(0.55));
    const pb = { pos: c.clone().add(girado), tgt: b.tgt.clone(), fov: b.fov + 3 };
    const lejos = { pos: new THREE.Vector3(c.x + girado.x * 1.45, girado.y + 6, c.z + girado.z * 1.45), tgt: b.tgt.clone().add(new THREE.Vector3(0, 1, 0)), fov: b.fov - 2 };
    PLANOS[id + '-pausa'] = [{ pos: b.pos.clone(), tgt: b.tgt.clone(), fov: b.fov }, pb];
    PLANOS[id + '-fin'] = [pb, lejos];
  });

  // ---------- Posproceso: enfoque (DOF), brillo, lente ----------
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: movil ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 30, aperture: 0.0005, maxblur: 0.012 });
  bokeh.enabled = !movil && !calm;
  // la nieve y el cielo no entran al mapa de profundidad
  const renderBokeh = bokeh.render.bind(bokeh);
  const fuera = [nieve, cielo, ...casa.puntos, ...casa.oculto];
  bokeh.render = function (...a) { const v = fuera.map((o) => o.visible); fuera.forEach((o) => { o.visible = false; }); renderBokeh(...a); fuera.forEach((o, i) => { o.visible = v[i]; }); };
  composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.6, 1.5);
  composer.addPass(bloom);
  const lente = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, fuerza: { value: 0 }, tiempo: { value: 0 }, asp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float fuerza; uniform float tiempo; uniform float asp; varying vec2 vUv;
      float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 c = vUv - .5; float d = length(c*vec2(asp,1.));
        vec2 off = c * (d*(fuerza + .0016));
        vec3 col = vec3(texture2D(tDiffuse, vUv+off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv-off).b);
        col *= mix(1., smoothstep(1.35, .55, d), .55);
        col += (rnd(vUv*vec2(1920.,1080.) + tiempo) - .5) * .028;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  composer.addPass(lente);
  composer.addPass(new OutputPass());

  // ---------- Medidas ----------
  let W = 1, H = 1, retrato = false;
  function medir() {
    W = window.innerWidth; H = window.innerHeight; retrato = W / H < 0.9;
    renderer.setSize(W, H, false); composer.setSize(W, H);
    camera.aspect = W / H; lente.uniforms.asp.value = W / H;
    medirSecciones();
  }

  // ---------- Secciones agrupadas por etapa ----------
  const todas = [...document.querySelectorAll('[data-sec]')].map((el) => ({
    el, id: el.id, clave: el.dataset.sec, etapa: el.dataset.etapa, label: el.dataset.label || '',
    lado: { izq: -1, der: 1, centro: 0 }[el.dataset.lado] ?? 0, panel: el.querySelector('.panel'), top: 0, h: 1, pausa: el.classList.contains('pausa'),
  }));
  const ETAPAS = ['exterior', 'cabana', ...TEMAS];
  const indicador = document.getElementById('indicador'), barra = document.getElementById('progreso');
  const dotsEl = document.getElementById('puntos'), rotulo = document.getElementById('rotulo'), anuncio = document.getElementById('anuncio');
  let etapa = 'exterior', secs = [], knots = [];

  function mostrar(e) {
    etapa = e;
    secs = todas.filter((s) => s.etapa === e);
    todas.forEach((s) => s.el.classList.toggle('on', s.etapa === e));
    root.dataset.etapa = e; root.dataset.zona = TEMAS.includes(e) ? 'tema' : e;
    // puntos de navegación de la etapa actual (cada uno apunta a una sección que existe)
    dotsEl.replaceChildren();
    secs.filter((s) => !s.pausa).forEach((s) => {
      const a = document.createElement('a'); a.href = '#' + s.id; const sp = document.createElement('span'); sp.textContent = s.label; a.append(sp); dotsEl.append(a);
    });
    activa = -1;
  }
  function medirSecciones() {
    const y0 = window.scrollY;
    secs.forEach((s) => { const r = s.el.getBoundingClientRect(); s.top = r.top + y0; s.h = r.height; });
    knots = [];
    secs.forEach((s) => {
      const a = PLANOS[s.clave], amb = AMB_DE(s.clave);
      knots.push({ y: s.top + s.h * 0.14, plano: a[0], amb, lado: s.lado });
      knots.push({ y: s.top + s.h * 0.86, plano: a[1], amb, lado: s.lado, fin: true });
    });
  }
  window.addEventListener('resize', medir);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirSecciones);
  if ('ResizeObserver' in window) new ResizeObserver(medirSecciones).observe(document.body);

  // ---------- Estado de cámara/ambiente ----------
  const nuevoEstado = () => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), fov: 40, lado: 0, top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), sunDir: new THREE.Vector3(), sunI: 0.72, hemiI: 1, exp: 1, fogD: 0.01, bloom: 0.5, aurora: 0, night: 0, dof: 0.0005, env: 0.5 });
  const NUM = ['sunI', 'hemiI', 'exp', 'fogD', 'bloom', 'aurora', 'night', 'dof', 'env', 'fov', 'lado'];
  const cur = nuevoEstado();
  function copiar(d, o) { d.pos.copy(o.pos); d.tgt.copy(o.tgt); d.top.copy(o.top); d.bot.copy(o.bot); d.sun.copy(o.sun); d.sunDir.copy(o.sunDir); NUM.forEach((k) => { d[k] = o[k]; }); return d; }
  function evaluar(y, out) {
    let i = 0;
    while (i < knots.length - 2 && y >= knots[i + 1].y) i++;
    const A = knots[i], B = knots[Math.min(i + 1, knots.length - 1)];
    let u = B.y > A.y ? clamp((y - A.y) / (B.y - A.y)) : 0;
    const transicion = A.fin === true;
    u = transicion ? ease(u) : lerp(u, ease(u), 0.3);
    out.pos.lerpVectors(A.plano.pos, B.plano.pos, u);
    if (transicion) out.pos.y += Math.sin(u * Math.PI) * 3.2;   // pequeña grúa en cada cambio de escena
    out.tgt.lerpVectors(A.plano.tgt, B.plano.tgt, u);
    out.fov = lerp(A.plano.fov, B.plano.fov, u);
    out.lado = lerp(A.lado, B.lado, u);
    const a = A.amb, b = B.amb;
    out.top.lerpColors(a.top, b.top, u); out.bot.lerpColors(a.bot, b.bot, u); out.sun.lerpColors(a.sun, b.sun, u);
    out.sunDir.lerpVectors(a.sunDir, b.sunDir, u);
    ['sunI', 'hemiI', 'exp', 'fogD', 'bloom', 'aurora', 'night', 'dof', 'env'].forEach((k) => { out[k] = lerp(a[k], b[k], u); });
    return out;
  }

  // ---------- Vuelos: la cámara viaja sola de una etapa a otra ----------
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const FUERA = { pos: V(0, 2.9, 12.6), tgt: V(0, 2.3, 5) }, DENTRO = { pos: V(0, 2.5, 4.8), tgt: V(-3, 2.2, 1) };
  const ROTULOS = { cabana: 'Entrando a la cabaña…', exterior: 'Saliendo al camino…', inmigracion: 'Inmigración', quebec: 'Vivir en Quebec', dinero: 'Dinero y vivienda', aprende: 'Aprende' };
  const ANUNCIOS = { exterior: 'Estás frente a la casa. Toca la puerta para entrar.', cabana: 'Estás dentro de la cabaña. Elige un tema para continuar.', inmigracion: 'Tema: Inmigración.', quebec: 'Tema: Vivir en Quebec.', dinero: 'Tema: Dinero y vivienda.', aprende: 'Tema: Aprende.' };
  let vuelo = null, puertaAbierta = 0, ys = 0;
  const velocidad = q.has('rapido') ? 0.25 : 1;
  function volar(dest, push = true) {
    if (vuelo || dest === etapa || !ETAPAS.includes(dest)) return;
    if (push) history.pushState(null, '', location.pathname + location.search + (dest === 'exterior' ? '' : '#' + (dest === 'cabana' ? 'cabana' : dest)));
    if (calm) { fijar(dest); return; }
    const desde = copiar(nuevoEstado(), cur), origen = etapa;
    mostrar(dest); window.scrollTo({ top: 0, behavior: 'instant' }); medirSecciones();
    const hasta = evaluar(H * 0.5, nuevoEstado());
    // puntos intermedios: salir por la puerta, subir, bajar, o entrar
    const via = [];
    let ventana = [1, 1];
    if (origen === 'exterior' && dest === 'cabana') { via.push(FUERA, DENTRO); ventana = [0.04, 0.55]; }
    else if (origen === 'cabana' && dest === 'exterior') { via.push(DENTRO, FUERA); ventana = [0.04, 0.4]; }
    else if (origen === 'cabana') {
      via.push(DENTRO, FUERA);
      const m = { pos: V(FUERA.pos.x, 0, FUERA.pos.z).lerp(hasta.pos, 0.35), tgt: FUERA.tgt.clone().lerp(hasta.tgt, 0.35) };
      m.pos.y = 30; via.push(m); ventana = [0.03, 0.4];
    } else if (dest === 'cabana') {
      const m = { pos: V(desde.pos.x, 0, desde.pos.z).lerp(FUERA.pos, 0.65), tgt: desde.tgt.clone().lerp(FUERA.tgt, 0.65) };
      m.pos.y = 30; via.push(m, FUERA, DENTRO); ventana = [0.55, 0.97];
    } else if (dest === 'exterior') {
      const m = { pos: V(desde.pos.x, 0, desde.pos.z).lerp(hasta.pos, 0.6), tgt: desde.tgt.clone().lerp(hasta.tgt, 0.6) }; m.pos.y = 34; via.push(m);
    } else {
      const m = { pos: desde.pos.clone().lerp(hasta.pos, 0.5), tgt: desde.tgt.clone().lerp(hasta.tgt, 0.5) }; m.pos.y = 34; via.push(m);
    }
    const dur = (dest === 'cabana' || origen === 'cabana' ? 5.2 : 4.4) * velocidad;
    const pts = (k) => [desde[k], ...via.map((p) => p[k]), hasta[k]];
    vuelo = { t0: -1, dur, desde, hasta, cPos: new THREE.CatmullRomCurve3(pts('pos'), false, 'centripetal'), cTgt: new THREE.CatmullRomCurve3(pts('tgt'), false, 'centripetal'), ventana, dest, u: 0 };
    root.classList.add('vuelo');
    rotulo.textContent = ROTULOS[dest] || ''; rotulo.classList.add('ver');
    ys = H * 0.5;
  }
  function terminarVuelo() {
    const d = vuelo.dest; vuelo = null; root.classList.remove('vuelo'); rotulo.classList.remove('ver');
    anuncio.textContent = ANUNCIOS[d] || '';
    const sec = secs[0]; if (sec) { sec.el.setAttribute('tabindex', '-1'); sec.el.focus({ preventScroll: true }); }
  }
  function mezclar(u) {
    const e = ease(u), { desde, hasta } = vuelo;
    cur.pos.copy(vuelo.cPos.getPoint(e)); cur.tgt.copy(vuelo.cTgt.getPoint(e));
    cur.top.lerpColors(desde.top, hasta.top, e); cur.bot.lerpColors(desde.bot, hasta.bot, e); cur.sun.lerpColors(desde.sun, hasta.sun, e); cur.sunDir.lerpVectors(desde.sunDir, hasta.sunDir, e);
    NUM.forEach((k) => { cur[k] = lerp(desde[k], hasta[k], e); });
  }
  // cambio instantáneo (enlace directo, botón atrás, movimiento reducido)
  function fijar(dest) {
    vuelo = null; root.classList.remove('vuelo'); rotulo.classList.remove('ver');
    mostrar(dest); window.scrollTo({ top: 0, behavior: 'instant' }); medirSecciones();
    evaluar(H * 0.5, cur); ys = H * 0.5; puertaAbierta = 0;
    anuncio.textContent = ANUNCIOS[dest] || '';
  }
  function etapaDeHash() {
    const id = decodeURIComponent(location.hash.slice(1)); const el = id && document.getElementById(id);
    return el && el.dataset.etapa ? el.dataset.etapa : (id === 'cabana' ? 'cabana' : 'exterior');
  }
  window.addEventListener('popstate', () => { const d = etapaDeHash(); if (d !== etapa && !vuelo) volar(d, false); });

  // ---------- Clics: tarjetas de tema, botones de acción y la puerta 3D ----------
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-tema],[data-accion]'); if (!el) return;
    ev.preventDefault();
    const dest = el.dataset.tema || ({ entrar: 'cabana', cabana: 'cabana', inicio: 'exterior' }[el.dataset.accion]);
    if (dest) volar(dest);
  });
  const rayo = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let sobrePuerta = false;
  function tocaPuerta(ev) {
    if (etapa !== 'exterior' || vuelo) return false;
    ptr.set((ev.clientX / W) * 2 - 1, -(ev.clientY / H) * 2 + 1); rayo.setFromCamera(ptr, camera);
    return rayo.intersectObject(casa.puerta.golpe, false).length > 0;
  }
  canvas.addEventListener('pointermove', (ev) => { const s = tocaPuerta(ev); if (s !== sobrePuerta) { sobrePuerta = s; canvas.style.cursor = s ? 'pointer' : ''; } }, { passive: true });
  canvas.addEventListener('click', (ev) => { if (tocaPuerta(ev)) volar('cabana'); });

  // ---------- Bucle ----------
  let ptx = 0, pty = 0, ppx = 0, ppy = 0, velY = 0;
  window.addEventListener('pointermove', (e) => { ptx = e.clientX / W - 0.5; pty = e.clientY / H - 0.5; }, { passive: true });
  const reloj = new THREE.Timer();
  const v1 = new THREE.Vector3(), der = new THREE.Vector3(), arr = new THREE.Vector3();
  let frames = 0, acum = 0, nivel = 0, activa = -1;
  const estadoCasa = { abierta: 0, invitar: false, resaltar: false, fuerzaLuz: 1 };

  function marco(ts) {
    reloj.update(ts);
    const dt = Math.min(reloj.getDelta(), 0.05), t = reloj.getElapsed();
    const yReal = window.scrollY + H * 0.5;
    const antes = ys;
    let o1 = 1;
    if (vuelo) {
      if (vuelo.t0 < 0) vuelo.t0 = t;
      const u = clamp((t - vuelo.t0) / vuelo.dur); vuelo.u = u;
      mezclar(u); o1 = 0; velY = 0.35 * Math.sin(u * Math.PI);
      if (u >= 1) { evaluar(H * 0.5, cur); terminarVuelo(); }
    } else {
      ys += (yReal - ys) * (calm || FIJO ? 1 : 1 - Math.exp(-dt * 5.5));      // inercia de cámara
      velY += ((FIJO ? 0 : Math.abs(ys - antes) / Math.max(dt, 1e-3) / H) - velY) * 0.1;
      evaluar(ys, cur);
    }

    // cámara: plano + balanceo de mano + paralaje del puntero
    ppx += (ptx - ppx) * 0.04; ppy += (pty - ppy) * 0.04;
    camera.position.copy(cur.pos);
    camera.lookAt(cur.tgt);
    if (!calm) {
      der.setFromMatrixColumn(camera.matrixWorld, 0); arr.setFromMatrixColumn(camera.matrixWorld, 1);
      const k = etapa === 'cabana' || (vuelo && vuelo.u > 0.5 && vuelo.dest === 'cabana') ? 0.35 : 1;   // dentro de la cabaña, menos balanceo
      camera.position.addScaledVector(der, (Math.sin(t * 0.37) * 0.12 + ppx * 1.4) * k).addScaledVector(arr, (Math.cos(t * 0.29) * 0.08 - ppy * 0.8) * k);
      camera.lookAt(cur.tgt);
      camera.rotateZ(Math.sin(t * 0.23) * 0.0035);
    }
    camera.fov = clamp(cur.fov * (retrato ? 1.55 : 1), 18, 82);
    const ox = retrato ? 0 : cur.lado * W * 0.17, oy = retrato ? H * 0.17 : 0;
    camera.setViewOffset(W, H, ox, oy, W, H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // ambiente
    scene.fog.color.copy(cur.bot); scene.fog.density = cur.fogD;
    cielo.position.copy(camera.position);
    const su = cielo.material.uniforms; su.top.value.copy(cur.top); su.bot.value.copy(cur.bot); su.aurora.value = cur.aurora; su.night.value = cur.night; su.time.value = t;
    hemi.color.copy(cur.bot).lerp(cur.top, 0.4); hemi.groundColor.copy(cur.bot).multiplyScalar(0.35); hemi.intensity = cur.hemiI;
    sol.color.copy(cur.sun); sol.intensity = cur.sunI;
    const foco = etapa === 'cabana' || etapa === 'exterior' ? v1.set(0, 0, 0) : v1.set(cur.tgt.x, 0, cur.tgt.z);
    sol.target.position.copy(foco); sol.position.copy(sol.target.position).addScaledVector(cur.sunDir, 85);
    renderer.toneMappingExposure = cur.exp; scene.environmentIntensity = cur.env;
    bloom.strength = cur.bloom;
    bokeh.uniforms.focus.value = v1.subVectors(cur.pos, cur.tgt).length();
    bokeh.uniforms.aperture.value = cur.dof;
    lente.uniforms.fuerza.value = calm ? 0 : Math.min(0.06, velY * 0.18);
    lente.uniforms.tiempo.value = t % 100;
    nieve.material.uniforms.cam.value.copy(camera.position); nieve.material.uniforms.time.value = calm ? 0 : t;
    nieve.material.uniforms.op.value = lerp(0.9, 0.55, cur.night * 0.5);

    // puerta de la casa: se abre durante los vuelos que entran o salen de la cabaña
    const objetivo = vuelo && vuelo.u > vuelo.ventana[0] && vuelo.u < vuelo.ventana[1] ? 1 : 0;
    puertaAbierta += (objetivo - puertaAbierta) * (1 - Math.exp(-dt * 3.2));
    estadoCasa.abierta = puertaAbierta; estadoCasa.invitar = etapa === 'exterior' && !vuelo; estadoCasa.resaltar = sobrePuerta;
    casa.update(calm ? 0 : t, estadoCasa);
    const vh = (H * pr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    casa.puntos.forEach((p) => { p.material.uniforms.time.value = calm ? 0 : t; p.material.uniforms.vh.value = vh; });

    // escenas de los temas: animación + luces según cercanía
    lista.forEach((d) => {
      d.update(calm ? 0 : t);
      const w = smooth(150, 45, camera.position.distanceTo(d.centro));
      d.luces.forEach(([l, base]) => { l.intensity = base * w; });
      d.group.visible = w > 0.001;
    });

    // interfaz: paneles, barra, indicador
    const yv = window.scrollY + H * 0.5, vis = secs.filter((s) => !s.pausa);
    secs.forEach((s, i) => {
      const tt = clamp((yv - s.top) / s.h);
      const o = (smooth(0.1, 0.24, tt) * (1 - smooth(0.78, 0.9, tt))) * o1;
      if (s.panel) { s.panel.style.opacity = o.toFixed(3); s.panel.style.transform = 'translate3d(0,' + ((1 - o) * 26).toFixed(1) + 'px,0)'; s.panel.style.pointerEvents = o > 0.5 ? 'auto' : 'none'; s.panel.style.visibility = o < 0.01 ? 'hidden' : 'visible'; }
      if (!vuelo && tt > 0 && tt < 1 && activa !== i) {
        activa = i;
        const ci = vis.indexOf(s);
        if (ci >= 0) { indicador.textContent = String(ci + 1).padStart(2, '0') + ' / ' + String(vis.length).padStart(2, '0') + ' · ' + s.label; [...dotsEl.children].forEach((d, k) => { d.classList.toggle('on', k === ci); if (k === ci) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); }
      }
    });
    barra.style.transform = 'scaleX(' + clamp(window.scrollY / Math.max(1, document.documentElement.scrollHeight - H)).toFixed(4) + ')';

    composer.render();

    // calidad adaptable: cada 120 cuadros mide; si el equipo va lento, baja un escalón
    frames++; acum += dt;
    if (frames % 120 === 0) {
      const media = acum / 120; acum = 0;
      if (!FORZAR && frames > 120 && media > 0.04 && nivel < 2) {
        nivel++;
        if (nivel === 1) { bokeh.enabled = false; pr = 1; renderer.setPixelRatio(pr); composer.setPixelRatio(pr); nieve.material.uniforms.px.value = pr; medir(); }
        if (nivel === 2) { sol.castShadow = false; bloom.enabled = false; }
      }
    }
    if (frames === 3) { root.classList.add('inm-listo'); }
    requestAnimationFrame(marco);
  }

  // ayuda para pruebas automáticas: dónde está la puerta en pantalla
  window.__astro = { puerta() { const p = new THREE.Vector3(); casa.puerta.golpe.getWorldPosition(p); p.project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; } };

  // ---------- Arranque: etapa según el enlace (#cabana, #quebec…) ----------
  mostrar(etapaDeHash());
  medir();
  evaluar(H * 0.5, cur); ys = H * 0.5;
  const idHash = decodeURIComponent(location.hash.slice(1)), elHash = idHash && document.getElementById(idHash);
  if (elHash && elHash.dataset.etapa === etapa) requestAnimationFrame(() => { elHash.scrollIntoView({ behavior: 'instant', block: 'start' }); });
  requestAnimationFrame(marco);
}
