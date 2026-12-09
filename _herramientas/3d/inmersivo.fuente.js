/* Astrolabe 3D — recorrido inmersivo guiado por scroll (prototipo).
   Todo es procedural: sin modelos ni texturas externas. Se empaqueta con esbuild
   en js/inmersivo.js para cumplir la CSP estricta (script-src 'self'). */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const canvas = document.getElementById('lienzo');
const aviso = document.getElementById('sin-webgl');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const movil = Math.min(window.innerWidth, window.innerHeight) < 700;

function hayWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}
if (!hayWebGL()) { aviso.hidden = false; canvas.hidden = true; throw new Error('Sin WebGL'); }

// ---------- Renderer, escena, cámara ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, movil ? 1.5 : 2));
const scene = new THREE.Scene();
const FOG = new THREE.Color('#8fa1b8');
scene.background = FOG;
scene.fog = new THREE.FogExp2(FOG, 0.008);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

// ---------- Luz ----------
scene.add(new THREE.HemisphereLight('#cfe0f5', '#46566e', 0.9));
const sol = new THREE.DirectionalLight('#ffe9c9', 3.0);
sol.position.set(-20, 30, 10);
scene.add(sol);

// ---------- Terreno nevado (ruido simple, caras planas = estilo facetado) ----------
function ruido(x, z) {
  return Math.sin(x * 0.07) * Math.cos(z * 0.06) * 6 + Math.sin(x * 0.19 + z * 0.13) * 2.2 + Math.cos(z * 0.31) * 0.9;
}
const geo = new THREE.PlaneGeometry(260, 260, movil ? 90 : 160, movil ? 90 : 160);
geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const d = Math.hypot(x, z);
  const valle = -Math.exp(-d * d / 900) * 4;      // hondonada donde vive el astrolabio
  const cresta = Math.max(0, d - 45) * 0.16;      // montañas hacia los bordes
  pos.setY(i, ruido(x, z) * (0.35 + cresta * 0.5) + valle + cresta);
}
geo.computeVertexNormals();
const terreno = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#dfe8f3', roughness: 0.95, metalness: 0, flatShading: true }));
scene.add(terreno);

// ---------- Astrolabio: anillos concéntricos con luz interior ----------
const astro = new THREE.Group();
astro.position.set(0, 5.5, 0);
scene.add(astro);
const matPiedra = new THREE.MeshStandardMaterial({ color: '#9fb0c4', roughness: 0.55, metalness: 0.35 });
const matGlow = new THREE.MeshBasicMaterial({ color: '#cfe6ff' });
const anillos = [];
[[4.2, 0.28], [3.2, 0.2], [2.3, 0.16], [1.5, 0.12]].forEach(([r, g], i) => {
  const a = new THREE.Mesh(new THREE.TorusGeometry(r, g, 16, 72), matPiedra);
  a.rotation.set(i * 0.7, i * 0.45, i * 0.2);
  astro.add(a); anillos.push(a);
});
const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 2), matGlow);
astro.add(nucleo);
const lucecita = new THREE.PointLight('#bfe0ff', 40, 30);
astro.add(lucecita);

// Pedestal con marcas (como el suelo circular del video)
const ped = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.6, 0.6, 64), new THREE.MeshStandardMaterial({ color: '#8d9db2', roughness: 0.6, metalness: 0.3 }));
ped.position.set(0, -1.5, 0); scene.add(ped);
for (const r of [5.2, 6.2]) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 96), matGlow);
  m.rotation.x = Math.PI / 2; m.position.set(0, -1.17, 0); scene.add(m);
}

// ---------- Cristales de hielo flotando (segunda escena) ----------
const cristales = new THREE.Group();
scene.add(cristales);
const matHielo = new THREE.MeshPhysicalMaterial({ color: '#dff0ff', roughness: 0.08, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.78, flatShading: true, clearcoat: 1 });
for (let i = 0; i < (movil ? 14 : 26); i++) {
  const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 + Math.random() * 1.1, 0), matHielo);
  const ang = Math.random() * Math.PI * 2, rad = 9 + Math.random() * 14;
  c.position.set(Math.cos(ang) * rad, 4 + Math.random() * 14, Math.sin(ang) * rad);
  c.scale.y = 1.6 + Math.random();
  c.userData = { v: (Math.random() - 0.5) * 0.6, ang, rad, y: c.position.y };
  cristales.add(c);
}

// ---------- Nieve (partículas) ----------
const N = movil ? 1200 : 3200;
const pg = new THREE.BufferGeometry();
const pp = new Float32Array(N * 3);
for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 120; pp[i * 3 + 1] = Math.random() * 40; pp[i * 3 + 2] = (Math.random() - 0.5) * 120; }
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const nieve = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.22, transparent: true, opacity: 0.85, depthWrite: false }));
scene.add(nieve);

// ---------- Ruta de cámara (se recorre con el scroll) ----------
const ruta = new THREE.CatmullRomCurve3([
  new THREE.Vector3(34, 14, 38),   // 1. Vista amplia
  new THREE.Vector3(18, 9, 22),
  new THREE.Vector3(8, 6.5, 11),   // 2. Acercamiento al astrolabio
  new THREE.Vector3(0, 6, 7.5),    // 3. Dentro de los anillos
  new THREE.Vector3(-9, 12, 12),   // 4. Cristales
  new THREE.Vector3(-6, 22, 24),   // 5. Ascenso, vista final
]);
const mira = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 5, 0), new THREE.Vector3(0, 5.5, 0), new THREE.Vector3(0, 5.5, 0),
  new THREE.Vector3(0, 5.5, 0), new THREE.Vector3(-2, 11, -4), new THREE.Vector3(0, 8, 0),
]);

// ---------- Post-procesado: brillo + aberración cromática según velocidad ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.7, 0.82);
composer.addPass(bloom);
const aberracion = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, fuerza: { value: 0 }, tiempo: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float fuerza; uniform float tiempo; varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv - .5; float d = length(c);
      vec2 off = c * d * fuerza;
      float r = texture2D(tDiffuse, vUv + off).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - off).b;
      vec3 col = vec3(r,g,b);
      col += (rnd(vUv*vec2(1920.,1080.) + tiempo) - .5) * .035;   // grano fino
      col *= smoothstep(.95, .35, d);                              // viñeta suave
      gl_FragColor = vec4(col, 1.);
    }`,
});
composer.addPass(aberracion);
composer.addPass(new OutputPass());

function ajustar() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 70 : 55;   // más ancho en vertical (celular)
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', ajustar);
ajustar();

// ---------- Scroll suavizado ----------
const pista = document.getElementById('pista');
const barra = document.getElementById('progreso');
const capitulos = [...document.querySelectorAll('[data-cap]')];
let objetivo = 0, actual = 0, previo = 0, vel = 0;
function leerScroll() {
  const max = pista.offsetHeight - window.innerHeight;
  objetivo = Math.min(1, Math.max(0, window.scrollY / max));
}
window.addEventListener('scroll', leerScroll, { passive: true });
leerScroll();

const reloj = new THREE.Timer();
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
let px = 0, py = 0;
window.addEventListener('pointermove', (e) => { px = e.clientX / window.innerWidth - 0.5; py = e.clientY / window.innerHeight - 0.5; }, { passive: true });

function marco() {
  reloj.update();
  const dt = Math.min(reloj.getDelta(), 0.05);
  const t = reloj.getElapsed();
  actual += (objetivo - actual) * (calm ? 1 : 1 - Math.pow(0.001, dt));   // amortiguación
  vel += ((Math.abs(actual - previo) / Math.max(dt, 1e-3)) - vel) * 0.12;
  previo = actual;

  ruta.getPoint(actual, tmp);
  mira.getPoint(actual, tmp2);
  camera.position.set(tmp.x + px * 1.6, tmp.y - py * 1.0, tmp.z);
  camera.lookAt(tmp2);

  if (!calm) {
    anillos.forEach((a, i) => { a.rotation.x += dt * (0.25 + i * 0.12); a.rotation.y += dt * (0.18 - i * 0.05); });
    nucleo.scale.setScalar(1 + Math.sin(t * 2) * 0.06);
    cristales.children.forEach((c) => {
      c.userData.ang += dt * c.userData.v * 0.15;
      c.position.x = Math.cos(c.userData.ang) * c.userData.rad;
      c.position.z = Math.sin(c.userData.ang) * c.userData.rad;
      c.position.y = c.userData.y + Math.sin(t + c.userData.rad) * 0.6;
      c.rotation.y += dt * c.userData.v;
    });
    const a = pg.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = a.getY(i) - dt * (1.2 + (i % 5) * 0.25);
      if (y < -2) y = 40;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.25);
    }
    a.needsUpdate = true;
  }

  aberracion.uniforms.fuerza.value = calm ? 0 : Math.min(0.05, vel * 0.25);
  aberracion.uniforms.tiempo.value = t % 100;
  scene.fog.density = 0.006 + 0.007 * Math.sin(actual * Math.PI);   // más niebla en el centro del viaje
  bloom.strength = 0.45 + 0.5 * Math.sin(actual * Math.PI * 0.9 + 0.2) ** 2;

  barra.style.transform = 'scaleX(' + actual.toFixed(4) + ')';
  capitulos.forEach((el, i) => {
    const centro = i / (capitulos.length - 1);   // primer capítulo en 0, último en 1
    const w = 0.5 / (capitulos.length - 1);   // mitad del tramo de este capítulo
    const cerca = Math.min(1, Math.max(0, (w * 0.9 - Math.abs(actual - centro)) / (w * 0.35)));   // meseta + fundido, sin solaparse
    el.style.opacity = cerca.toFixed(3);
    el.style.transform = 'translate3d(0,' + ((1 - cerca) * 24).toFixed(1) + 'px,0)';
    el.style.pointerEvents = cerca > 0.6 ? 'auto' : 'none';
  });

  composer.render();
  requestAnimationFrame(marco);
}
marco();
document.documentElement.classList.add('inm-listo');
