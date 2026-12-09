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
import { astrolabio, puerta, pueblo, datos, cristales } from './escenas.js';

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

  const defs = {
    portada: astrolabio(3), inmigracion: puerta(), quebec: pueblo(), dinero: datos(), aprende: cristales(), cierre: astrolabio(8),
  };
  const lista = [];
  for (const id in defs) {
    const d = defs[id], s = SCENES[id];
    d.group.position.set(s.x, 0, s.z); scene.add(d.group);
    d.centro = new THREE.Vector3(s.x, 6, s.z);
    lista.push(d);
  }

  // ---------- Ambientes (se mezclan entre secciones) ----------
  const M = (o) => ({
    top: new THREE.Color(o.top), bot: new THREE.Color(o.bot), sun: new THREE.Color(o.sun), sunI: o.sunI,
    sunDir: new THREE.Vector3(...o.sunDir).normalize(), hemiI: o.hemiI, exp: o.exp, fogD: o.fogD, bloom: o.bloom,
    aurora: o.aurora || 0, night: o.night || 0, dof: o.dof, env: o.env,
  });
  const AMB = {
    portada: M({ top: '#5f82ae', bot: '#b7c6d9', sun: '#ffdcb4', sunI: 1.87, sunDir: [-0.5, 0.55, 0.7], hemiI: 0.95, exp: 1.0, fogD: 0.0105, bloom: 0.42, dof: 0.0006, env: 0.55 }),
    inmigracion: M({ top: '#6d86b4', bot: '#ebcdb2', sun: '#ffc693', sunI: 2.09, sunDir: [0.6, 0.35, 0.7], hemiI: 0.85, exp: 1.02, fogD: 0.011, bloom: 0.55, dof: 0.0005, env: 0.5 }),
    quebec: M({ top: '#4d6a98', bot: '#ecbc9e', sun: '#ffb47d', sunI: 2.02, sunDir: [-0.7, 0.3, 0.55], hemiI: 0.8, exp: 1.03, fogD: 0.0105, bloom: 0.5, dof: 0.0005, env: 0.5 }),
    pausa1: M({ top: '#2e416c', bot: '#9792b6', sun: '#a9bfff', sunI: 0.94, sunDir: [0.4, 0.4, 0.8], hemiI: 0.7, exp: 1.0, fogD: 0.012, bloom: 0.5, night: 0.25, dof: 0.0007, env: 0.45 }),
    dinero: M({ top: '#0f1a34', bot: '#3b5479', sun: '#bcd4ff', sunI: 1.08, sunDir: [-0.4, 0.7, 0.6], hemiI: 0.6, exp: 1.08, fogD: 0.012, bloom: 0.7, night: 0.7, dof: 0.0005, env: 0.5 }),
    aprende: M({ top: '#050c1e', bot: '#1f3d60', sun: '#a9c6ff', sunI: 0.79, sunDir: [0.3, 0.6, 0.7], hemiI: 0.55, exp: 1.12, fogD: 0.0115, bloom: 0.8, night: 1, aurora: 1, dof: 0.0005, env: 0.5 }),
    pausa2: M({ top: '#2b3a67', bot: '#c892a2', sun: '#ffc2b0', sunI: 1.15, sunDir: [-0.5, 0.25, 0.8], hemiI: 0.7, exp: 1.0, fogD: 0.0125, bloom: 0.5, night: 0.3, aurora: 0.35, dof: 0.0007, env: 0.45 }),
    cierre: M({ top: '#6a86b5', bot: '#f2d3b6', sun: '#ffd8a6', sunI: 2.3, sunDir: [0.4, 0.3, 0.8], hemiI: 0.95, exp: 1.02, fogD: 0.0105, bloom: 0.5, dof: 0.0005, env: 0.55 }),
  };

  // ---------- Planos de cámara: a (inicio de sección) y b (fin) ----------
  const P = (px, py, pz, tx, ty, tz, fov) => ({ pos: new THREE.Vector3(px, py, pz), tgt: new THREE.Vector3(tx, ty, tz), fov });
  const S = SCENES;
  const PLANOS = {
    portada: [P(-1, 8.4, 44, 0, 6.8, 0, 28), P(7, 7.6, 30, 0, 6.8, 0, 34)],
    inmigracion: [P(S.inmigracion.x - 10, 5.5, S.inmigracion.z + 58, S.inmigracion.x, 9, S.inmigracion.z, 38), P(S.inmigracion.x - 6, 10, S.inmigracion.z + 32, S.inmigracion.x, 10.5, S.inmigracion.z, 46)],
    quebec: [P(S.quebec.x + 32, 14, S.quebec.z + 36, S.quebec.x, 4, S.quebec.z - 2, 38), P(S.quebec.x + 8, 7.5, S.quebec.z + 31, S.quebec.x + 1, 6, S.quebec.z - 4, 36)],
    pausa1: [P(14, 9, -172, -8, 6, -205, 32), P(-6, 8, -205, -30, 7, -235, 32)],
    dinero: [P(S.dinero.x + 20, 9.5, S.dinero.z + 40, S.dinero.x, 8, S.dinero.z, 36), P(S.dinero.x - 4, 12, S.dinero.z + 31, S.dinero.x + 1, 8.5, S.dinero.z, 42)],
    aprende: [P(S.aprende.x - 26, 5.5, S.aprende.z + 34, S.aprende.x, 10, S.aprende.z, 34), P(S.aprende.x - 12, 12, S.aprende.z + 27, S.aprende.x, 10.5, S.aprende.z, 41)],
    pausa2: [P(34, 8, -340, 22, 6, -372, 32), P(20, 7, -368, 4, 6, -396, 32)],
    cierre: [P(6, 9, S.cierre.z + 36, 0, 7, S.cierre.z, 34), P(0, 13, S.cierre.z + 56, 0, 8.5, S.cierre.z, 26)],
  };

  // ---------- Posproceso: enfoque (DOF), brillo, lente ----------
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: movil ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 30, aperture: 0.0005, maxblur: 0.012 });
  bokeh.enabled = !movil && !calm;
  // la nieve y el cielo no entran al mapa de profundidad
  const renderBokeh = bokeh.render.bind(bokeh);
  bokeh.render = function (...a) { nieve.visible = false; cielo.visible = false; renderBokeh(...a); nieve.visible = true; cielo.visible = true; };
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

  // ---------- Secciones y línea de tiempo ----------
  const secs = [...document.querySelectorAll('[data-sec]')].map((el) => ({
    el, id: el.dataset.sec, label: el.dataset.label || '', lado: { izq: -1, der: 1, centro: 0 }[el.dataset.lado] ?? 0,
    panel: el.querySelector('.panel'), top: 0, h: 1,
  }));
  const contenido = secs.filter((s) => !s.id.startsWith('pausa'));
  const dots = [...document.querySelectorAll('.dots a')];
  const indicador = document.getElementById('indicador');
  const barra = document.getElementById('progreso');
  let knots = [];
  function medirSecciones() {
    const y0 = window.scrollY;
    secs.forEach((s) => { const r = s.el.getBoundingClientRect(); s.top = r.top + y0; s.h = r.height; });
    knots = [];
    secs.forEach((s) => {
      const a = PLANOS[s.id];
      knots.push({ y: s.top + s.h * 0.14, plano: a[0], amb: AMB[s.id], lado: s.lado });
      knots.push({ y: s.top + s.h * 0.86, plano: a[1], amb: AMB[s.id], lado: s.lado, fin: true });
    });
  }
  window.addEventListener('resize', medir);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirSecciones);
  if ('ResizeObserver' in window) new ResizeObserver(medirSecciones).observe(document.body);

  // ---------- Estado interpolado ----------
  const cur = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), fov: 40, lado: 0, top: new THREE.Color(), bot: new THREE.Color(), sun: new THREE.Color(), sunDir: new THREE.Vector3(), sunI: 0.72, hemiI: 1, exp: 1, fogD: 0.01, bloom: 0.5, aurora: 0, night: 0, dof: 0.0005, env: 0.5 };
  function evaluar(y) {
    let i = 0;
    while (i < knots.length - 2 && y >= knots[i + 1].y) i++;
    const A = knots[i], B = knots[Math.min(i + 1, knots.length - 1)];
    let u = B.y > A.y ? clamp((y - A.y) / (B.y - A.y)) : 0;
    const transicion = A.fin === true;
    u = transicion ? ease(u) : lerp(u, ease(u), 0.3);
    cur.pos.lerpVectors(A.plano.pos, B.plano.pos, u);
    if (transicion) cur.pos.y += Math.sin(u * Math.PI) * 3.2;   // pequeña grúa en cada cambio de escena
    cur.tgt.lerpVectors(A.plano.tgt, B.plano.tgt, u);
    cur.fov = lerp(A.plano.fov, B.plano.fov, u);
    cur.lado = lerp(A.lado, B.lado, u);
    const a = A.amb, b = B.amb;
    cur.top.lerpColors(a.top, b.top, u); cur.bot.lerpColors(a.bot, b.bot, u); cur.sun.lerpColors(a.sun, b.sun, u);
    cur.sunDir.lerpVectors(a.sunDir, b.sunDir, u);
    for (const k of ['sunI', 'hemiI', 'exp', 'fogD', 'bloom', 'aurora', 'night', 'dof', 'env']) cur[k] = lerp(a[k], b[k], u);
  }

  // ---------- Bucle ----------
  let ys = window.scrollY + H * 0.5, ptx = 0, pty = 0, ppx = 0, ppy = 0, velY = 0;
  window.addEventListener('pointermove', (e) => { ptx = e.clientX / W - 0.5; pty = e.clientY / H - 0.5; }, { passive: true });
  const reloj = new THREE.Timer();
  const v1 = new THREE.Vector3(), der = new THREE.Vector3(), arr = new THREE.Vector3();
  let frames = 0, acum = 0, nivel = 0, activa = -1;

  function marco(ts) {
    reloj.update(ts);
    const dt = Math.min(reloj.getDelta(), 0.05), t = reloj.getElapsed();
    const yReal = window.scrollY + H * 0.5;
    const antes = ys;
    ys += (yReal - ys) * (calm || FIJO ? 1 : 1 - Math.exp(-dt * 5.5));      // inercia de cámara
    velY += ((FIJO ? 0 : Math.abs(ys - antes) / Math.max(dt, 1e-3) / H) - velY) * 0.1;
    evaluar(ys);

    // cámara: plano + balanceo de mano + paralaje del puntero
    ppx += (ptx - ppx) * 0.04; ppy += (pty - ppy) * 0.04;
    camera.position.copy(cur.pos);
    camera.lookAt(cur.tgt);
    if (!calm) {
      der.setFromMatrixColumn(camera.matrixWorld, 0); arr.setFromMatrixColumn(camera.matrixWorld, 1);
      camera.position.addScaledVector(der, Math.sin(t * 0.37) * 0.12 + ppx * 1.4).addScaledVector(arr, Math.cos(t * 0.29) * 0.08 - ppy * 0.8);
      camera.lookAt(cur.tgt);
      camera.rotateZ(Math.sin(t * 0.23) * 0.0035);
    }
    camera.fov = clamp(cur.fov * (retrato ? 1.55 : 1), 18, 82);
    // el sujeto se corre a un lado para dejar sitio al panel
    const ox = retrato ? 0 : cur.lado * W * 0.17, oy = retrato ? Math.abs(cur.lado) * H * 0.0 + H * 0.17 : 0;
    camera.setViewOffset(W, H, ox, oy, W, H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // ambiente
    scene.fog.color.copy(cur.bot); scene.fog.density = cur.fogD;
    cielo.position.copy(camera.position);
    const su = cielo.material.uniforms; su.top.value.copy(cur.top); su.bot.value.copy(cur.bot); su.aurora.value = cur.aurora; su.night.value = cur.night; su.time.value = t;
    hemi.color.copy(cur.bot).lerp(cur.top, 0.4); hemi.groundColor.copy(cur.bot).multiplyScalar(0.35); hemi.intensity = cur.hemiI;
    sol.color.copy(cur.sun); sol.intensity = cur.sunI;
    sol.target.position.set(cur.tgt.x, 0, cur.tgt.z); sol.position.copy(sol.target.position).addScaledVector(cur.sunDir, 85);
    renderer.toneMappingExposure = cur.exp; scene.environmentIntensity = cur.env;
    bloom.strength = cur.bloom;
    bokeh.uniforms.focus.value = v1.subVectors(cur.pos, cur.tgt).length();
    bokeh.uniforms.aperture.value = cur.dof;
    lente.uniforms.fuerza.value = calm ? 0 : Math.min(0.06, velY * 0.18);
    lente.uniforms.tiempo.value = t % 100;
    nieve.material.uniforms.cam.value.copy(camera.position); nieve.material.uniforms.time.value = calm ? 0 : t;
    nieve.material.uniforms.op.value = lerp(0.9, 0.55, cur.night * 0.5);

    // escenas: animación + luces según cercanía
    lista.forEach((d) => {
      d.update(calm ? 0 : t);
      const w = smooth(150, 45, camera.position.distanceTo(d.centro));
      d.luces.forEach(([l, base]) => { l.intensity = base * w; });
      d.group.visible = w > 0.001;
    });

    // interfaz: paneles, barra, indicador
    const yv = window.scrollY + H * 0.5;
    secs.forEach((s, i) => {
      const tt = clamp((yv - s.top) / s.h);
      const o = smooth(0.1, 0.24, tt) * (1 - smooth(0.78, 0.9, tt));
      if (s.panel) { s.panel.style.opacity = o.toFixed(3); s.panel.style.transform = 'translate3d(0,' + ((1 - o) * 26).toFixed(1) + 'px,0)'; s.panel.style.pointerEvents = o > 0.5 ? 'auto' : 'none'; s.panel.style.visibility = o < 0.01 ? 'hidden' : 'visible'; }
      if (tt > 0 && tt < 1 && activa !== i) {
        activa = i;
        const ci = contenido.indexOf(s);
        if (ci >= 0) { indicador.textContent = String(ci + 1).padStart(2, '0') + ' / ' + String(contenido.length).padStart(2, '0') + ' · ' + s.label; dots.forEach((d, k) => { d.classList.toggle('on', k === ci); if (k === ci) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); }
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
  medir();
  requestAnimationFrame(marco);
}
