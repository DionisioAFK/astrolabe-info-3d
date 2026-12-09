/* Las 6 escenas. Cada una devuelve { group, update(t), luces[] }.
   Todo procedural: sin modelos ni texturas externas. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from './util.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0 }, o));
// Material que brilla (no le afecta la luz; k>1 hace que el bloom lo realce)
const glow = (hex, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k * 1.7), toneMapped: false });
const sombras = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };
const caja = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return sombras(m); };

// ============ 1 y 6. ASTROLABIO (portada y cierre): la brújula de la marca ============
export function astrolabio(seed = 3) {
  const g = new THREE.Group(), R = rng(seed);
  const metal = std('#c3cfdd', { metalness: 0.9, roughness: 0.26, envMapIntensity: 1.2 });
  const bronce = std('#8a98ad', { metalness: 0.75, roughness: 0.38, envMapIntensity: 1 });
  const piedra = std('#7e8da2', { metalness: 0.35, roughness: 0.55 });

  const base = sombras(new THREE.Mesh(new THREE.CylinderGeometry(7.4, 8.2, 0.9, 80), piedra)); base.position.y = 0.45; g.add(base);
  const paso = sombras(new THREE.Mesh(new THREE.CylinderGeometry(5.9, 6.5, 0.45, 80), bronce)); paso.position.y = 1.12; g.add(paso);
  [4.7, 5.25].forEach((r) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 120), glow('#bfe0ff', 1.8)); t.rotation.x = Math.PI / 2; t.position.y = 1.36; g.add(t); });
  // marcas de grado alrededor del pedestal
  const marcas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.05, 0.45), glow('#dfeeff', 1.4), 72);
  const o = new THREE.Object3D();
  for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, big = i % 6 === 0; o.position.set(Math.cos(a) * 5.55, 1.37, Math.sin(a) * 5.55); o.rotation.set(0, -a, 0); o.scale.set(big ? 1.6 : 1, 1, big ? 1.8 : 1); o.updateMatrix(); marcas.setMatrixAt(i, o.matrix); }
  g.add(marcas);

  const arm = new THREE.Group(); arm.position.y = 7.2; g.add(arm);
  const anillos = [];
  const specs = [[4.5, 0.17, 0, 0, 0], [3.7, 0.13, 0, 1.05, 0], [3.0, 0.11, 1.22, 0, 0.2], [2.2, 0.09, 0.35, -0.6, 0.3]];
  specs.forEach(([r, t, rx, ry, rz], i) => {
    const grp = new THREE.Group(); grp.rotation.set(rx, ry, rz);
    const ring = sombras(new THREE.Mesh(new THREE.TorusGeometry(r, t, 18, 120), i % 2 ? bronce : metal));
    grp.add(ring);
    const n = 48 + i * 12, ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.28, 0.1), glow('#e9f4ff', 1.5), n);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, big = k % 6 === 0; o.position.set(Math.cos(a) * (r + t + 0.1), Math.sin(a) * (r + t + 0.1), 0); o.rotation.set(0, 0, a); o.scale.set(1, big ? 1.8 : 1, 1); o.updateMatrix(); ticks.setMatrixAt(k, o.matrix); }
    grp.add(ticks);
    arm.add(grp); anillos.push(grp);
  });
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.06, 64), new THREE.MeshPhysicalMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.28, roughness: 0.08, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false }));
  arm.add(disco);
  const nucleo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 3), glow('#cfe8ff', 2.2)); arm.add(nucleo);
  // aguja roja: el rombo del logo de Astrolabe
  const aguja = new THREE.Group();
  const roja = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glow('#ff4a63', 1.9)); roja.scale.set(0.34, 2.5, 0.34); roja.position.y = 1.5;
  const blanca = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glow('#e8f1ff', 1.5)); blanca.scale.set(0.3, 2.2, 0.3); blanca.position.y = -1.4;
  aguja.add(roja, blanca); aguja.rotation.z = 0.5; arm.add(aguja);

  const luz = new THREE.PointLight('#c9e4ff', 70, 42, 1.6); luz.position.y = 7.2; g.add(luz);
  return {
    group: g, luces: [[luz, 70]],
    update(t) {
      anillos.forEach((a, i) => { a.rotation.x += 0.0019 * (i + 1) * (i % 2 ? -1 : 1); a.rotation.y += 0.0013 * (4 - i); });
      aguja.rotation.z = 0.5 + Math.sin(t * 0.35) * 0.4;
      nucleo.scale.setScalar(1 + Math.sin(t * 2.2) * 0.06);
      arm.position.y = 7.2 + Math.sin(t * 0.6) * 0.18;
    },
  };
}

// ============ 2. PUERTA (inmigración): el umbral y los 4 pasos ============
export function puerta() {
  const g = new THREE.Group();
  const piedra = std('#8a99ae', { roughness: 0.5, metalness: 0.2, envMapIntensity: 0.9 });
  const oscura = std('#5d6c82', { roughness: 0.55, metalness: 0.25 });
  for (const sx of [-1, 1]) {
    g.add(caja(3.6, 1.3, 3.6, oscura, sx * 7.2, 0.65, 0));
    g.add(caja(2.5, 17, 2.5, piedra, sx * 7.2, 9.8, 0));
    g.add(caja(3.3, 0.9, 3.3, oscura, sx * 7.2, 18.7, 0));
    g.add(caja(0.12, 14, 0.12, glow('#ffd29a', 1.8), sx * 5.9, 9.8, 1.0));   // filete de luz cálida
  }
  g.add(caja(19.4, 2.5, 3.2, piedra, 0, 20.4, 0));
  g.add(caja(20.4, 0.55, 3.6, oscura, 0, 21.95, 0));
  const baliza = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glow('#ff4a63', 2.2)); baliza.scale.set(0.8, 1.5, 0.8); baliza.position.y = 24; g.add(baliza);
  const lrojo = new THREE.PointLight('#ff6a7c', 40, 34, 1.7); lrojo.position.y = 24; g.add(lrojo);

  // el portal: cortina de luz con vetas que suben
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 18.2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      varying vec2 vUv; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float edge = smoothstep(0.,.2,vUv.x)*smoothstep(1.,.8,vUv.x)*smoothstep(0.,.08,vUv.y)*smoothstep(1.,.88,vUv.y);
        float s = n(vec2(vUv.x*7., vUv.y*1.6 - time*.22))*.6 + n(vec2(vUv.x*15., vUv.y*3. - time*.4))*.4;
        vec3 col = mix(vec3(1.,.66,.34), vec3(1.,.93,.82), vUv.y*.55 + s*.45);
        gl_FragColor = vec4(col*1.35, edge*(.22 + s*.55));
      }`,
  }));
  portal.position.set(0, 10.2, 0); g.add(portal);
  const lportal = new THREE.PointLight('#ffc27a', 90, 50, 1.5); lportal.position.set(0, 9, 3); g.add(lportal);

  // los 4 pasos: marcadores de luz que llevan al portal
  const pasos = [];
  for (let i = 0; i < 4; i++) {
    const z = 10 + i * 8.5, p = new THREE.Group(); p.position.set(0, 0.06, z);
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 40), std('#6f7f95', { metalness: 0.4, roughness: 0.4 })); disco.receiveShadow = true;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 8, 60), glow('#a9d4ff', 2)); aro.rotation.x = Math.PI / 2; aro.position.y = 0.09;
    const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 9, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe0ff').multiplyScalar(1.6), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    haz.position.y = 4.6;
    p.add(disco, aro, haz); g.add(p); pasos.push(p);
  }

  // avión de papel: llega volando (la migración)
  const pg = new THREE.BufferGeometry();
  const v = [0, 0, -1.7, -0.9, 0.12, 0.9, 0, -0.38, 0.55, 0, 0, -1.7, 0, -0.38, 0.55, 0.9, 0.12, 0.9, 0, 0, -1.7, -0.9, 0.12, 0.9, 0.9, 0.12, 0.9];
  pg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); pg.computeVertexNormals();
  const avion = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: THREE.DoubleSide, flatShading: true, emissive: '#ffe9cf', emissiveIntensity: 0.25 }));
  avion.scale.setScalar(1.7); avion.castShadow = true; g.add(avion);
  const ruta = new THREE.CatmullRomCurve3([[26, 15, 32], [8, 21, 24], [-14, 25, 12], [-24, 17, -4], [-12, 12, -16], [8, 10, -6], [22, 12, 12]].map((a) => new THREE.Vector3(...a)), true);
  const pa = new THREE.Vector3(), pb = new THREE.Vector3();

  return {
    group: g, luces: [[lrojo, 40], [lportal, 90]],
    update(t) {
      portal.material.uniforms.time.value = t;
      baliza.rotation.y = t * 0.8; baliza.position.y = 24 + Math.sin(t * 1.4) * 0.3;
      pasos.forEach((p, i) => { p.scale.setScalar(1 + Math.sin(t * 2 - i * 0.9) * 0.035); });
      const u = (t * 0.022) % 1; ruta.getPoint(u, pa); ruta.getPoint((u + 0.008) % 1, pb);
      avion.position.copy(pa); avion.lookAt(pb); avion.rotateZ(Math.sin(t * 1.3) * 0.25);
    },
  };
}

// ============ 3. PUEBLO QUEBEQUENSE: casas, iglesia, lago helado ============
function prisma(w, h, d) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
function casa(w, d, h, pared, techo, R) {
  const g = new THREE.Group();
  g.add(caja(w, h, d, std(pared, { roughness: 0.8 }), 0, h / 2, 0));
  const rh = Math.min(w * 0.55, 3.4);
  const roof = sombras(new THREE.Mesh(prisma(w + 0.9, rh, d + 0.9), std(techo, { roughness: 0.55, metalness: 0.35, envMapIntensity: 0.7 }))); roof.position.y = h; g.add(roof);
  const nieve = new THREE.Mesh(prisma(w + 0.95, rh * 0.86, d + 1.0), std('#f4f8fc', { roughness: 0.95 })); nieve.position.y = h + 0.16; nieve.receiveShadow = true; g.add(nieve);
  const ventana = (x, y, z, ry, ww = 0.95, hh = 1.2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), glow('#ffb458', 1.7)); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };
  ventana(-w * 0.26, h * 0.56, d / 2 + 0.02, 0); ventana(w * 0.26, h * 0.56, d / 2 + 0.02, 0);
  if (R() > 0.4) ventana(0, h + rh * 0.38, d / 2 + 0.5, 0, 0.7, 0.8);
  ventana(w / 2 + 0.02, h * 0.56, 0, Math.PI / 2); ventana(-w / 2 - 0.02, h * 0.56, 0, -Math.PI / 2);
  const puerta = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.9), new THREE.MeshStandardMaterial({ color: '#4b3326', roughness: 0.8 })); puerta.position.set(0, 0.95, d / 2 + 0.02); g.add(puerta);
  g.add(caja(0.75, 1.8, 0.75, std('#8a5a48'), w * 0.26, h + rh * 0.5, -d * 0.2));
  g.add(caja(0.95, 0.18, 0.95, std('#f4f8fc'), w * 0.26, h + rh * 0.5 + 0.95, -d * 0.2));
  return g;
}
export function pueblo() {
  const g = new THREE.Group(), R = rng(11);
  const paredes = ['#eadfce', '#d8c7a6', '#c8d3df', '#e6d2cc', '#cfdacf', '#efe6d8'];
  const techos = ['#b3342f', '#2d5f8a', '#3f7762', '#8c3b3b', '#38507a', '#a8452e'];
  [[-9.5, -2, 0.35, 6.2, 5, 4.4], [-3.5, 7.5, -0.2, 5.4, 4.6, 4], [8.5, 5.5, 0.55, 6.4, 5, 4.8], [11.8, -5.5, -0.5, 5.2, 4.6, 4.3], [-13, 7, 0.9, 5, 4.6, 3.9], [4, -12.5, 0.12, 6.2, 5, 4.6], [-6, -11, -0.35, 5.4, 4.8, 4.1]]
    .forEach(([x, z, ry, w, d, h], i) => { const c = casa(w, d, h, paredes[i % paredes.length], techos[(i * 5) % techos.length], R); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); });

  // iglesia parroquial
  const ig = new THREE.Group(); ig.position.set(1.2, 0, -5.5); ig.rotation.y = 0.12; g.add(ig);
  const piedra = std('#e8e3d9', { roughness: 0.8 }), plata = std('#aab8c8', { metalness: 0.85, roughness: 0.3, envMapIntensity: 1.2 });
  ig.add(caja(6, 6, 11, piedra, 0, 3, 0));
  const nave = sombras(new THREE.Mesh(prisma(6.8, 3.2, 11.6), plata)); nave.position.y = 6; ig.add(nave);
  ig.add(caja(4, 10.5, 4, piedra, 0, 5.25, 5.4));
  ig.add(caja(2.4, 2.4, 0.2, std('#38465c'), 0, 9, 7.45));
  const aguja = sombras(new THREE.Mesh(new THREE.ConeGeometry(2.9, 8.5, 8), plata)); aguja.position.set(0, 14.7, 5.4); ig.add(aguja);
  ig.add(caja(0.14, 1.6, 0.14, glow('#ffe2a0', 1.5), 0, 19.8, 5.4)); ig.add(caja(0.9, 0.14, 0.14, glow('#ffe2a0', 1.5), 0, 19.9, 5.4));
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.6), glow('#ffb458', 1.6)); w.position.set(sx * 3.02, 3.3, -3 + i * 3); w.rotation.y = sx * Math.PI / 2; ig.add(w); }
  const rosa = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), glow('#ffb458', 1.8)); rosa.position.set(0, 5.2, 7.42); ig.add(rosa);

  // farolas y luz cálida
  const luces = [];
  [[-2, 6], [6, 1], [-8, 3], [10, 10]].forEach(([x, z], i) => {
    const p = new THREE.Group(); p.position.set(x, 0, z);
    const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3, 6), std('#2a303c')); poste.position.y = 1.5;
    const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), glow('#ffc070', 2.2)); bulbo.position.y = 3.1;
    p.add(poste, bulbo); g.add(p);
    if (i === 0) { const l = new THREE.PointLight('#ffb766', 38, 30, 1.6); l.position.set(x, 3.4, z); g.add(l); luces.push([l, 38]); }
  });

  // lago helado con reflejos
  const lago = new THREE.Mesh(new THREE.CircleGeometry(10.5, 64), new THREE.MeshPhysicalMaterial({ color: '#b6d2e6', roughness: 0.1, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6 }));
  lago.rotation.x = -Math.PI / 2; lago.position.set(2 - 0, -0.55, 17); lago.receiveShadow = true; g.add(lago);
  return { group: g, luces, update() {} };
}

// ============ 4. TORRES DE DATOS (dinero y vivienda) ============
export function datos() {
  const g = new THREE.Group();
  const plat = sombras(new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 1, 96), std('#2b3b54', { metalness: 0.5, roughness: 0.35, envMapIntensity: 1 })), false, true); plat.position.y = 0.5; g.add(plat);
  [12.5, 14.6].forEach((r) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 8, 140), glow('#6fc0ff', 1.8)); t.rotation.x = Math.PI / 2; t.position.y = 1.02; g.add(t); });
  const vals = [3.4, 4.8, 4.2, 7, 8.8, 11, 13.6], tops = [], torres = [];
  const cristal = new THREE.MeshPhysicalMaterial({ color: '#8fc6ff', transparent: true, opacity: 0.26, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false });
  vals.forEach((v, i) => {
    const x = (i - 3) * 4.3, z = -Math.pow(i - 3, 2) * 0.55;
    const t = new THREE.Group(); t.position.set(x, 1, z);
    const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(2.3, v, 2.3), cristal); cuerpo.position.y = v / 2; cuerpo.renderOrder = 2;
    const borde = new THREE.LineSegments(new THREE.EdgesGeometry(cuerpo.geometry), new THREE.LineBasicMaterial({ color: '#d4ebff', transparent: true, opacity: 0.55 })); borde.position.copy(cuerpo.position);
    const nuc = new THREE.Mesh(new THREE.BoxGeometry(0.36, v * 0.98, 0.36), glow('#58b6ff', 1.5)); nuc.position.y = v / 2;
    const tapa = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 2.4), glow('#e6f4ff', 2.3)); tapa.position.y = v + 0.1;
    t.add(cuerpo, borde, nuc, tapa); g.add(t); torres.push(t);
    tops.push(new THREE.Vector3(x, 1 + v + 1.5, z));
  });
  const tendencia = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tops), 120, 0.075, 8, false), glow('#ffc766', 1.9)); g.add(tendencia);
  tops.forEach((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), glow('#ffd58a', 2.2)); s.position.copy(p); g.add(s); });
  const oro = std('#e6b64c', { metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
  const monedas = [];
  for (let i = 0; i < 3; i++) { const c = sombras(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 40), oro)); c.position.set(tops[6].x + 0.4, tops[6].y + 3 + i * 2, tops[6].z); g.add(c); monedas.push(c); }
  const luz = new THREE.PointLight('#7cc4ff', 90, 55, 1.5); luz.position.set(0, 12, 6); g.add(luz);
  return {
    group: g, luces: [[luz, 90]],
    update(t) {
      monedas.forEach((c, i) => { c.rotation.y = t * 1.2 + i; c.rotation.x = Math.sin(t + i) * 0.25; c.position.y = tops[6].y + 3 + i * 2 + Math.sin(t * 1.3 + i) * 0.3; });
      torres.forEach((tt, i) => { tt.children[3].scale.setScalar(1 + Math.sin(t * 1.6 - i * 0.5) * 0.03); });
    },
  };
}

// ============ 5. CRISTALES (aprende): conocimiento bajo la aurora ============
function geoCristal(r, h) {
  const a = new THREE.CylinderGeometry(r, r, h * 0.72, 6, 1, true); a.translate(0, h * 0.36, 0);
  const b = new THREE.ConeGeometry(r, h * 0.28, 6, 1, true); b.translate(0, h * 0.72 + h * 0.14, 0);
  return mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]);
}
export function cristales() {
  const g = new THREE.Group(), R = rng(21);
  const roca = sombras(new THREE.Mesh(new THREE.IcosahedronGeometry(9, 1), std('#3a495f', { roughness: 0.85, flatShading: true })), true, true);
  roca.scale.set(1, 0.3, 1); roca.position.y = 0.2; g.add(roca);
  const vidrio = new THREE.MeshPhysicalMaterial({ color: '#b8e4ff', transparent: true, opacity: 0.74, roughness: 0.04, metalness: 0.05, clearcoat: 1, flatShading: true, emissive: '#2f86c8', emissiveIntensity: 0.4, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false });
  const grupo = new THREE.Group(); grupo.position.y = 2; g.add(grupo);
  const centro = new THREE.Mesh(geoCristal(1.6, 17), vidrio); centro.renderOrder = 2; grupo.add(centro);
  const interior = new THREE.Mesh(geoCristal(0.55, 15), glow('#dff3ff', 1.7)); interior.position.y = 0.4; grupo.add(interior);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + R() * 0.4, rad = 2.6 + R() * 4.2, h = 5 + R() * 8;
    const c = new THREE.Mesh(geoCristal(0.7 + R() * 0.7, h), vidrio); c.renderOrder = 2;
    c.position.set(Math.cos(a) * rad, -0.3, Math.sin(a) * rad);
    c.rotation.set(Math.sin(a) * (0.2 + R() * 0.35), R() * 6, -Math.cos(a) * (0.2 + R() * 0.35));
    grupo.add(c);
  }
  // luciérnagas de ideas: pequeñas luces que orbitan
  const N = 140, motas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), glow('#cfeaff', 2), N), o = new THREE.Object3D();
  const par = Array.from({ length: N }, () => ({ r: 5 + R() * 11, y: 1 + R() * 16, v: (0.05 + R() * 0.12) * (R() > 0.5 ? 1 : -1), a: R() * 6.28, f: R() * 6 }));
  g.add(motas);
  const luz = new THREE.PointLight('#9fd8ff', 90, 50, 1.5); luz.position.set(0, 9, 3); g.add(luz);
  return {
    group: g, luces: [[luz, 90]],
    update(t) {
      grupo.rotation.y = t * 0.04;
      par.forEach((p, i) => { const a = p.a + t * p.v; o.position.set(Math.cos(a) * p.r, p.y + Math.sin(t * 0.8 + p.f) * 0.7, Math.sin(a) * p.r); o.scale.setScalar(0.7 + Math.sin(t * 2 + p.f) * 0.3); o.updateMatrix(); motas.setMatrixAt(i, o.matrix); });
      motas.instanceMatrix.needsUpdate = true;
    },
  };
}
