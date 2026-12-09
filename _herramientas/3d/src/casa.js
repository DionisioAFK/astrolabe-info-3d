/* La cabaña de invierno: una casa de troncos hueca.
   Por fuera: humo, luces cálidas, porche y bosque nevado. Por dentro: salón con chimenea de piedra,
   vigas de madera, ventanales al bosque y cuatro rincones (uno por tema) que la cámara recorre al hacer scroll. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, smooth, clamp } from './util.js';
import { heightAt, TRAYECTO, cercaDelTrayecto } from './mundo.js';

export const CASA = { W: 16, D: 12, H: 4.7, T: 0.5, PISO: 0.3, CUMBRE: 3.4 };
const { W, D, H, T, PISO, CUMBRE } = CASA;

const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0 }, o));
const glow = (hex, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k * 1.7), toneMapped: false });
const caja = (w, h, d, mat, x = 0, y = 0, z = 0, sombra = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; return m;
};
const suave = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.08) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};
const cil = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 12) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; return m; };

// ---------- Texturas dibujadas en un canvas (sin archivos externos) ----------
function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function rep(tex, rx, ry) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; }
function granos(x, w, h, R, n, y0, alto, color, amp = 3) {
  for (let k = 0; k < n; k++) {
    x.strokeStyle = color.replace('A', (0.05 + R() * 0.12).toFixed(3)); x.lineWidth = 0.6 + R() * 1.1; x.beginPath();
    const yy = y0 + R() * alto; x.moveTo(0, yy);
    x.bezierCurveTo(w * 0.3, yy + (R() - 0.5) * amp, w * 0.65, yy + (R() - 0.5) * amp, w, yy + (R() - 0.5) * amp * 0.6); x.stroke();
  }
}
function texTroncos(semilla) {
  return lienzo(512, 512, (x, w, h) => {
    const R = rng(semilla), cursos = 8, hh = h / cursos;
    for (let i = 0; i < cursos; i++) {
      const y = i * hh, t = 0.86 + R() * 0.28, c = (a) => `rgb(${Math.min(255, 158 * t * a) | 0},${Math.min(255, 104 * t * a) | 0},${Math.min(255, 60 * t * a) | 0})`;
      const g = x.createLinearGradient(0, y, 0, y + hh);
      g.addColorStop(0, c(0.5)); g.addColorStop(0.22, c(1.12)); g.addColorStop(0.62, c(1)); g.addColorStop(1, c(0.4));
      x.fillStyle = g; x.fillRect(0, y, w, hh);
      granos(x, w, h, R, 26, y + 6, hh - 12, 'rgba(45,22,8,A)', 4);
      if (R() > 0.55) { const kx = R() * w, ky = y + hh * (0.35 + R() * 0.3), rg = x.createRadialGradient(kx, ky, 0, kx, ky, 12); rg.addColorStop(0, 'rgba(50,25,10,.7)'); rg.addColorStop(1, 'rgba(50,25,10,0)'); x.fillStyle = rg; x.fillRect(kx - 12, ky - 12, 24, 24); }
      x.fillStyle = 'rgba(20,9,3,.55)'; x.fillRect(0, y + hh - 3, w, 3);
    }
  });
}
function texTablas(base, linea, tablas, semilla) {
  return lienzo(512, 512, (x, w, h) => {
    const R = rng(semilla); x.fillStyle = base; x.fillRect(0, 0, w, h);
    const hh = h / tablas;
    for (let i = 0; i < tablas; i++) {
      const y = i * hh;
      x.fillStyle = `rgba(${R() > 0.5 ? '60,30,8' : '255,225,170'},${0.04 + R() * 0.09})`; x.fillRect(0, y, w, hh);
      granos(x, w, h, R, 16, y, hh, 'rgba(70,38,12,A)', 3);
      x.fillStyle = linea; x.fillRect(0, y + hh - 2.5, w, 2.5);
    }
  });
}
function texPiedra(semilla) {
  return lienzo(512, 512, (x, w, h) => {
    const R = rng(semilla); x.fillStyle = '#2f2b27'; x.fillRect(0, 0, w, h);
    const filas = 7, hh = h / filas;
    for (let f = 0; f < filas; f++) {
      let px = -R() * 60; const y = f * hh;
      while (px < w) {
        const ww = 52 + R() * 64, g = 96 + R() * 78, tono = R();
        const r = g + (tono > 0.6 ? 14 : 0), gg = g - 6 + (tono < 0.3 ? 6 : 0), b = g - 22 - (tono > 0.6 ? 8 : 0);
        const gr = x.createLinearGradient(px, y, px + ww, y + hh);
        gr.addColorStop(0, `rgb(${r + 22},${gg + 20},${b + 18})`); gr.addColorStop(1, `rgb(${r - 18},${gg - 18},${b - 16})`);
        x.fillStyle = gr; x.beginPath(); x.roundRect(px + 3, y + 3, ww - 6, hh - 6, 10 + R() * 8); x.fill();
        for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(${R() > 0.5 ? '0,0,0' : '255,255,255'},${0.03 + R() * 0.06})`; x.fillRect(px + 6 + R() * (ww - 14), y + 6 + R() * (hh - 14), 2 + R() * 7, 2 + R() * 5); }
        px += ww;
      }
    }
  });
}
function texYute() {
  return lienzo(256, 256, (x, w, h) => {
    const R = rng(9); x.fillStyle = '#cdb893'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${R() > 0.5 ? '120,90,55' : '250,238,210'},${0.1 + R() * 0.16})`; x.fillRect(0, R() * h, w, 1 + R() * 2); }
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${R() > 0.5 ? '120,90,55' : '250,238,210'},${0.08 + R() * 0.12})`; x.fillRect(R() * w, 0, 1 + R() * 2, h); }
    x.strokeStyle = 'rgba(86,60,38,.55)'; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
  });
}
function texBoucle(base) {
  return lienzo(256, 256, (x, w, h) => {
    const R = rng(21); x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const a = R(); x.fillStyle = a > 0.5 ? `rgba(255,252,244,${0.18 + R() * 0.2})` : `rgba(90,70,50,${0.05 + R() * 0.07})`; x.beginPath(); x.arc(R() * w, R() * h, 1 + R() * 2.4, 0, 6.3); x.fill(); }
  });
}
function texHalo() {
  return lienzo(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,190,110,1)'); g.addColorStop(0.5, 'rgba(255,170,90,.35)'); g.addColorStop(1, 'rgba(255,150,70,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
// Cuadros: paisaje de montaña al anochecer, mapa con la ruta hacia Quebec, gráfico de ahorro, globo terráqueo
function pintar(tipo, semilla) {
  const w = 640, h = tipo === 'globo' ? 320 : 440;
  return lienzo(w, h, (x) => {
    const R = rng(semilla);
    if (tipo === 'paisaje') {
      const g = x.createLinearGradient(0, 0, 0, h * 0.62); g.addColorStop(0, '#2a2668'); g.addColorStop(0.55, '#8a6bb0'); g.addColorStop(1, '#f2b88e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${R() * 0.8})`; x.fillRect(R() * w, R() * h * 0.4, 1.5, 1.5); }
      [['#52497e', 0.5, 90], ['#3b3566', 0.62, 70], ['#241f48', 0.72, 50]].forEach(([c, base, amp], k) => {
        x.fillStyle = c; x.beginPath(); x.moveTo(0, h);
        for (let px = 0; px <= w; px += 8) x.lineTo(px, h * base - Math.abs(Math.sin(px * (0.01 + k * 0.006) + k * 2)) * amp - Math.sin(px * 0.037 + k) * 14);
        x.lineTo(w, h); x.fill();
      });
      x.fillStyle = '#13102c'; for (let i = 0; i < 38; i++) { const px = R() * w, ph = 36 + R() * 60, py = h * 0.8 + R() * h * 0.18; x.beginPath(); x.moveTo(px, py - ph); x.lineTo(px - ph * 0.28, py); x.lineTo(px + ph * 0.28, py); x.fill(); }
      x.fillStyle = 'rgba(255,196,120,.95)'; x.fillRect(w * 0.62, h * 0.86, 22, 15); x.fillStyle = '#0d0a22'; x.beginPath(); x.moveTo(w * 0.62 - 5, h * 0.86); x.lineTo(w * 0.62 + 11, h * 0.86 - 14); x.lineTo(w * 0.62 + 27, h * 0.86); x.fill();
    } else if (tipo === 'mapa') {
      x.fillStyle = '#e8dcc0'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#9ec0cf'; x.fillRect(14, 14, w - 28, h - 28);
      x.strokeStyle = 'rgba(40,70,90,.25)'; x.lineWidth = 1; for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(14 + i * (w - 28) / 12, 14); x.lineTo(14 + i * (w - 28) / 12, h - 14); x.stroke(); } for (let i = 1; i < 7; i++) { x.beginPath(); x.moveTo(14, 14 + i * (h - 28) / 7); x.lineTo(w - 14, 14 + i * (h - 28) / 7); x.stroke(); }
      const tierra = (cx, cy, rx, ry, n) => { x.fillStyle = '#c9b585'; for (let i = 0; i < n; i++) { x.beginPath(); x.ellipse(cx + (R() - 0.5) * rx, cy + (R() - 0.5) * ry, rx * (0.25 + R() * 0.3), ry * (0.25 + R() * 0.3), R() * 3, 0, 6.3); x.fill(); } };
      tierra(w * 0.22, h * 0.34, 150, 110, 12); tierra(w * 0.3, h * 0.72, 90, 150, 9); tierra(w * 0.54, h * 0.4, 100, 100, 9); tierra(w * 0.58, h * 0.68, 90, 130, 8); tierra(w * 0.78, h * 0.4, 200, 120, 14); tierra(w * 0.86, h * 0.78, 70, 50, 5);
      x.setLineDash([9, 7]); x.strokeStyle = '#b8242c'; x.lineWidth = 4; x.beginPath(); x.moveTo(w * 0.62, h * 0.62); x.bezierCurveTo(w * 0.5, h * 0.12, w * 0.3, h * 0.1, w * 0.205, h * 0.3); x.stroke(); x.setLineDash([]);
      [[w * 0.62, h * 0.62], [w * 0.205, h * 0.3]].forEach(([px, py], i) => { x.fillStyle = i ? '#b8242c' : '#2f5d8a'; x.beginPath(); x.arc(px, py, 11, 0, 6.3); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 4, 0, 6.3); x.fill(); });
      x.fillStyle = '#3a2a1c'; x.font = 'bold 26px Georgia, serif'; x.fillText('Mi camino', 34, h - 28);
    } else if (tipo === 'grafico') {
      x.fillStyle = '#f2e6d0'; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(80,60,40,.22)'; x.lineWidth = 1; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(40, i * h / 6); x.lineTo(w - 40, i * h / 6); x.stroke(); }
      const bars = [0.16, 0.24, 0.3, 0.42, 0.5, 0.62, 0.76, 0.9];
      bars.forEach((v, i) => { const bw = 52, bx = 56 + i * 68, by = h - 54 - v * (h - 120); const g = x.createLinearGradient(0, by, 0, h - 54); g.addColorStop(0, '#e7b84a'); g.addColorStop(1, '#a8741c'); x.fillStyle = g; x.fillRect(bx, by, bw, h - 54 - by); });
      x.strokeStyle = '#2f5d8a'; x.lineWidth = 5; x.beginPath(); bars.forEach((v, i) => { const px = 82 + i * 68, py = h - 70 - v * (h - 120); i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke();
    } else if (tipo === 'globo') {
      x.fillStyle = '#2f6a9a'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#9db577'; for (let i = 0; i < 130; i++) { x.beginPath(); x.ellipse(R() * w, h * 0.15 + R() * h * 0.7, 10 + R() * 34, 8 + R() * 22, R() * 3, 0, 6.3); x.fill(); }
      x.fillStyle = '#f4f7fb'; x.fillRect(0, 0, w, 20); x.fillRect(0, h - 20, w, 20);
    }
  });
}
function cuadro(w, h, tex, mar = '#3b2412') {
  const g = new THREE.Group();
  g.add(caja(w + 0.22, h + 0.22, 0.08, std(mar, { roughness: 0.55 }), 0, 0, 0, false));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.32, roughness: 0.7 }));
  p.position.z = 0.045; g.add(p);
  return g;
}

// ---------- Abeto de calidad para el bosque ----------
function geoAbeto() {
  const piezas = [], n = 6;
  const oscuro = new THREE.Color('#1c3a35'), medio = new THREE.Color('#2b5348'), nev = new THREE.Color('#eef4fa'), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), r = 2.1 - t * 1.55, h = 2.4 - t * 0.7, y = 1.5 + i * 1.18;
    const g = new THREE.ConeGeometry(r, h, 10, 2, true); g.translate(0, y, 0);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), ru = rng(i + 3);
    for (let k = 0; k < pos.count; k++) {
      const u = clamp((pos.getY(k) - (y - h / 2)) / h);
      c.copy(oscuro).lerp(medio, u * 0.6).lerp(nev, smooth(0.15, 0.7, u) * 0.82 + (ru() - 0.5) * 0.06);
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); piezas.push(g.toNonIndexed());
  }
  const tr = new THREE.CylinderGeometry(0.2, 0.34, 1.6, 6); tr.translate(0, 0.8, 0);
  const ct = new Float32Array(tr.attributes.position.count * 3).fill(0.18); tr.setAttribute('color', new THREE.BufferAttribute(ct, 3)); piezas.push(tr.toNonIndexed());
  return mergeGeometries(piezas);
}

// ---------- Partículas (humo, brasas, vapor): se mueven enteras en la GPU ----------
function emisor(o) {
  const R = rng(o.semilla || 1), a = new Float32Array(o.N * 3);
  for (let i = 0; i < a.length; i++) a[i] = R();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: o.aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { time: { value: 0 }, vh: { value: 900 }, c0: { value: new THREE.Color(o.c0) }, c1: { value: new THREE.Color(o.c1) } },
    vertexShader: `
      uniform float time; uniform float vh; varying float vA; varying float vL;
      void main(){
        vec3 s = position; float life = fract(time*${o.ciclo.toFixed(3)} + s.x);
        vec3 p = vec3((s.y-.5)*${o.ancho.toFixed(3)}*(.3+life) + life*life*${o.deriva.toFixed(3)}*(.6+s.y*.8) + sin(life*6.+s.z*6.)*.35*life*${o.ancho.toFixed(3)},
                      life*${o.alto.toFixed(3)},
                      (s.z-.5)*${o.ancho.toFixed(3)}*(.3+life) + cos(life*5.+s.y*6.)*.3*life*${o.ancho.toFixed(3)});
        vec4 mv = modelViewMatrix*vec4(p,1.);
        float size = mix(${o.tam0.toFixed(3)}, ${o.tam1.toFixed(3)}, life)*(.7+s.y*.6);
        gl_PointSize = clamp(size*vh/max(-mv.z,.1), 1., 64.);
        vA = smoothstep(0.,.1,life)*pow(1.-life,1.6)*${o.alfa.toFixed(3)}; vL = life;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 c0; uniform vec3 c1; varying float vA; varying float vL;
      void main(){ float r = length(gl_PointCoord-.5); float a = smoothstep(.5,.0,r); a *= a; gl_FragColor = vec4(mix(c0,c1,vL), a*vA); }`,
  });
  const p = new THREE.Points(g, mat); p.frustumCulled = false; return p;
}

// ---------- Personas que llegan ----------
function persona(o) {
  const p = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.8, 4, 10), std(o.abrigo, { roughness: 0.9 })); cuerpo.position.y = 1.02; cuerpo.castShadow = true; p.add(cuerpo);
  const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), std(o.piel, { roughness: 0.8 })); cabeza.position.y = 1.83; p.add(cabeza);
  const gorro = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(o.gorro, { roughness: 0.9 })); gorro.position.y = 1.88; p.add(gorro);
  const pompon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std('#f2efe8')); pompon.position.y = 2.15; p.add(pompon);
  const bufanda = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.07, 8, 16), std(o.bufanda, { roughness: 0.9 })); bufanda.position.y = 1.6; bufanda.rotation.x = Math.PI / 2; p.add(bufanda);
  const piernas = [-1, 1].map((s) => { const pv = new THREE.Group(); pv.position.set(s * 0.14, 0.62, 0); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.62, 8), std('#2a2f3a')); l.position.y = -0.3; pv.add(l); p.add(pv); return pv; });
  if (o.mochila) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.24), std(o.mochila, { roughness: 0.8 })); m.position.set(0, 1.18, -0.3); p.add(m); }
  if (o.maleta) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.3), std(o.maleta, { roughness: 0.55, metalness: 0.2 })); m.position.set(0.62, 0.36, 0.1); m.castShadow = true; p.add(m); const asa = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), std('#222')); asa.position.set(0.62, 0.95, 0.1); p.add(asa); }
  if (o.linterna) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), glow('#ffc070', 2)); l.position.set(0.5, 0.95, 0.25); p.add(l); }
  p.scale.setScalar(o.escala || 1);
  p.userData = { piernas, cuerpo };
  return p;
}

// ---------- Paredes con huecos para puertas y ventanas ----------
function pared(largo, alto, huecos, matFn) {
  const g = new THREE.Group(), hs = [...huecos].sort((a, b) => a.x0 - b.x0);
  let cur = -largo / 2;
  const add = (x0, x1, y0, y1) => {
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, T), matFn(x1 - x0, y1 - y0));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m);
  };
  for (const h of hs) { add(cur, h.x0, 0, alto); add(h.x0, h.x1, 0, h.y0); add(h.x0, h.x1, h.y1, alto); cur = h.x1; }
  add(cur, largo / 2, 0, alto);
  return g;
}
function triangulo(base, alto, grosor) {
  const s = new THREE.Shape(); s.moveTo(-base / 2, 0); s.lineTo(base / 2, 0); s.lineTo(0, alto); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: grosor, bevelEnabled: false }); g.translate(0, 0, -grosor / 2); return g;
}

export function casa({ movil }) {
  const g = new THREE.Group(), R = rng(77);
  const luces = [], oculto = [], puntos = [], o = new THREE.Object3D(), col = new THREE.Color();

  // ---- materiales ----
  const tTroncos = texTroncos(5), tPino = texTablas('#d29b62', '#8d5d30', 6, 3), tViga = texTablas('#8a552b', '#4a2a12', 3, 8), tPiso = texTablas('#b98552', '#5c3a1c', 7, 9);
  const tPuerta = texTablas('#6a3f2a', '#2e1a10', 5, 12), tPied = texPiedra(4), tYute = texYute();
  const madera = (c, o2 = {}) => std(c, Object.assign({ map: rep(tViga, 1, 1), roughness: 0.62 }, o2));
  const viga = madera('#ffffff'), vigaOsc = std('#4a2c15', { roughness: 0.7, map: rep(tViga, 1, 1) });
  const crema = std('#f3e6d0', { roughness: 0.55 });
  const nieveMat = std('#f7faff', { roughness: 0.95 });
  const matPared = (w, h) => {
    const ext = std('#ffffff', { map: rep(tTroncos, w / 4, h / 4), bumpMap: rep(tTroncos, w / 4, h / 4), bumpScale: 2.4, roughness: 0.85 });
    const inn = std('#ffffff', { map: rep(tPino, w / 3.4, h / 3.4), roughness: 0.62 });
    const lado = std('#6a4326', { roughness: 0.8 });
    return [lado, lado, lado, lado, ext, inn];   // +z es siempre el lado de afuera
  };
  const piedraMat = (rx, ry) => std('#ffffff', { map: rep(tPied, rx, ry), bumpMap: rep(tPied, rx, ry), bumpScale: 3, roughness: 0.92 });
  const tela = (c, o2 = {}) => std(c, Object.assign({ roughness: 0.97 }, o2));
  const boucle = std('#ffffff', { map: rep(texBoucle('#efe6d4'), 3, 3), bumpMap: rep(texBoucle('#efe6d4'), 3, 3), bumpScale: 1.1, roughness: 1 });

  // ---- ventanas ----
  const vidrio = new THREE.MeshPhysicalMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.09, roughness: 0.04, metalness: 0, depthWrite: false, envMapIntensity: 1.2 });
  function ventana(h, cortinas) {
    const w = h.x1 - h.x0, al = h.y1 - h.y0, cx = (h.x0 + h.x1) / 2, cy = (h.y0 + h.y1) / 2, v = new THREE.Group(), f = 0.14;
    v.add(caja(w + 0.2, f + 0.04, T + 0.12, crema, cx, h.y1 + f / 2 - 0.02, 0, false), caja(w + 0.2, f + 0.04, T + 0.12, crema, cx, h.y0 - f / 2 + 0.02, 0, false),
      caja(f + 0.04, al, T + 0.12, crema, h.x0 - f / 2 + 0.02, cy, 0, false), caja(f + 0.04, al, T + 0.12, crema, h.x1 + f / 2 - 0.02, cy, 0, false));
    const cols = Math.max(1, Math.round(w / 1.7));
    for (let i = 1; i < cols; i++) v.add(caja(0.07, al, 0.1, crema, h.x0 + (w / cols) * i, cy, 0, false));
    if (al > 2.4) v.add(caja(w, 0.07, 0.1, crema, cx, cy + al * 0.2, 0, false));
    const cristal = new THREE.Mesh(new THREE.PlaneGeometry(w, al), vidrio); cristal.position.set(cx, cy, 0); cristal.renderOrder = 3; v.add(cristal); oculto.push(cristal);
    v.add(caja(w + 0.5, 0.1, 0.42, crema, cx, h.y0 - f - 0.04, 0.2, false));
    if (cortinas) {
      const tl = tela(cortinas, { roughness: 1 });
      [-1, 1].forEach((s) => v.add(suave(0.5, al + 0.35, 0.12, tl, s < 0 ? h.x0 + 0.28 : h.x1 - 0.28, cy, -0.34, 0.05)));
      const barra = cil(0.04, 0.04, w + 0.8, std('#2b1a0d'), cx, h.y1 + 0.32, -0.34, 8); barra.rotation.z = Math.PI / 2; v.add(barra);
    }
    return v;
  }
  const hFrente = [{ x0: -1.1, x1: 1.1, y0: PISO, y1: 3.55 }, { x0: -6, x1: -3.4, y0: 1.5, y1: 3.5 }, { x0: 3.4, x1: 6, y0: 1.5, y1: 3.5 }];
  const hIzq = [{ x0: -2.2, x1: 4.6, y0: 1.2, y1: 3.6 }];                // mira al camino (llegada de la gente)
  const hDer = [{ x0: -4.2, x1: 1.0, y0: 0.95, y1: 4.15 }];              // ventanal al bosque
  const frente = pared(W, H, hFrente, matPared); frente.position.set(0, 0, D / 2); g.add(frente);
  const atras = pared(W, H, [], matPared); atras.position.set(0, 0, -D / 2); atras.rotation.y = Math.PI; g.add(atras);
  const izq = pared(D, H, hIzq, matPared); izq.position.set(-W / 2, 0, 0); izq.rotation.y = -Math.PI / 2; g.add(izq);
  const der = pared(D, H, hDer, matPared); der.position.set(W / 2, 0, 0); der.rotation.y = Math.PI / 2; g.add(der);
  frente.add(ventana(hFrente[1], '#d8b98c'), ventana(hFrente[2], '#d8b98c'));
  izq.add(ventana(hIzq[0], '#c98a5a'));
  der.add(ventana(hDer[0], '#d8b98c'));

  // esquinas de troncos que sobresalen
  const nCurso = 9, extremos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.27, 0.27, 1.1, 12), std('#a8723f', { roughness: 0.85 }), nCurso * 4);
  let ke = 0;
  for (let c = 0; c < nCurso; c++) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    o.rotation.set(0, 0, 0); o.scale.setScalar(1);
    if (c % 2) { o.rotation.x = Math.PI / 2; o.position.set(sx * (W / 2 - 0.05), 0.55 + c * 0.5, sz * (D / 2 + 0.3)); } else { o.rotation.z = Math.PI / 2; o.position.set(sx * (W / 2 + 0.3), 0.55 + c * 0.5, sz * (D / 2 - 0.05)); }
    o.updateMatrix(); extremos.setMatrixAt(ke++, o.matrix);
  }
  extremos.castShadow = true; g.add(extremos);
  // cimiento de piedra
  g.add(caja(W + 0.5, 0.55, T + 0.25, piedraMat(8, 0.3), 0, 0.275, D / 2), caja(W + 0.5, 0.55, T + 0.25, piedraMat(8, 0.3), 0, 0.275, -D / 2), caja(T + 0.25, 0.55, D + 0.4, piedraMat(6, 0.3), -W / 2, 0.275, 0), caja(T + 0.25, 0.55, D + 0.4, piedraMat(6, 0.3), W / 2, 0.275, 0));

  // ---- suelo ----
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W - T * 2, D - T * 2), std('#ffffff', { map: rep(tPiso, (W - T * 2) / 3.2, (D - T * 2) / 3.2), roughness: 0.5 }));
  piso.rotation.x = -Math.PI / 2; piso.position.y = PISO; piso.receiveShadow = true; g.add(piso);
  g.add(caja(W - 0.2, 0.3, D - 0.2, std('#3a2a1e'), 0, PISO / 2 - 0.15, 0, false));

  // ---- tejado a dos aguas: por dentro, techo alto de madera con cerchas ----
  const rodada = Math.hypot(D / 2 + 0.9, CUMBRE + 0.1), ang = Math.atan2(CUMBRE + 0.1, D / 2 + 0.9);
  const lado = std('#4a2c15', { roughness: 0.8 });
  const techoMats = [lado, lado, nieveMat, std('#ffffff', { map: rep(tPino, (W + 2.4) / 3, rodada / 3), roughness: 0.6 }), lado, lado];
  for (const s of [1, -1]) {
    const losa = new THREE.Mesh(new THREE.BoxGeometry(W + 2.4, 0.26, rodada), techoMats);
    losa.position.set(0, H + CUMBRE - (CUMBRE + 0.1) / 2 - 0.02, s * (D / 4 + 0.45)); losa.rotation.x = s * ang; losa.castShadow = true; losa.receiveShadow = true; g.add(losa);
    const colcha = new THREE.Mesh(new RoundedBoxGeometry(W + 2.5, 0.42, rodada + 0.05, 2, 0.15), nieveMat);
    colcha.position.copy(losa.position).add(new THREE.Vector3(0, 0.3 * Math.cos(ang), s * 0.3 * Math.sin(ang))); colcha.rotation.x = s * ang; colcha.castShadow = true; colcha.receiveShadow = true; g.add(colcha);
    const borde = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), nieveMat, 16);
    for (let i = 0; i < 16; i++) { o.rotation.set(0, 0, 0); o.position.set(-W / 2 - 1 + (i / 15) * (W + 2), H - 0.12 + R() * 0.1, s * (D / 2 + 0.84)); o.scale.set(0.8 + R() * 0.5, 0.26 + R() * 0.14, 0.34); o.updateMatrix(); borde.setMatrixAt(i, o.matrix); }
    g.add(borde);
  }
  const caballete = cil(0.42, 0.42, W + 2.5, nieveMat, 0, H + CUMBRE + 0.18, 0, 14); caballete.rotation.z = Math.PI / 2; g.add(caballete);
  const fron = std('#ffffff', { map: rep(tPino, 0.3, 0.3), roughness: 0.65 });
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(triangulo(D + 0.5, CUMBRE - 0.08, T), fron); f.rotation.y = Math.PI / 2; f.position.set(sx * (W / 2), H, 0); f.castShadow = true; g.add(f); }
  // cerchas de madera vistas
  for (let i = -3; i <= 3; i++) {
    const tr = new THREE.Group(); tr.position.x = i * 2.3; g.add(tr);
    tr.add(caja(0.26, 0.3, D - T * 2, viga, 0, H - 0.16, 0, false));
    for (const s of [1, -1]) { const r = caja(0.24, 0.3, 6.55, viga, 0, H + 1.52, s * 2.88, false); r.rotation.x = s * 0.494; tr.add(r); }
    tr.add(caja(0.2, 0.22, 6.5, viga, 0, H + 1.25, 0, false), caja(0.2, 1.55, 0.2, viga, 0, H + 0.6, 0, false));
    for (const s of [1, -1]) { const p = caja(0.14, 1.05, 0.14, viga, 0, H + 0.62, s * 1.7, false); p.rotation.x = s * 0.62; tr.add(p); }
  }
  g.add(caja(W - T * 2, 0.3, 0.32, viga, 0, H + CUMBRE - 0.38, 0, false));
  for (const s of [1, -1]) [1.7, 3.6, 5.1].forEach((zz) => { const y = H + CUMBRE - 0.34 - (zz / 5.75) * 3.0 - 0.04; g.add(caja(W - T * 2, 0.16, 0.16, vigaOsc, 0, y + 0.05, s * zz, false)); });

  // ---- chimenea de piedra ----
  g.add(caja(2.6, 7.6, 1.35, piedraMat(1.6, 4), 0, 3.2 + 3.8, -5.07));
  g.add(caja(3.0, 0.3, 1.75, std('#5e5a56'), 0, 10.95, -5.07), caja(2.7, 0.2, 1.5, nieveMat, 0, 11.2, -5.07));
  g.add(caja(1.55, 3.0, 1.35, piedraMat(0.7, 1.2), -2.0, PISO + 1.5, -5.07), caja(1.55, 3.0, 1.35, piedraMat(0.7, 1.2), 2.0, PISO + 1.5, -5.07));
  g.add(caja(2.5, 1.0, 1.35, piedraMat(1, 0.5), 0, PISO + 2.5, -5.07));
  g.add(caja(5.4, 0.28, 1.95, piedraMat(2, 0.3), 0, PISO + 0.14, -4.82));
  g.add(caja(2.5, 1.7, 0.1, std('#16110e', { roughness: 1 }), 0, PISO + 1.05, -5.68, false));
  g.add(caja(4.8, 0.3, 1.7, madera('#ffffff'), 0, PISO + 3.3, -4.9));
  [-1.9, 1.9].forEach((x) => g.add(caja(0.22, 0.55, 0.9, madera('#ffffff'), x, PISO + 2.95, -4.95)));
  const llamaMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vUv; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float x = vUv.x-.5, y = vUv.y;
        float fl = n(vec2(vUv.x*3., y*2.-time*2.6))*.6 + n(vec2(vUv.x*8., y*4.-time*4.4))*.4;
        float m = (1.-y) * smoothstep(.5, .0, abs(x)*(1.+y*1.4) + y*.22 - fl*.34);
        vec3 col = mix(vec3(1.,.22,.02), vec3(1.,.8,.36), clamp((1.-y)*m*1.7,0.,1.));
        gl_FragColor = vec4(col*1.25, m*.9);
      }`,
  });
  const llamas = new THREE.Group(); llamas.position.set(0, PISO + 0.3, -5.15);
  [[0, 0], [Math.PI / 2, 0.1], [Math.PI / 4, -0.1]].forEach(([ry]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), llamaMat); p.position.y = 0.72; p.rotation.y = ry; llamas.add(p); oculto.push(p); });
  g.add(llamas);
  [[-0.55, 0.0, 0.12], [0.4, 0.04, -0.1], [0, 0.34, 0.04]].forEach(([x, y, rz]) => { const t = cil(0.16, 0.18, 1.5, std('#3b2518', { roughness: 1 }), x, PISO + 0.46 + y, -5.1, 8); t.rotation.set(0, 0, Math.PI / 2 + rz); g.add(t); });
  [[-0.9, 0.22], [0.0, 0.05], [0.9, 0.2]].forEach(([x, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), glow('#ff6a1c', 1.4)); b.position.set(x, PISO + 0.4, -5.0 + r); b.scale.set(1.6, 0.5, 1); g.add(b); });
  const brasas = emisor({ N: 44, alto: 2.6, ancho: 0.8, deriva: 0.2, tam0: 0.07, tam1: 0.01, ciclo: 0.32, alfa: 1, c0: '#ffa84a', c1: '#ff5a14', aditivo: true, semilla: 4 });
  brasas.position.set(0, PISO + 0.6, -5.0); g.add(brasas); puntos.push(brasas);
  const luzFuego = new THREE.PointLight('#ff8a3c', 40, 20, 1.7); luzFuego.position.set(0, PISO + 1.1, -4.2); g.add(luzFuego); luces.push([luzFuego, 40]);
  g.add(cil(0.55, 0.45, 0.6, std('#6b4a2c', { roughness: 0.95 }), -3.6, PISO + 0.3, -4.7, 14));
  for (let i = 0; i < 7; i++) { const l = cil(0.1, 0.1, 0.8, std('#5a3a22', { roughness: 1 }), -3.6 + (R() - 0.5) * 0.5, PISO + 0.62 + R() * 0.12, -4.7 + (R() - 0.5) * 0.4, 7); l.rotation.set(R() * 0.5, 0, Math.PI / 2 + (R() - 0.5) * 0.6); g.add(l); }
  const verde = std('#2f5a3c', { roughness: 0.95 });
  for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), verde); b.position.set(-2.2 + i * 0.17, PISO + 3.55 + Math.sin(i * 0.9) * 0.05, -4.55 + (R() - 0.5) * 0.2); b.scale.set(1.4, 0.9, 1.1); g.add(b); }
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), glow('#ffd9a0', 2.4)); b.position.set(-2 + i * 0.8, PISO + 3.6, -4.38); g.add(b); }
  const llamitas = [];
  [[-1.5, 0.5], [-1.2, 0.36], [1.3, 0.5], [1.6, 0.4]].forEach(([x, h2]) => {
    g.add(cil(0.08, 0.08, h2, std('#f3e8d4', { roughness: 0.6 }), x, PISO + 3.45 + h2 / 2, -4.85, 10));
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glow('#ffcf80', 2.6)); fl.position.set(x, PISO + 3.45 + h2 + 0.08, -4.85); fl.scale.y = 1.5; g.add(fl); llamitas.push(fl);
  });
  g.add(cil(0.28, 0.24, 0.6, std('#3a2a1e', { roughness: 0.7 }), 2.2, PISO + 3.75, -4.9, 14));
  const ramas = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 8), verde); ramas.position.set(2.2, PISO + 4.3, -4.9); g.add(ramas);

  // ---- sofá, sillones, mesa, alfombra ----
  function sofa(largo) {
    const s = new THREE.Group(), m = boucle;
    s.add(suave(largo, 0.46, 1.5, m, 0, 0.42, 0, 0.12));
    const n = Math.max(2, Math.round(largo / 1.35));
    for (let i = 0; i < n; i++) s.add(suave(largo / n - 0.1, 0.3, 1.08, m, -largo / 2 + (i + 0.5) * (largo / n), 0.78, 0.18, 0.12));
    s.add(suave(largo, 1.0, 0.42, m, 0, 0.98, -0.56, 0.14));
    [-1, 1].forEach((sg) => s.add(suave(0.42, 0.8, 1.52, m, sg * (largo / 2 - 0.18), 0.64, 0, 0.16)));
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.add(cil(0.07, 0.05, 0.22, std('#2a1a10'), x * (largo / 2 - 0.2), 0.11, z * 0.6, 8));
    return s;
  }
  const alfombra = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 5.0), std('#ffffff', { map: rep(tYute, 1, 1), bumpMap: rep(tYute, 4, 3), bumpScale: 1, roughness: 1 }));
  alfombra.rotation.x = -Math.PI / 2; alfombra.position.set(0, PISO + 0.012, -1.6); alfombra.receiveShadow = true; g.add(alfombra);
  const sf = sofa(4.4); sf.position.set(0, PISO, 1.3); sf.rotation.y = Math.PI; g.add(sf);
  [[-1.6, '#4b4742', 0.3], [-0.9, '#3d5a45', -0.2], [1.5, '#cdb892', 0.25], [0.95, '#8c4a2a', -0.25]].forEach(([x, c, ry]) => {
    const p = suave(0.52, 0.5, 0.2, tela(c, { roughness: 1 }), x, PISO + 1.26, 1.3 - 0.4, 0.09); p.rotation.set(-0.2, ry, 0); g.add(p);
  });
  const mantaA = suave(1.3, 0.1, 0.9, tela('#a8522c'), 1.7, PISO + 1.3, 1.65, 0.05); mantaA.rotation.set(0.5, 0, -0.12); g.add(mantaA);
  const mantaB = suave(1.2, 0.12, 0.8, tela('#f1e7d3'), -1.55, PISO + 0.98, 0.95, 0.05); mantaB.rotation.set(-0.08, 0.25, 0); g.add(mantaB);
  const cuero = tela('#7a4a2a', { roughness: 0.55 });
  [[-4.9, -2.3, 0.95], [4.9, -2.6, -0.95]].forEach(([x, z, ry]) => {
    const s = new THREE.Group(); s.position.set(x, PISO, z); s.rotation.y = ry; g.add(s);
    s.add(suave(1.25, 0.4, 1.2, cuero, 0, 0.38, 0, 0.14), suave(1.25, 0.95, 0.3, cuero, 0, 0.85, -0.5, 0.14), suave(0.28, 0.7, 1.2, cuero, -0.6, 0.62, 0, 0.12), suave(0.28, 0.7, 1.2, cuero, 0.6, 0.62, 0, 0.12), suave(0.82, 0.2, 0.9, tela('#e9dcc2'), 0, 0.66, 0.1, 0.08));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => s.add(cil(0.05, 0.04, 0.2, std('#2a1a10'), a * 0.5, 0.1, b * 0.5, 8)));
  });
  const mesa = new THREE.Group(); mesa.position.set(0, PISO, -2.2); g.add(mesa);
  mesa.add(suave(2.4, 0.14, 1.0, madera('#ffffff', { roughness: 0.5 }), 0, 0.5, 0, 0.06));
  [[-0.95, -0.32], [0.95, -0.32], [-0.95, 0.32], [0.95, 0.32]].forEach(([x, z]) => mesa.add(caja(0.14, 0.45, 0.14, vigaOsc, x, 0.23, z)));
  mesa.add(caja(1.9, 0.07, 0.1, vigaOsc, 0, 0.18, 0));
  [[-0.5, 0.15], [0.55, -0.16]].forEach(([x, z]) => mesa.add(cil(0.1, 0.08, 0.15, std('#f4efe6', { roughness: 0.35 }), x, 0.65, z, 16)));
  mesa.add(suave(0.5, 0.06, 0.36, std('#8b2f2a', { roughness: 0.6 }), 0.05, 0.6, 0.25, 0.02));
  mesa.add(suave(0.46, 0.05, 0.34, std('#2f5d8a', { roughness: 0.6 }), 0.08, 0.66, 0.26, 0.02));
  const ramita = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 7), verde); ramita.position.set(-0.05, 0.74, -0.2); mesa.add(ramita);
  mesa.add(cil(0.07, 0.07, 0.2, std('#f3e8d4'), 0.8, 0.67, 0.1, 10));
  const flamaMesa = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), glow('#ffcf80', 2.6)); flamaMesa.position.set(0.8, 0.82, 0.1); flamaMesa.scale.y = 1.5; mesa.add(flamaMesa); llamitas.push(flamaMesa);
  const vapor = emisor({ N: 16, alto: 0.9, ancho: 0.12, deriva: 0.1, tam0: 0.05, tam1: 0.2, ciclo: 0.34, alfa: 0.4, c0: '#fff4e4', c1: '#ffffff', semilla: 8 });
  vapor.position.set(-0.5, PISO + 0.82, -2.05); g.add(vapor); puntos.push(vapor);
  const vapor2 = vapor.clone(); vapor2.position.set(0.55, PISO + 0.82, -2.36); g.add(vapor2);

  // ---- lámparas de mesa ----
  const lamparaMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(1.9), toneMapped: false, side: THREE.DoubleSide });
  const hierro = std('#1c1816', { metalness: 0.7, roughness: 0.4 });
  function lampara(x, z) {
    const m = new THREE.Group(); m.position.set(x, PISO, z); g.add(m);
    m.add(cil(0.34, 0.34, 0.06, vigaOsc, 0, 0.78, 0, 16), cil(0.05, 0.05, 0.78, vigaOsc, 0, 0.39, 0, 8), cil(0.28, 0.28, 0.03, vigaOsc, 0, 0.02, 0, 16));
    m.add(cil(0.1, 0.16, 0.34, std('#d9cdb8', { roughness: 0.35 }), 0, 0.98, 0, 12));
    const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.4, 20, 1, true), lamparaMat); pant.position.y = 1.35; m.add(pant); oculto.push(pant);
  }
  lampara(3.0, 1.55); lampara(-3.0, 1.55);
  const luzL1 = new THREE.PointLight('#ffc27a', 6, 9, 1.8); luzL1.position.set(3.0, PISO + 1.4, 1.4); g.add(luzL1); luces.push([luzL1, 6]);
  const luzL2 = new THREE.PointLight('#ffc27a', 6, 9, 1.8); luzL2.position.set(-3.0, PISO + 1.4, 1.4); g.add(luzL2); luces.push([luzL2, 6]);

  // ---- candelabro de hierro ----
  const cand = new THREE.Group(); cand.position.set(0, H + 1.05, -0.4); g.add(cand);
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 8, 36), hierro); anillo.rotation.x = Math.PI / 2; cand.add(anillo);
  const anillo2 = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 8, 28), hierro); anillo2.rotation.x = Math.PI / 2; anillo2.position.y = 0.2; cand.add(anillo2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.85, z = Math.sin(a) * 0.85;
    cand.add(cil(0.06, 0.06, 0.26, std('#f3e8d4', { roughness: 0.6 }), x, 0.16, z, 8));
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow('#ffcf80', 2.8)); fl.position.set(x, 0.34, z); fl.scale.y = 1.6; cand.add(fl); llamitas.push(fl);
  }
  cand.add(cil(0.02, 0.02, 2.1, hierro, 0, 1.1, 0, 6));
  for (let i = 0; i < 4; i++) { const r = cil(0.015, 0.015, 0.95, hierro, 0, 0.5, 0, 5); r.position.set(Math.cos(i * 1.57) * 0.42, 0.6, Math.sin(i * 1.57) * 0.42); r.rotation.set(Math.sin(i * 1.57) * 0.47, 0, -Math.cos(i * 1.57) * 0.47); cand.add(r); }
  const luzCol = new THREE.PointLight('#ffcf8a', 15, 18, 1.6); luzCol.position.set(0, H + 0.6, -0.4); g.add(luzCol); luces.push([luzCol, 15]);

  // ---- cuadros ----
  const cp = cuadro(1.7, 1.17, pintar('paisaje', 3)); cp.position.set(2.3, 2.75, 5.7); cp.rotation.y = Math.PI; g.add(cp);
  const cp2 = cuadro(1.2, 0.84, pintar('paisaje', 8)); cp2.position.set(-2.3, 2.75, 5.7); cp2.rotation.y = Math.PI; g.add(cp2);
  const cp3 = cuadro(1.5, 1.03, pintar('paisaje', 15)); cp3.position.set(-5.3, 3.35, -5.7); g.add(cp3);

  // ---- Rincón 1 · Inmigración: mapa en la pared, escritorio, maletas ----
  const mapa = cuadro(2.9, 1.97, pintar('mapa', 5), '#2b1a0d'); mapa.position.set(-7.7, 3.05, -3.75); mapa.rotation.y = Math.PI / 2; g.add(mapa);
  const esc = new THREE.Group(); esc.position.set(-6.95, PISO, -3.75); g.add(esc);
  esc.add(suave(1.2, 0.09, 2.2, madera('#ffffff', { roughness: 0.45 }), 0, 0.82, 0, 0.04));
  [[-0.5, -0.95], [0.5, -0.95], [-0.5, 0.95], [0.5, 0.95]].forEach(([x, z]) => esc.add(caja(0.1, 0.78, 0.1, vigaOsc, x, 0.4, z)));
  esc.add(caja(0.9, 0.5, 0.7, vigaOsc, 0, 0.5, -0.65));
  esc.add(suave(0.28, 0.04, 0.2, std('#8b1d24', { roughness: 0.5 }), 0.05, 0.89, 0.2, 0.01), suave(0.3, 0.02, 0.4, std('#f4efe3', { roughness: 0.9 }), -0.2, 0.88, 0.55, 0.005), suave(0.3, 0.02, 0.4, std('#f4efe3', { roughness: 0.9 }), -0.1, 0.9, 0.5, 0.005));
  const lampE = new THREE.Group(); lampE.position.set(-0.3, 0.87, -0.8); esc.add(lampE);
  lampE.add(cil(0.12, 0.14, 0.04, hierro, 0, 0, 0, 12), cil(0.012, 0.012, 0.45, hierro, 0, 0.23, 0, 6));
  const pantE = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 14, 1, true), lamparaMat); pantE.position.set(0.05, 0.5, 0); pantE.rotation.z = 0.5; lampE.add(pantE); oculto.push(pantE);
  const silla = new THREE.Group(); silla.position.set(-5.95, PISO, -3.75); silla.rotation.y = -Math.PI / 2; g.add(silla);
  silla.add(suave(0.62, 0.1, 0.6, madera('#ffffff'), 0, 0.55, 0, 0.04), caja(0.62, 0.7, 0.08, vigaOsc, 0, 0.95, -0.28));
  [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].forEach(([x, z]) => silla.add(caja(0.07, 0.52, 0.07, vigaOsc, x, 0.27, z)));
  const maleta = (x, z, c, ry, sc = 1) => { const m = new THREE.Group(); m.position.set(x, PISO, z); m.rotation.y = ry; m.scale.setScalar(sc); g.add(m); m.add(suave(0.62, 0.9, 0.34, std(c, { roughness: 0.45, metalness: 0.2 }), 0, 0.5, 0, 0.06), caja(0.05, 0.4, 0.05, std('#222'), 0, 1.15, 0), caja(0.28, 0.05, 0.05, std('#222'), 0, 1.35, 0)); [-0.2, 0.2].forEach((dx) => m.add(cil(0.04, 0.04, 0.04, std('#111'), dx, 0.03, 0.1, 8))); };
  maleta(-6.9, -1.4, '#2f5d8a', 0.5); maleta(-6.4, -0.9, '#8c2f2f', 1.1, 0.85);
  g.add(suave(0.5, 0.66, 0.3, std('#c9742e', { roughness: 0.85 }), -2.4, PISO + 0.33, 4.9, 0.08));

  // ---- Rincón 2 · Vivir en Quebec: ventanal, banco con cojines, aldea en miniatura ----
  g.add(suave(1.0, 0.45, 5.9, std('#6a4a30', { roughness: 0.7, map: rep(tViga, 1, 2) }), W / 2 - T / 2 - 0.55, PISO + 0.225, -1.6, 0.05));
  [['#c9a14a', -3.6], ['#8c2f2f', -1.7], ['#3f5f86', 0.15]].forEach(([c, z]) => g.add(suave(0.7, 0.18, 1.4, tela(c), W / 2 - T / 2 - 0.6, PISO + 0.54, z, 0.07)));
  const aldea = new THREE.Group(); aldea.position.set(W / 2 - T / 2 - 0.55, PISO + 0.46, -2.2); g.add(aldea);
  aldea.add(suave(0.9, 0.06, 2.6, nieveMat, 0, 0.03, 0, 0.03));
  [[0, -0.9, '#c9744a', 0.5], [0.05, -0.3, '#d9b88a', 0.42], [-0.05, 0.4, '#9a5a3a', 0.46], [0.02, 0.95, '#b8d0e0', 0.38]].forEach(([x, z, c, hh]) => {
    const cs = new THREE.Group(); cs.position.set(x, 0.06, z); aldea.add(cs);
    cs.add(caja(0.36, hh * 0.6, 0.36, std(c, { roughness: 0.8 }), 0, hh * 0.3, 0));
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 4), std('#f4f7fb', { roughness: 0.9 })); t.position.y = hh * 0.6 + 0.12; t.rotation.y = Math.PI / 4; cs.add(t);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), glow('#ffd9a0', 2)); v.position.set(-0.19, hh * 0.32, 0); v.rotation.y = -Math.PI / 2; cs.add(v);
  });
  const torre = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), std('#9aa5b5', { metalness: 0.6, roughness: 0.4 })); torre.position.set(0.0, 0.62, 0.05); aldea.add(torre);
  [[-0.2, 1.15], [0.25, -1.2], [0.2, 0.0]].forEach(([x, z]) => { const a = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), std('#2b5348')); a.position.set(x, 0.24, z); aldea.add(a); });

  // ---- Rincón 3 · Dinero y vivienda ----
  const gr = cuadro(1.9, 1.3, pintar('grafico', 4), '#2b1a0d'); gr.position.set(W / 2 - T / 2 - 0.02, 3.0, 3.55); gr.rotation.y = -Math.PI / 2; g.add(gr);
  const es2 = new THREE.Group(); es2.position.set(7.0, PISO, 3.55); g.add(es2);
  es2.add(suave(1.15, 0.09, 2.4, madera('#ffffff', { roughness: 0.45 }), 0, 0.82, 0, 0.04));
  [[-0.5, -1.05], [0.5, -1.05], [-0.5, 1.05], [0.5, 1.05]].forEach(([x, z]) => es2.add(caja(0.1, 0.78, 0.1, vigaOsc, x, 0.4, z)));
  es2.add(caja(0.9, 0.5, 0.75, vigaOsc, 0.0, 0.5, 0.8));
  const oro = std('#e0b04a', { metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
  [[0.2, -0.7, 5], [0.0, -0.45, 3], [0.2, -0.38, 7]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) es2.add(cil(0.09, 0.09, 0.035, oro, x, 0.89 + i * 0.037, z, 14)); });
  const tarroM = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.4, 16), new THREE.MeshPhysicalMaterial({ color: '#d8ecf6', transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false })); tarroM.position.set(-0.1, 1.07, 0.1); es2.add(tarroM); oculto.push(tarroM);
  const monedas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), oro, 40);
  for (let i = 0; i < 40; i++) { o.position.set(-0.1 + (R() - 0.5) * 0.22, 0.91 + (i / 40) * 0.2, 0.1 + (R() - 0.5) * 0.22); o.rotation.set(R() * 0.5, R() * 3, R() * 0.5); o.scale.setScalar(1); o.updateMatrix(); monedas.setMatrixAt(i, o.matrix); }
  es2.add(monedas);
  const casita = new THREE.Group(); casita.position.set(0.1, 0.87, 0.75); es2.add(casita);
  casita.add(caja(0.34, 0.22, 0.3, std('#e9dcc2', { roughness: 0.8 }), 0, 0.11, 0));
  const tc = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.2, 4), std('#a8452e', { roughness: 0.8 })); tc.position.y = 0.32; tc.rotation.y = Math.PI / 4; casita.add(tc);
  es2.add(suave(0.52, 0.04, 0.38, std('#f4efe3', { roughness: 0.9 }), 0.05, 0.88, 0.3, 0.01), suave(0.2, 0.03, 0.3, std('#2a2a2a', { roughness: 0.5 }), -0.28, 0.88, 0.1, 0.01));
  const lampD = new THREE.Group(); lampD.position.set(-0.3, 0.87, 1.0); es2.add(lampD);
  lampD.add(cil(0.1, 0.12, 0.04, hierro, 0, 0, 0, 12), cil(0.012, 0.012, 0.4, hierro, 0, 0.2, 0, 6));
  const pantD = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.15, 0.17, 14, 1, true), lamparaMat); pantD.position.set(0, 0.45, 0); lampD.add(pantD); oculto.push(pantD);
  const sillaD = new THREE.Group(); sillaD.position.set(6.0, PISO, 3.55); sillaD.rotation.y = Math.PI / 2; g.add(sillaD);
  sillaD.add(suave(0.62, 0.1, 0.6, madera('#ffffff'), 0, 0.55, 0, 0.04), caja(0.62, 0.7, 0.08, vigaOsc, 0, 0.95, -0.28));
  [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].forEach(([x, z]) => sillaD.add(caja(0.07, 0.52, 0.07, vigaOsc, x, 0.27, z)));

  // ---- Rincón 4 · Aprende: bibliotecas, sillón de lectura, globo ----
  function estante(x, conGlobo) {
    const e = new THREE.Group(); e.position.set(x, PISO, -5.45); g.add(e);
    const mad = madera('#ffffff', { roughness: 0.6 });
    e.add(caja(3.0, 3.9, 0.08, vigaOsc, 0, 1.95, -0.26), caja(0.1, 3.9, 0.55, mad, -1.45, 1.95, 0), caja(0.1, 3.9, 0.55, mad, 1.45, 1.95, 0), caja(3.0, 0.12, 0.6, mad, 0, 3.9, 0));
    for (let i = 0; i < 5; i++) e.add(caja(2.9, 0.07, 0.54, mad, 0, 0.08 + i * 0.9, 0));
    const libros = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.62, 0.38), std('#ffffff', { roughness: 0.8 }), 120);
    const cols = ['#8c2f2f', '#2f5d8a', '#3f7762', '#c9a14a', '#6a4a8a', '#d9d2c6', '#a8452e', '#2b3a55'];
    let nl = 0;
    for (let f = 0; f < 4; f++) {
      let px = -1.38; const tope = f === 3 && conGlobo ? -0.2 : 1.34;
      while (px < tope && nl < 120) { const an = 0.07 + R() * 0.08, al = 0.4 + R() * 0.2; o.position.set(px + an / 2, 0.12 + f * 0.9 + al / 2 + 0.01, 0); o.rotation.set(0, 0, R() > 0.93 ? 0.22 : 0); o.scale.set(an / 0.1, al / 0.62, 0.8 + R() * 0.2); o.updateMatrix(); libros.setMatrixAt(nl, o.matrix); libros.setColorAt(nl, col.set(cols[Math.floor(R() * cols.length)])); nl++; px += an + 0.004; }
    }
    libros.count = nl; e.add(libros);
    e.add(cil(0.12, 0.1, 0.26, std('#d8cbb4', { roughness: 0.4 }), 0.5, 0.2 + 0.9 * 3 + 0.17, 0, 14), cil(0.1, 0.14, 0.3, std('#7a4a2a', { roughness: 0.6 }), -0.3, 0.2 + 0.9 * 2 + 0.15, 0.05, 14));
    const planta = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), verde); planta.position.set(0.5, 0.2 + 0.9 * 3 + 0.46, 0); planta.scale.y = 0.8; e.add(planta);
    if (conGlobo) {
      const globo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), std('#ffffff', { map: pintar('globo', 12), roughness: 0.45 })); globo.position.set(0.9, 0.9 * 3 + 0.5, 0.05); globo.rotation.z = 0.4; e.add(globo);
      e.add(cil(0.2, 0.22, 0.05, vigaOsc, 0.9, 0.9 * 3 + 0.12, 0.05, 14));
    }
  }
  estante(-5.3, false); estante(5.3, true);
  const lect = new THREE.Group(); lect.position.set(5.3, PISO, -2.5); lect.rotation.y = -0.45; g.add(lect);
  const verdeSof = tela('#566b56');
  lect.add(suave(1.3, 0.42, 1.25, verdeSof, 0, 0.38, 0, 0.15), suave(1.3, 1.0, 0.32, verdeSof, 0, 0.88, -0.5, 0.15), suave(0.3, 0.72, 1.25, verdeSof, -0.62, 0.64, 0, 0.13), suave(0.3, 0.72, 1.25, verdeSof, 0.62, 0.64, 0, 0.13), suave(0.84, 0.2, 0.92, tela('#e9dcc2'), 0, 0.66, 0.1, 0.09));
  const mantaC = suave(0.9, 0.1, 0.6, tela('#d9c2a0'), 0.1, 1.2, -0.1, 0.05); mantaC.rotation.set(-0.6, 0.2, 0); lect.add(mantaC);
  lect.add(suave(0.7, 0.4, 0.7, cuero, 0, 0.2, 1.05, 0.14));
  const pie = new THREE.Group(); pie.position.set(6.7, PISO, -3.5); g.add(pie);
  pie.add(cil(0.2, 0.22, 0.04, hierro, 0, 0.02, 0, 14), cil(0.018, 0.018, 1.9, hierro, 0, 0.97, 0, 6));
  const pantP = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.44, 20, 1, true), lamparaMat); pantP.position.y = 2.0; pie.add(pantP); oculto.push(pantP);
  const luzPie = new THREE.PointLight('#ffc27a', 5, 8, 1.8); luzPie.position.set(6.7, PISO + 1.9, -3.5); g.add(luzPie); luces.push([luzPie, 5]);

  // ---- puerta que se abre ----
  const pivote = new THREE.Group(); pivote.position.set(-1.1, PISO, D / 2); g.add(pivote);
  const hojaMat = std('#ffffff', { map: rep(tPuerta, 0.7, 1), roughness: 0.6, emissive: new THREE.Color('#ffb36b'), emissiveIntensity: 0 });
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.22, 0.14), hojaMat); hoja.position.set(1.1, 1.61, 0); hoja.castShadow = true; pivote.add(hoja);
  [[0.55, 2.35], [1.65, 2.35], [0.55, 0.8], [1.65, 0.8]].forEach(([x, y]) => pivote.add(caja(0.8, 1.2, 0.04, std('#7a4a32', { roughness: 0.6 }), x, y, 0.08, false)));
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), std('#d9b25a', { metalness: 1, roughness: 0.25, envMapIntensity: 1.6 })); pomo.position.set(1.85, 1.5, 0.14); pivote.add(pomo);
  const corona = new THREE.Group(); corona.position.set(1.1, 2.3, 0.1); pivote.add(corona);
  corona.add(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 8, 28), std('#2f5a3c', { roughness: 0.95 })));
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), std('#b8242c', { roughness: 0.5 })); const a = (i / 7) * Math.PI * 2; b.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.08); corona.add(b); }
  const lazo = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), std('#b8242c', { roughness: 0.6 })); lazo.position.set(0.28, -0.3, 0.1); corona.add(lazo);
  const golpear = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 8, 48), glow('#ffd58a', 2.4)); golpear.position.set(1.1, 1.5, 0.2); golpear.visible = false; pivote.add(golpear);
  [caja(0.14, 3.6, T + 0.1, crema, -1.17, PISO + 1.8, D / 2, false), caja(0.14, 3.6, T + 0.1, crema, 1.17, PISO + 1.8, D / 2, false), caja(2.5, 0.16, T + 0.1, crema, 0, PISO + 3.4, D / 2, false)].forEach((m) => g.add(m));
  const golpe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.5, 0.5), new THREE.MeshBasicMaterial({ visible: false })); golpe.position.set(0, PISO + 1.75, D / 2 + 0.1); g.add(golpe);

  // ---- porche ----
  g.add(caja(5.4, 0.2, 2.6, std('#ffffff', { map: rep(tPiso, 2.4, 1.2), roughness: 0.7 }), 0, 0.2, D / 2 + 1.3));
  g.add(caja(3.2, 0.16, 0.6, piedraMat(1.4, 0.2), 0, 0.08, D / 2 + 2.9), caja(2.9, 0.16, 0.5, piedraMat(1.2, 0.2), 0, 0.17, D / 2 + 2.55));
  [[-2.55, 8.35], [2.55, 8.35]].forEach(([x, z]) => g.add(cil(0.13, 0.15, 3.3, std('#ffffff', { map: rep(tViga, 0.4, 2), roughness: 0.7 }), x, 1.95, z, 10)));
  const barand = (x0, x1, z) => { g.add(caja(Math.abs(x1 - x0), 0.1, 0.1, viga, (x0 + x1) / 2, 1.3, z)); g.add(caja(Math.abs(x1 - x0), 0.08, 0.08, viga, (x0 + x1) / 2, 0.55, z)); for (let x = x0 + 0.2; x < x1; x += 0.35) g.add(caja(0.06, 0.78, 0.06, vigaOsc, x, 0.92, z, false)); };
  barand(-2.6, -1.35, 8.35); barand(1.35, 2.6, 8.35);
  const tejadillo = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.2, 3.0), [lado, lado, nieveMat, std('#ffffff', { map: rep(tPino, 2, 1), roughness: 0.6 }), lado, lado]);
  tejadillo.position.set(0, 3.95, D / 2 + 1.35); tejadillo.rotation.x = 0.17; tejadillo.castShadow = true; g.add(tejadillo);
  const tn = new THREE.Mesh(new RoundedBoxGeometry(6.1, 0.3, 3.05, 2, 0.12), nieveMat); tn.position.set(0, 4.14, D / 2 + 1.37); tn.rotation.x = 0.17; g.add(tn);
  const farol = new THREE.Group(); farol.position.set(1.95, 2.95, D / 2 + 0.3); g.add(farol);
  farol.add(caja(0.08, 0.5, 0.08, std('#222'), 0, 0.1, -0.05, false));
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), glow('#ffc070', 2.4)); fb.position.y = -0.2; farol.add(fb);
  const luzPorche = new THREE.PointLight('#ffc27a', 8, 13, 1.6); luzPorche.position.set(1.95, 2.6, D / 2 + 1.4); g.add(luzPorche); luces.push([luzPorche, 8]);

  // ---- luces de fiesta bajo el alero, leña, muñeco de nieve, montones de nieve ----
  const NE = 30, alero = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 8, 6), glow('#ffd9a0', 2.1), NE);
  for (let i = 0; i < NE; i++) { const t = i / (NE - 1), x = -8.9 + t * 17.8; o.position.set(x, H - 0.4 - Math.abs(Math.sin(t * Math.PI * 8)) * 0.18, D / 2 + 0.8); o.scale.setScalar(Math.abs(x) < 3.2 ? 0.0001 : 1); o.rotation.set(0, 0, 0); o.updateMatrix(); alero.setMatrixAt(i, o.matrix); }
  g.add(alero);
  const lena = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 1.5, 8), std('#6a4a30', { roughness: 1 }), 21);
  let k = 0; for (let fila = 0; fila < 4; fila++) for (let c = 0; c < 6 - fila && k < 21; c++) { o.position.set(W / 2 + 1.5, 0.2 + fila * 0.3, -4.2 + c * 0.36 + fila * 0.18); o.rotation.set(Math.PI / 2, 0, 0.0); o.scale.setScalar(1); o.updateMatrix(); lena.setMatrixAt(k++, o.matrix); }
  lena.count = k; lena.castShadow = true; g.add(lena);
  const muneco = new THREE.Group(); muneco.position.set(-11.5, 0, 12.2); g.add(muneco);
  [[0.95, 0.9], [0.7, 2.0], [0.5, 2.85]].forEach(([r, y]) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), nieveMat); e.position.y = y; e.castShadow = true; muneco.add(e); });
  const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8), std('#e87a2a')); nariz.rotation.x = Math.PI / 2; nariz.position.set(0, 2.85, 0.55); muneco.add(nariz);
  const bufM = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 8, 20), std('#b8242c', { roughness: 0.9 })); bufM.position.y = 2.4; bufM.rotation.x = Math.PI / 2; muneco.add(bufM);
  muneco.rotation.y = 0.6;
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), nieveMat); const d = 10.5 + R() * 1.6; m.position.set(Math.cos(a) * d * 0.95, 0, Math.sin(a) * d * 0.78); m.scale.set(1.8 + R() * 1.4, 0.5 + R() * 0.35, 1.5 + R() * 1.1); m.receiveShadow = true; if (Math.abs(m.position.z) < 9.5 && Math.abs(m.position.x) < 4) continue; g.add(m); }

  // ---- bosque de abetos alrededor (también se ve por las ventanas) ----
  const abetos = new THREE.InstancedMesh(geoAbeto(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), movil ? 80 : 190);
  abetos.castShadow = !movil;
  let na = 0, intentos = 0;
  const ocupado = (x, z) => (Math.abs(x) < 10.5 && Math.abs(z) < 9.5) || (z > 0 && Math.abs(x) < 15 && z < 70) || cercaDelTrayecto(x, z, 8);
  while (na < abetos.count && intentos++ < 6000) {
    const forzado = na < 40, x = forzado ? 11 + R() * 16 : (R() - 0.5) * 140, z = forzado ? (R() - 0.5) * 24 : -50 + R() * 90;
    if (ocupado(x, z)) continue;
    if (!forzado && Math.hypot(x, z) < 14) continue;
    const s = 0.9 + R() * 0.85;
    o.position.set(x, heightAt(x, z) - 0.2, z); o.rotation.set(0, R() * 6.28, 0); o.scale.set(s * (0.9 + R() * 0.25), s * (1 + R() * 0.45), s * (0.9 + R() * 0.25)); o.updateMatrix(); abetos.setMatrixAt(na++, o.matrix);
  }
  abetos.count = na; g.add(abetos);

  // ---- el camino por donde llega la gente, huellas, faroles ----
  const trayecto = new THREE.CatmullRomCurve3(TRAYECTO.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const pa = new THREE.Vector3(), pb = new THREE.Vector3();
  const NH = 78, huellas = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.42), new THREE.MeshBasicMaterial({ color: '#7a8cb8', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), NH);
  for (let i = 0; i < NH; i++) {
    const u = i / (NH - 1); trayecto.getPointAt(u, pa); trayecto.getPointAt(Math.min(1, u + 0.004), pb);
    const dx = pb.x - pa.x, dz = pb.z - pa.z, L = Math.hypot(dx, dz) || 1, lado2 = i % 2 ? 1 : -1;
    o.position.set(pa.x - (dz / L) * 0.2 * lado2, heightAt(pa.x, pa.z) + 0.05, pa.z + (dx / L) * 0.2 * lado2);
    o.rotation.order = 'YXZ'; o.rotation.set(-Math.PI / 2, 0, 0); o.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.atan2(dx, dz)); o.scale.setScalar(1); o.updateMatrix(); huellas.setMatrixAt(i, o.matrix);
    o.quaternion.identity();
  }
  o.rotation.order = 'XYZ';
  g.add(huellas);
  [0.2, 0.36, 0.52, 0.68, 0.82].forEach((u) => {
    trayecto.getPointAt(u, pa); const poste = new THREE.Group(); poste.position.set(pa.x + 1.4, heightAt(pa.x, pa.z), pa.z - 1.4);
    const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.6, 6), std('#2a303c')); pt.position.y = 1.3; const bb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), glow('#ffc070', 2.2)); bb.position.y = 2.7;
    poste.add(pt, bb); g.add(poste);
  });
  const gente = [
    { abrigo: '#b5382f', piel: '#e8b894', gorro: '#2f5d8a', bufanda: '#f2efe8', maleta: '#2f5d8a' },
    { abrigo: '#2f6aa5', piel: '#a8704c', gorro: '#d8a02e', bufanda: '#b5382f', mochila: '#c9742e' },
    { abrigo: '#d8a02e', piel: '#f1c9a5', gorro: '#b5382f', bufanda: '#2f6aa5', linterna: true, escala: 0.62 },
    { abrigo: '#3f8b6a', piel: '#7a4a32', gorro: '#f2efe8', bufanda: '#d8a02e', maleta: '#8c2f2f', mochila: '#2f5d8a' },
    { abrigo: '#7a4a9a', piel: '#d9a37a', gorro: '#2a2f3a', bufanda: '#f2efe8', mochila: '#3f8b6a' },
    { abrigo: '#cf6a3a', piel: '#a8704c', gorro: '#3f8b6a', bufanda: '#f2efe8', escala: 0.56 },
    { abrigo: '#d9d2c6', piel: '#f1c9a5', gorro: '#7a2f2f', bufanda: '#2f6aa5', linterna: true },
    { abrigo: '#cf6a3a', piel: '#e8b894', gorro: '#2f5d8a', bufanda: '#d8a02e', maleta: '#c9a14a' },
  ].map((c, i) => { const p = persona(c); g.add(p); return { p, u0: 0.04 + i * 0.052, ph: i * 1.7, esc: c.escala || 1 }; });

  // ---- humo y luz de ventanas sobre la nieve ----
  const humo = emisor({ N: 90, alto: 15, ancho: 1.1, deriva: 7, tam0: 1.1, tam1: 3.6, ciclo: 0.052, alfa: 0.5, c0: '#fff0dc', c1: '#c9d4e6', semilla: 3 });
  humo.position.set(0, 11.3, -5.07); g.add(humo); puntos.push(humo);
  const halo = texHalo();
  [[-4.7, 8.6, 5.4, 3.4], [4.7, 8.6, 5.4, 3.4], [-11.2, 1.2, 8.4, 8.4], [11.8, -1.4, 8.4, 8.4]].forEach(([x, z, w, h]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: halo, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z); g.add(m); oculto.push(m);
  });
  const veleta = new THREE.Group(); veleta.position.set(W / 2 - 1.5, H + CUMBRE + 0.4, 0); g.add(veleta);
  veleta.add(caja(0.06, 1.1, 0.06, std('#2a303c'), 0, 0.5, 0, false));
  [[0.5, 0], [0.38, 1.2]].forEach(([r, ry]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 40), std('#d9b25a', { metalness: 1, roughness: 0.3, envMapIntensity: 1.5 })); t.position.y = 1.2; t.rotation.y = ry; veleta.add(t); });
  const aguja = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glow('#ff4a63', 1.9)); aguja.scale.set(0.07, 0.45, 0.07); aguja.position.y = 1.2; veleta.add(aguja);

  return {
    group: g, luces, puntos, oculto,
    puerta: { pivote, golpe, aro: golpear, hoja: hojaMat },
    update(t, e) {
      pivote.rotation.y = e.abierta * 1.78;
      golpear.visible = e.invitar && e.abierta < 0.05;
      if (golpear.visible) golpear.scale.setScalar(1 + Math.sin(t * 3.2) * 0.1);
      hojaMat.emissiveIntensity += ((e.resaltar ? 0.38 : 0) - hojaMat.emissiveIntensity) * 0.15;
      llamaMat.uniforms.time.value = t;
      const fl = 0.86 + 0.14 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.05 * Math.sin(t * 23);
      luzFuego.intensity = 40 * fl * e.fuerzaLuz; luzCol.intensity = 15 * e.fuerzaLuz * (0.96 + 0.04 * Math.sin(t * 7));
      luzPorche.intensity = 8 * e.fuerzaLuz; luzL1.intensity = luzL2.intensity = 6 * e.fuerzaLuz; luzPie.intensity = 5 * e.fuerzaLuz;
      llamitas.forEach((m, i) => { m.scale.y = 1.5 + Math.sin(t * 8 + i * 2.1) * 0.25; });
      cand.rotation.y = Math.sin(t * 0.3) * 0.08;
      veleta.rotation.y = Math.sin(t * 0.25) * 0.9; aguja.rotation.z = Math.sin(t * 0.4) * 0.5;
      gente.forEach((f) => {
        const u = (f.u0 + t * 0.013) % 1;
        trayecto.getPointAt(u, pa); trayecto.getPointAt(Math.min(1, u + 0.006), pb);
        const y = heightAt(pa.x, pa.z), paso = Math.abs(Math.sin(t * 4.4 + f.ph));
        f.p.position.set(pa.x, y + paso * 0.05 * f.esc, pa.z);
        f.p.rotation.y = Math.atan2(pb.x - pa.x, pb.z - pa.z);
        f.p.rotation.z = Math.sin(t * 4.4 + f.ph) * 0.03;
        const s = f.esc * smooth(0, 0.03, u) * (1 - smooth(0.955, 0.995, u));
        f.p.scale.setScalar(Math.max(s, 0.0001)); f.p.visible = s > 0.01;
        const sw = Math.sin(t * 4.4 + f.ph) * 0.55;
        f.p.userData.piernas[0].rotation.x = sw; f.p.userData.piernas[1].rotation.x = -sw;
      });
    },
  };
}
