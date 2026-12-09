/* El mundo: terreno nevado continuo, cielo con aurora, pinos y nieve.
   Las 6 escenas viven a lo largo de un camino; la cámara lo recorre con el scroll. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, fbm, smooth, lerp, clamp } from './util.js';

// Centro de cada escena en el mundo (x, z). El terreno se aplana alrededor de cada una.
export const SCENES = {
  portada:     { x: 0,   z: 0 },      // la casa de invierno
  inmigracion: { x: -42, z: -70 },
  quebec:      { x: 26,  z: -150 },
  dinero:      { x: -34, z: -235 },
  aprende:     { x: 30,  z: -315 },
};
const LISTA = Object.values(SCENES);
// camino por donde llega la gente a la casa (se ve desde la ventana de la cabaña)
export const TRAYECTO = [[-80, 26], [-56, 16], [-34, 9], [-20, 5], [-13, 3.4], [-11.2, 6.8], [-6.5, 9.4], [0, 8.6]];
export function cercaDelTrayecto(x, z, r) {
  for (let i = 0; i < TRAYECTO.length - 1; i++) {
    const [ax, az] = TRAYECTO[i], [bx, bz] = TRAYECTO[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < r) return true;
  }
  return false;
}
export const LAGO = { x: SCENES.quebec.x + 2, z: SCENES.quebec.z + 17, r: 10.5 };

// x del camino central a esa profundidad (interpolación suave entre escenas)
export function pathX(z) {
  if (z >= LISTA[0].z) return LISTA[0].x;
  for (let i = 0; i < LISTA.length - 1; i++) {
    const a = LISTA[i], b = LISTA[i + 1];
    if (z <= a.z && z >= b.z) return lerp(a.x, b.x, smooth(0, 1, (a.z - z) / (a.z - b.z)));
  }
  return LISTA[LISTA.length - 1].x;
}

export function heightAt(x, z) {
  const dp = Math.abs(x - pathX(z));
  const colinas = fbm(x * 0.021 + 3.1, z * 0.021 - 1.7) * 11 + fbm(x * 0.07, z * 0.07) * 2.2;
  const lejos = smooth(10, 60, dp);
  let h = colinas * (0.3 + lejos * 0.7);
  // montañas a ambos lados del camino
  h += smooth(26, 100, dp) * (18 + (fbm(x * 0.034 - 7, z * 0.034 + 2) + 0.5) * 34);
  // aplanar cada escena
  for (let i = 0; i < LISTA.length; i++) {
    const d = Math.hypot(x - LISTA[i].x, z - LISTA[i].z);
    h = lerp(h, 0, 1 - smooth(15, 36, d));
  }
  // cuenca del lago (pueblo)
  const dl = Math.hypot(x - LAGO.x, z - LAGO.z);
  h -= (1 - smooth(LAGO.r * 0.55, LAGO.r + 3, dl)) * 1.9;
  return h;
}

export function crearTerreno({ movil }) {
  const W = 300, D = 540, cz = -130;
  const sx = movil ? 130 : 210, sz = movil ? 235 : 380;
  const geo = new THREE.PlaneGeometry(W, D, sx, sz);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, cz);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const nieve = new THREE.Color('#f1f5fb'), sombra = new THREE.Color('#9fb0c6'), roca = new THREE.Color('#566377'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const pend = 1 - n.getY(i);
    const alto = p.getY(i);
    c.copy(nieve).lerp(sombra, smooth(0.04, 0.2, pend) * 0.8).lerp(roca, smooth(0.22, 0.5, pend) * smooth(5, 22, alto) * 0.9);
    c.offsetHSL(0, 0, (fbm(p.getX(i) * 0.5, p.getZ(i) * 0.5, 2)) * 0.015);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, flatShading: true, envMapIntensity: 0.35 }));
  m.receiveShadow = !movil;
  return m;
}

// ---------- Cielo: degradado + estrellas + aurora (todo en un shader) ----------
export function crearCielo() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, aurora: { value: 0 }, night: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      varying vec3 vDir; uniform vec3 top; uniform vec3 bot; uniform float aurora; uniform float night; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float y = clamp(d.y, 0., 1.);
        vec3 col = mix(bot, top, pow(y, .5));
        vec2 sp = d.xz/(d.y+.32)*60.;
        float r = h(floor(sp));
        float st = step(.9968, r) * smoothstep(.08,.45,y) * night * (.55+.45*sin(time*1.7+r*60.));
        col += vec3(st);
        float band = fbm(vec2(d.x*2.6 + time*.018, d.y*5.2 - time*.04 + fbm(d.xz*3.)*.9));
        float cur = smoothstep(.40,.80,band) * smoothstep(.07,.28,y) * (1.-smoothstep(.55,.9,y));
        vec3 ac = mix(vec3(.10,.95,.55), vec3(.55,.35,.95), smoothstep(.15,.75,y + band*.3));
        col += ac * cur * aurora * 1.35;
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 20), mat);
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}

// ---------- Pinos instanciados (un solo dibujo para cientos) ----------
function geoPino() {
  const partes = [[1.75, 3.0, 1.9, 0.4], [1.4, 2.6, 3.5, 2.2], [1.0, 2.2, 4.9, 3.8]].map(([r, h, y]) => {
    const g = new THREE.ConeGeometry(r, h, 7, 1, true); g.translate(0, y, 0);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    const oscuro = new THREE.Color('#223f3d'), nev = new THREE.Color('#e3edf3'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = clamp((pos.getY(i) - (y - h / 2)) / h);
      c.copy(oscuro).lerp(nev, smooth(0.2, 0.85, t) * 0.88);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g.toNonIndexed();
  });
  const tronco = new THREE.CylinderGeometry(0.22, 0.3, 1.2, 5); tronco.translate(0, 0.6, 0);
  const pt = tronco.attributes.position, ct = new Float32Array(pt.count * 3);
  for (let i = 0; i < pt.count; i++) { ct[i * 3] = 0.2; ct[i * 3 + 1] = 0.14; ct[i * 3 + 2] = 0.1; }
  tronco.setAttribute('color', new THREE.BufferAttribute(ct, 3));
  partes.push(tronco.toNonIndexed());
  return mergeGeometries(partes);
}

export function crearPinos({ movil }) {
  const total = movil ? 260 : 760;
  const R = rng(42);
  const m = new THREE.InstancedMesh(geoPino(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), total);
  m.castShadow = !movil;
  const o = new THREE.Object3D();
  let k = 0, intentos = 0;
  while (k < total && intentos++ < total * 60) {
    const x = (R() - 0.5) * 230, z = 125 - R() * 510;
    const dp = Math.abs(x - pathX(z));
    if (dp > 75 && R() > 0.15) continue;
    if (dp < 17) continue;   // corredor libre para la cámara
    if (cercaDelTrayecto(x, z, 11)) continue;
    if (LISTA.some((s) => Math.hypot(x - s.x, z - s.z) < 33)) continue;
    if (Math.hypot(x - LAGO.x, z - LAGO.z) < LAGO.r + 3) continue;
    const y = heightAt(x, z);
    if (y > 17 && R() > 0.25) continue;
    const pend = Math.abs(heightAt(x + 1.5, z) - y) + Math.abs(heightAt(x, z + 1.5) - y);
    if (pend > 2.1) continue;
    const s = 0.55 + R() * 0.8;
    o.position.set(x, y - 0.25, z);
    o.rotation.set(0, R() * 6.28, 0);
    o.scale.set(s * (0.85 + R() * 0.3), s * (0.9 + R() * 0.5), s * (0.85 + R() * 0.3));
    o.updateMatrix();
    m.setMatrixAt(k++, o.matrix);
  }
  m.count = k;
  m.instanceMatrix.needsUpdate = true;
  return m;
}

// ---------- Nieve: partículas que se recolocan en la GPU alrededor de la cámara ----------
export function crearNieve({ movil }) {
  const N = movil ? 2600 : 7000;
  const g = new THREE.BufferGeometry();
  const a = new Float32Array(N * 3), R = rng(5);
  for (let i = 0; i < N; i++) { a[i * 3] = R(); a[i * 3 + 1] = R(); a[i * 3 + 2] = R(); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { cam: { value: new THREE.Vector3() }, time: { value: 0 }, op: { value: 0.9 }, px: { value: 1 } },
    vertexShader: `
      uniform vec3 cam; uniform float time; uniform float px; varying float vA;
      void main(){
        vec3 box = vec3(90., 46., 90.);
        vec3 p = position*box;
        p.y -= time*(1.4 + position.x*1.6);
        p.x += sin(time*.4 + position.z*30.)*1.3;
        vec3 w = mod(p - cam + box*.5, box) - box*.5 + cam;
        vec4 mv = viewMatrix*vec4(w,1.);
        float d = -mv.z;
        gl_PointSize = clamp(px*(.16+position.y*.22)*340./max(d,1.), 1., 22.*px);
        vA = smoothstep(95.,18.,d) * smoothstep(.2,2.,d);
        if (abs(w.x) < 8.6 && abs(w.z) < 6.7 && w.y < 5.2) vA = 0.;   // sin nieve dentro de la cabaña
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform float op; varying float vA;
      void main(){
        vec2 c = gl_PointCoord-.5; float r = length(c);
        float a = smoothstep(.5,.05,r) * vA * op;
        gl_FragColor = vec4(vec3(1.), a);
      }`,
  });
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  return p;
}
