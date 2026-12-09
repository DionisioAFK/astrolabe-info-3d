/* La casa de invierno: una casa hueca. Por fuera tiene humo, luces y una puerta que se abre;
   por dentro, una cabaña acogedora con chimenea, y ventanas que miran al camino por donde llega la gente. */
import * as THREE from 'three';
import { rng, smooth, clamp } from './util.js';
import { heightAt, TRAYECTO } from './mundo.js';

export const CASA = { W: 16, D: 12, H: 4.7, T: 0.5, PISO: 0.3 };
const { W, D, H, T, PISO } = CASA;

const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0 }, o));
const glow = (hex, k = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k * 1.7), toneMapped: false });
const caja = (w, h, d, mat, x = 0, y = 0, z = 0, sombra = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true; return m;
};

// ---------- Texturas dibujadas en un canvas (sin archivos externos) ----------
function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function texMadera(base, linea, tablas, semilla) {
  return lienzo(256, 256, (x, w, h) => {
    const R = rng(semilla); x.fillStyle = base; x.fillRect(0, 0, w, h);
    const hh = h / tablas;
    for (let i = 0; i < tablas; i++) {
      const y = i * hh;
      x.fillStyle = `rgba(0,0,0,${0.03 + R() * 0.09})`; x.fillRect(0, y, w, hh);
      for (let k = 0; k < 8; k++) {
        x.strokeStyle = `rgba(0,0,0,${0.05 + R() * 0.1})`; x.lineWidth = 1; x.beginPath();
        const yy = y + R() * hh; x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + (R() - 0.5) * 3, w * 0.6, yy + (R() - 0.5) * 3, w, yy + (R() - 0.5) * 2); x.stroke();
      }
      x.fillStyle = linea; x.fillRect(0, y + hh - 3, w, 3);
    }
  });
}
function texPiedra(semilla) {
  return lienzo(256, 256, (x, w, h) => {
    const R = rng(semilla); x.fillStyle = '#4f4a46'; x.fillRect(0, 0, w, h);
    for (let fila = 0; fila < 6; fila++) {
      let px = -R() * 40; const y = fila * (h / 6);
      while (px < w) {
        const ww = 36 + R() * 44, g = 112 + R() * 60;
        x.fillStyle = `rgb(${g},${g - 6},${g - 14})`;
        x.beginPath(); x.roundRect(px + 2, y + 2, ww - 4, h / 6 - 4, 6); x.fill();
        px += ww;
      }
    }
  });
}
function texAlfombra() {
  return lienzo(256, 256, (x, w, h) => {
    x.fillStyle = '#d9c9a8'; x.fillRect(0, 0, w, h);
    const bandas = [['#9c2f2f', 0.08], ['#2f5d8a', 0.2], ['#9c2f2f', 0.32], ['#e8dcc0', 0.44], ['#2f5d8a', 0.56], ['#9c2f2f', 0.68], ['#2f5d8a', 0.8], ['#9c2f2f', 0.92]];
    bandas.forEach(([c, p]) => { x.fillStyle = c; x.fillRect(0, p * h, w, 18); });
    x.strokeStyle = 'rgba(60,40,20,.5)'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
  });
}
function texHalo() {
  return lienzo(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,190,110,1)'); g.addColorStop(0.5, 'rgba(255,170,90,.35)'); g.addColorStop(1, 'rgba(255,150,70,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
function conRepeticion(tex, rx, ry) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; }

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
function prisma(w, h, d) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}

export function casa({ movil }) {
  const g = new THREE.Group(), R = rng(77);
  const luces = [], oculto = [], puntos = [];
  const texParedExt = texMadera('#7b5238', '#3b2616', 6, 3);
  const texPared = texMadera('#9a6b46', '#4a2f1b', 7, 5);
  const texPiso = texMadera('#a87b4f', '#5a3b22', 6, 9);
  const texPuerta = texMadera('#6a3f2a', '#2e1a10', 5, 12);
  const texPied = texPiedra(4);
  const matPared = (w, h) => std('#ffffff', { map: conRepeticion(texParedExt, w / 3.4, h / 3.4), roughness: 0.85 });
  const crema = std('#efe6d6', { roughness: 0.6 });

  // ---- ventanas (marco, cruceta, vidrio transparente: de fuera se ve el interior cálido) ----
  const vidrio = new THREE.MeshPhysicalMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, depthWrite: false, envMapIntensity: 1.2 });
  function ventana(h, cortinas) {
    const w = h.x1 - h.x0, al = h.y1 - h.y0, cx = (h.x0 + h.x1) / 2, cy = (h.y0 + h.y1) / 2, v = new THREE.Group();
    const f = 0.14;
    v.add(caja(w + 0.2, f + 0.04, T + 0.12, crema, cx, h.y1 + f / 2 - 0.02, 0, false), caja(w + 0.2, f + 0.04, T + 0.12, crema, cx, h.y0 - f / 2 + 0.02, 0, false),
      caja(f + 0.04, al, T + 0.12, crema, h.x0 - f / 2 + 0.02, cy, 0, false), caja(f + 0.04, al, T + 0.12, crema, h.x1 + f / 2 - 0.02, cy, 0, false));
    const cols = Math.max(1, Math.round(w / 1.5));
    for (let i = 1; i < cols; i++) v.add(caja(0.07, al, 0.1, crema, h.x0 + (w / cols) * i, cy, 0, false));
    v.add(caja(w, 0.07, 0.1, crema, cx, cy + al * 0.12, 0, false));
    const cristal = new THREE.Mesh(new THREE.PlaneGeometry(w, al), vidrio); cristal.position.set(cx, cy, 0); cristal.renderOrder = 3; v.add(cristal); oculto.push(cristal);
    v.add(caja(w + 0.5, 0.1, 0.42, crema, cx, h.y0 - f - 0.04, 0.2, false));            // alféizar
    if (cortinas) {
      const tela = std(cortinas, { roughness: 0.95 });
      v.add(caja(0.55, al + 0.3, 0.09, tela, h.x0 + 0.3, cy, -0.32, false), caja(0.55, al + 0.3, 0.09, tela, h.x1 - 0.3, cy, -0.32, false));
      v.add(caja(w + 0.7, 0.07, 0.07, std('#3b2616'), cx, h.y1 + 0.3, -0.32, false));
    }
    return v;
  }
  const hFrente = [{ x0: -1.1, x1: 1.1, y0: PISO, y1: 3.55 }, { x0: -6, x1: -3.4, y0: 1.5, y1: 3.5 }, { x0: 3.4, x1: 6, y0: 1.5, y1: 3.5 }];
  const hIzq = [{ x0: -2.2, x1: 4.6, y0: 1.2, y1: 3.6 }];        // ventana grande: mira al camino
  const hDer = [{ x0: -4.2, x1: -0.9, y0: 1.5, y1: 3.5 }];
  const frente = pared(W, H, hFrente, matPared); frente.position.set(0, 0, D / 2); g.add(frente);
  const atras = pared(W, H, [], matPared); atras.position.set(0, 0, -D / 2); atras.rotation.y = Math.PI; g.add(atras);
  const izq = pared(D, H, hIzq, matPared); izq.position.set(-W / 2, 0, 0); izq.rotation.y = -Math.PI / 2; g.add(izq);
  const der = pared(D, H, hDer, matPared); der.position.set(W / 2, 0, 0); der.rotation.y = Math.PI / 2; g.add(der);
  frente.add(ventana(hFrente[1], '#8c2f2f'), ventana(hFrente[2], '#8c2f2f'));
  izq.add(ventana(hIzq[0], '#2f5d8a'));
  der.add(ventana(hDer[0], '#8c2f2f'));

  // zócalo de piedra (no tapa el umbral de la puerta)
  const piedraMat = (rx, ry) => std('#ffffff', { map: conRepeticion(texPied, rx, ry), roughness: 0.9 });
  [[-4.55, 3.45, 6], [4.55, 3.45, 6]].forEach(([x, ancho, z]) => g.add(caja(ancho + 0.0, 0.55, T + 0.2, piedraMat(ancho / 2, 0.3), x - (x < 0 ? 0.0 : 0), 0.275, z)));
  g.add(caja(W + 0.2, 0.55, T + 0.2, piedraMat(8, 0.3), 0, 0.275, -D / 2), caja(T + 0.2, 0.55, D, piedraMat(6, 0.3), -W / 2, 0.275, 0), caja(T + 0.2, 0.55, D, piedraMat(6, 0.3), W / 2, 0.275, 0));
  // escalones de entrada
  g.add(caja(2.8, 0.15, 1.0, piedraMat(1.2, 0.2), 0, 0.075, 7.15), caja(2.5, 0.3, 0.6, piedraMat(1, 0.2), 0, 0.15, 6.55));

  // ---- suelo, techo con vigas ----
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(W - T * 2, D - T * 2), std('#ffffff', { map: conRepeticion(texPiso, (W - T * 2) / 3.2, (D - T * 2) / 3.2), roughness: 0.55 }));
  piso.rotation.x = -Math.PI / 2; piso.position.y = PISO; piso.receiveShadow = true; g.add(piso);
  g.add(caja(W - 0.2, 0.3, D - 0.2, std('#3a2a1e'), 0, PISO / 2 - 0.15, 0, false));
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(W - T * 2, D - T * 2), std('#ffffff', { map: conRepeticion(texPared, 5, 4), roughness: 0.8 }));
  techo.rotation.x = Math.PI / 2; techo.position.y = H - 0.02; g.add(techo);
  const vigaMat = std('#4a2f1b', { roughness: 0.8 });
  for (let i = -3; i <= 3; i++) g.add(caja(0.32, 0.34, D - T * 2, vigaMat, i * 2.3, H - 0.2, 0, false));
  g.add(caja(W - T * 2, 0.3, 0.3, vigaMat, 0, H - 0.18, 0, false));

  // ---- techo exterior nevado ----
  const techoExt = new THREE.Mesh(prisma(D + 2.8, 3.5, W + 2.4), std('#5c3d2c', { roughness: 0.7 })); techoExt.rotation.y = Math.PI / 2; techoExt.position.y = H; techoExt.castShadow = true; techoExt.receiveShadow = true; g.add(techoExt);
  const nieveTecho = new THREE.Mesh(prisma(D + 2.9, 3.1, W + 2.5), std('#f6f9fd', { roughness: 0.95 })); nieveTecho.rotation.y = Math.PI / 2; nieveTecho.position.y = H + 0.2; nieveTecho.scale.set(1, 1, 1); nieveTecho.receiveShadow = true; g.add(nieveTecho);

  // ---- chimenea: por fuera, de piedra; por dentro, hogar ----
  const piedraChim = std('#ffffff', { map: conRepeticion(texPied, 1.6, 4), roughness: 0.9 });
  g.add(caja(2.5, 6.9, 1.35, piedraChim, 0, 3.9 + 3.45, -5.1));
  g.add(caja(2.9, 0.3, 1.7, std('#6e6a66'), 0, 10.95, -5.1), caja(2.6, 0.18, 1.45, std('#f6f9fd', { roughness: 0.95 }), 0, 11.2, -5.1));
  const cuerpoHogar = (rx, ry) => std('#ffffff', { map: conRepeticion(texPied, rx, ry), roughness: 0.9 });
  g.add(caja(1.35, 3.6, 1.3, cuerpoHogar(0.6, 1.4), -1.825, PISO + 1.8, -5.1), caja(1.35, 3.6, 1.3, cuerpoHogar(0.6, 1.4), 1.825, PISO + 1.8, -5.1));
  g.add(caja(2.3, 1.95, 1.3, cuerpoHogar(1, 0.8), 0, 2.925, -5.1));
  g.add(caja(2.5, 0.15, 1.5, std('#4a4540'), 0, PISO + 0.075, -4.95));
  g.add(caja(2.3, 1.5, 0.1, std('#1c1613', { roughness: 1 }), 0, PISO + 0.9, -5.7, false));
  g.add(caja(5.8, 0.24, 1.7, std('#4a2f1b', { roughness: 0.7 }), 0, 2.2, -4.85));          // repisa
  [-0.55, 0, 0.55].forEach((dx, i) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 10), std('#3e2a1a')); l.position.set(dx, PISO + 0.43, -5.0); g.add(l); });
  const troncos = [[-0.5, 0.0, 0.2], [0.35, 0.05, -0.15], [0, 0.32, 0.05]].map(([x, y, rz]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.3, 8), std('#3b2518', { roughness: 1 })); t.rotation.set(0, 0, Math.PI / 2 + rz); t.position.set(x, PISO + 0.3 + y, -5.1); g.add(t); return t; });
  // llamas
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
        vec3 col = mix(vec3(1.,.22,.02), vec3(1.,.86,.42), clamp((1.-y)*m*1.7,0.,1.));
        gl_FragColor = vec4(col*1.5, m*.95);
      }`,
  });
  const llamas = new THREE.Group(); llamas.position.set(0, PISO + 0.2, -5.15);
  [[0, 0], [Math.PI / 2, 0.1], [Math.PI / 4, -0.1]].forEach(([ry]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.45), llamaMat); p.position.y = 0.7; p.rotation.y = ry; llamas.add(p); oculto.push(p); });
  g.add(llamas);
  const brasas = emisor({ N: 40, alto: 2.4, ancho: 0.7, deriva: 0.2, tam0: 0.07, tam1: 0.01, ciclo: 0.32, alfa: 1, c0: '#ff9a3a', c1: '#ff4a10', aditivo: true, semilla: 4 });
  brasas.position.set(0, PISO + 0.5, -5.0); g.add(brasas); puntos.push(brasas);
  const luzFuego = new THREE.PointLight('#ff8a3c', 48, 22, 1.6); luzFuego.position.set(0, PISO + 1.0, -4.5); g.add(luzFuego); luces.push([luzFuego, 48]);
  // medias de bienvenida y mini astrolabio en la repisa
  [[-1.9, '#b83232'], [-1.3, '#2f6aa5'], [1.3, '#3f8b6a'], [1.9, '#d8a02e']].forEach(([x, c]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.6, 0.12), std(c, { roughness: 0.95 })); m.position.set(x, 1.8, -4.0); g.add(m); });
  const miniAstro = new THREE.Group(); miniAstro.position.set(0, 2.32 + 0.42, -4.9); g.add(miniAstro);
  [[0.42, 0, 0], [0.34, 1.1, 0], [0.26, 0.4, 0.8]].forEach(([r, ry, rx]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 40), std('#d9b25a', { metalness: 1, roughness: 0.3, envMapIntensity: 1.5 })); t.rotation.set(rx, ry, 0); miniAstro.add(t); });
  const agj = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glow('#ff4a63', 1.8)); agj.scale.set(0.05, 0.3, 0.05); miniAstro.add(agj);

  // ---- muebles ----
  const tela = (c) => std(c, { roughness: 0.96 });
  function sillon(color) {
    const s = new THREE.Group();
    s.add(caja(1.6, 0.5, 1.5, tela(color), 0, PISO + 0.5, 0), caja(1.6, 1.15, 0.34, tela(color), 0, PISO + 1.0, -0.62), caja(0.3, 0.85, 1.4, tela(color), -0.78, PISO + 0.75, 0.0), caja(0.3, 0.85, 1.4, tela(color), 0.78, PISO + 0.75, 0.0));
    s.add(caja(1.1, 0.2, 0.95, tela('#e9dcc2'), 0, PISO + 0.85, 0.08));
    s.add(caja(0.2, 0.3, 0.2, std('#2a1a10'), -0.7, PISO + 0.15, 0.6, false), caja(0.2, 0.3, 0.2, std('#2a1a10'), 0.7, PISO + 0.15, 0.6, false));
    return s;
  }
  const s1 = sillon('#7a2f2f'); s1.position.set(-3.5, 0, -2.4); s1.rotation.y = 0.62; g.add(s1);
  const s2 = sillon('#2f5d8a'); s2.position.set(3.5, 0, -2.4); s2.rotation.y = -0.62; g.add(s2);
  const manta = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.8), std('#e8dcc0', { roughness: 1 })); manta.position.set(-3.5, PISO + 1.18, -2.95); manta.rotation.set(-0.55, 0.62, 0); g.add(manta);
  const alfombra = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.4), std('#ffffff', { map: conRepeticion(texAlfombra(), 1, 1), roughness: 1 }));
  alfombra.rotation.x = -Math.PI / 2; alfombra.position.set(0, PISO + 0.012, -1.6); alfombra.receiveShadow = true; g.add(alfombra);
  // mesa con tazas humeantes
  const mesa = new THREE.Group(); mesa.position.set(0, PISO, -1.3);
  const tablero = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.09, 32), std('#5a3b22', { roughness: 0.6 })); tablero.position.y = 0.62; tablero.castShadow = true; mesa.add(tablero);
  [[-0.5, -0.4], [0.5, -0.4], [0, 0.55]].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 8), std('#3b2518')); p.position.set(x, 0.31, z); mesa.add(p); });
  [[-0.25, 0.1], [0.3, -0.12]].forEach(([x, z]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.18, 14), std('#f2efe8', { roughness: 0.4 })); t.position.set(x, 0.76, z); mesa.add(t); });
  const libro = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.3), std('#2f5d8a')); libro.position.set(0.05, 0.69, 0.4); libro.rotation.y = 0.4; mesa.add(libro);
  g.add(mesa);
  const vapor = emisor({ N: 16, alto: 0.9, ancho: 0.12, deriva: 0.1, tam0: 0.05, tam1: 0.2, ciclo: 0.34, alfa: 0.45, c0: '#fff4e4', c1: '#ffffff', semilla: 8 });
  vapor.position.set(-0.25, PISO + 0.9, -1.2); g.add(vapor); puntos.push(vapor);
  const vapor2 = vapor.clone(); vapor2.material = vapor.material; vapor2.position.set(0.3, PISO + 0.9, -1.42); g.add(vapor2);
  // biblioteca en la pared derecha
  const est = new THREE.Group(); est.position.set(W / 2 - T / 2 - 0.3, PISO, -3.4); est.rotation.y = -Math.PI / 2; g.add(est);
  const mad = std('#5a3b22', { roughness: 0.7 });
  est.add(caja(3.2, 3.4, 0.08, mad, 0, 1.7, -0.25), caja(0.1, 3.4, 0.6, mad, -1.55, 1.7, 0), caja(0.1, 3.4, 0.6, mad, 1.55, 1.7, 0), caja(3.2, 0.1, 0.6, mad, 0, 3.4, 0));
  for (let i = 0; i < 4; i++) est.add(caja(3.0, 0.08, 0.58, mad, 0, 0.1 + i * 0.85, 0));
  const libros = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.62, 0.38), std('#ffffff', { roughness: 0.8 }), 70), o = new THREE.Object3D(), col = new THREE.Color();
  const cols = ['#8c2f2f', '#2f5d8a', '#3f7762', '#c9a14a', '#6a4a8a', '#d9d2c6', '#a8452e'];
  let nl = 0;
  for (let e = 0; e < 3; e++) { let x = -1.4; while (x < 1.35 && nl < 70) { const ancho = 0.07 + R() * 0.08, alto = 0.45 + R() * 0.2; o.position.set(x + ancho / 2, 0.15 + e * 0.85 + alto / 2 + 0.04, 0); o.rotation.set(0, 0, (R() > 0.92 ? 0.25 : 0)); o.scale.set(ancho / 0.1, alto / 0.62, 0.8 + R() * 0.2); o.updateMatrix(); libros.setMatrixAt(nl, o.matrix); libros.setColorAt(nl, col.set(cols[Math.floor(R() * cols.length)])); nl++; x += ancho + 0.005; } }
  libros.count = nl; est.add(libros);
  // banco con cojines bajo la ventana grande
  g.add(caja(1.0, 0.45, 6.7, std('#6a4a30', { roughness: 0.7 }), -W / 2 + T / 2 + 0.55, PISO + 0.225, 1.2));
  [['#c9a14a', -1.4], ['#8c2f2f', 1.2], ['#2f5d8a', 3.3]].forEach(([c, z]) => g.add(caja(0.7, 0.2, 1.1, tela(c), -W / 2 + T / 2 + 0.6, PISO + 0.55, z, false)));
  // maleta y mochila junto a la puerta + percha
  g.add(caja(0.95, 0.68, 0.42, std('#2f5d8a', { roughness: 0.5, metalness: 0.2 }), -3.1, PISO + 0.34, 4.7));
  g.add(caja(0.5, 0.62, 0.3, std('#c9742e', { roughness: 0.85 }), -2.4, PISO + 0.31, 4.9));
  const percha = new THREE.Group(); percha.position.set(3.0, PISO, 5.2); g.add(percha);
  percha.add(caja(1.6, 0.1, 0.1, mad, 0, 2.3, 0), caja(0.1, 2.5, 0.1, mad, -0.7, 1.25, 0), caja(0.1, 2.5, 0.1, mad, 0.7, 1.25, 0));
  percha.add(caja(0.55, 1.2, 0.16, tela('#7a2f2f'), -0.3, 1.5, 0.15), caja(0.45, 0.9, 0.14, tela('#2f6aa5'), 0.3, 1.65, 0.15));
  const felpudo = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), std('#6a4a30', { roughness: 1 })); felpudo.rotation.x = -Math.PI / 2; felpudo.position.set(0, PISO + 0.011, 5.2); g.add(felpudo);
  // lámpara colgante
  const pendiente = new THREE.Group(); pendiente.position.set(0, H - 1.5, 0.6); g.add(pendiente);
  pendiente.add(caja(0.03, 1.2, 0.03, std('#222'), 0, 0.95, 0, false));
  const pantalla = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 20, 1, true), std('#e9d8b8', { roughness: 0.8, side: THREE.DoubleSide })); pantalla.position.y = 0.2; pendiente.add(pantalla);
  const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), glow('#ffd9a0', 2.3)); bulbo.position.y = 0.05; pendiente.add(bulbo);
  const luzCol = new THREE.PointLight('#ffcf8a', 16, 18, 1.6); luzCol.position.set(0, H - 1.6, 0.6); g.add(luzCol); luces.push([luzCol, 16]);
  // luces de fiesta en las vigas
  const NL = 44, guirnalda = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), glow('#ffd9a0', 2), NL);
  for (let i = 0; i < NL; i++) { const t = i / (NL - 1), z = -D / 2 + 0.7 + t * (D - 1.4); o.position.set(-4.6 + Math.sin(t * Math.PI * 4) * 0.2, H - 0.62 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.22, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); guirnalda.setMatrixAt(i, o.matrix); }
  g.add(guirnalda);
  const guirnalda2 = guirnalda.clone(); guirnalda2.position.x = 9.2; g.add(guirnalda2);

  // ---- puerta que se abre ----
  const pivote = new THREE.Group(); pivote.position.set(-1.1, PISO, D / 2); g.add(pivote);
  const hojaMat = std('#ffffff', { map: conRepeticion(texPuerta, 0.7, 1), roughness: 0.6, emissive: new THREE.Color('#ffb36b'), emissiveIntensity: 0 });
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.22, 0.14), hojaMat); hoja.position.set(1.1, 1.61, 0); hoja.castShadow = true; pivote.add(hoja);
  [[0.55, 2.35], [1.65, 2.35], [0.55, 0.8], [1.65, 0.8]].forEach(([x, y]) => pivote.add(caja(0.8, 1.2, 0.04, std('#7a4a32', { roughness: 0.6 }), x, y, 0.08, false)));
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), std('#d9b25a', { metalness: 1, roughness: 0.25, envMapIntensity: 1.6 })); pomo.position.set(1.85, 1.5, 0.14); pivote.add(pomo);
  const corona = new THREE.Group(); corona.position.set(1.1, 2.3, 0.1); pivote.add(corona);
  corona.add(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 8, 28), std('#2f5a3c', { roughness: 0.95 })));
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), std('#b8242c', { roughness: 0.5 })); const a = (i / 7) * Math.PI * 2; b.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.08); corona.add(b); }
  const lazo = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), std('#b8242c', { roughness: 0.6 })); lazo.position.set(0.28, -0.3, 0.1); corona.add(lazo);
  const golpear = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 8, 48), glow('#ffd58a', 2.4)); golpear.position.set(1.85 - 0.75, 1.5, 0.2); golpear.visible = false; pivote.add(golpear);
  const marcoPuerta = [caja(0.14, 3.6, T + 0.1, crema, -1.17, PISO + 1.8, D / 2, false), caja(0.14, 3.6, T + 0.1, crema, 1.17, PISO + 1.8, D / 2, false), caja(2.5, 0.16, T + 0.1, crema, 0, PISO + 3.4, D / 2, false)];
  marcoPuerta.forEach((m) => g.add(m));
  const golpe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.5, 0.5), new THREE.MeshBasicMaterial({ visible: false })); golpe.position.set(0, PISO + 1.75, D / 2 + 0.1); g.add(golpe);
  // farol del porche
  const farol = new THREE.Group(); farol.position.set(2.1, 2.9, D / 2 + 0.3); g.add(farol);
  farol.add(caja(0.08, 0.5, 0.08, std('#222'), 0, 0.1, -0.05, false));
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), glow('#ffc070', 2.4)); fb.position.y = -0.2; farol.add(fb);
  const luzPorche = new THREE.PointLight('#ffc27a', 9, 14, 1.6); luzPorche.position.set(2.1, 2.6, D / 2 + 1.4); g.add(luzPorche); luces.push([luzPorche, 9]);

  // ---- luces de fiesta bajo el alero, leña, muñeco de nieve, montones de nieve ----
  const NE = 34, alero = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), glow('#ffd9a0', 2.1), NE);
  for (let i = 0; i < NE; i++) { const t = i / (NE - 1); o.position.set(-8.7 + t * 17.4, H - 0.12 - Math.abs(Math.sin(t * Math.PI * 8)) * 0.18, D / 2 + 1.3); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrix(); alero.setMatrixAt(i, o.matrix); }
  g.add(alero);
  const lena = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 1.5, 8), std('#6a4a30', { roughness: 1 }), 21);
  let k = 0; for (let fila = 0; fila < 4; fila++) for (let c = 0; c < 6 - fila && k < 21; c++) { o.position.set(W / 2 + 1.3, 0.2 + fila * 0.3, -3.8 + c * 0.36 + fila * 0.18); o.rotation.set(Math.PI / 2, 0, 0.0); o.scale.setScalar(1); o.updateMatrix(); lena.setMatrixAt(k++, o.matrix); }
  lena.count = k; lena.castShadow = true; g.add(lena);
  const muneco = new THREE.Group(); muneco.position.set(-11.5, 0, 11.6); g.add(muneco);
  const blanco = std('#f6f9fd', { roughness: 0.95 });
  [[0.95, 0.9], [0.7, 2.0], [0.5, 2.85]].forEach(([r, y]) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), blanco); e.position.y = y; e.castShadow = true; muneco.add(e); });
  const nariz = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 8), std('#e87a2a')); nariz.rotation.x = Math.PI / 2; nariz.position.set(0, 2.85, 0.55); muneco.add(nariz);
  const bufM = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 8, 20), std('#b8242c', { roughness: 0.9 })); bufM.position.y = 2.4; bufM.rotation.x = Math.PI / 2; muneco.add(bufM);
  muneco.rotation.y = 0.6;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), blanco); const d = 10 + R() * 1.2; m.position.set(Math.cos(a) * d * 0.85, 0, Math.sin(a) * d * 0.65); m.scale.set(1.4 + R(), 0.45 + R() * 0.3, 1.2 + R()); m.receiveShadow = true; if (Math.abs(m.position.z) < 7.2 && Math.abs(m.position.x) < 9.5) continue; g.add(m); }

  // ---- el camino por donde llega la gente, huellas, faroles ----
  const trayecto = new THREE.CatmullRomCurve3(TRAYECTO.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const pa = new THREE.Vector3(), pb = new THREE.Vector3();
  const NH = 78, huellas = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.42), new THREE.MeshBasicMaterial({ color: '#6a82a8', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), NH);
  for (let i = 0; i < NH; i++) {
    const u = i / (NH - 1); trayecto.getPointAt(u, pa); trayecto.getPointAt(Math.min(1, u + 0.004), pb);
    const dx = pb.x - pa.x, dz = pb.z - pa.z, L = Math.hypot(dx, dz) || 1, lado = i % 2 ? 1 : -1;
    o.position.set(pa.x - (dz / L) * 0.2 * lado, heightAt(pa.x, pa.z) + 0.05, pa.z + (dx / L) * 0.2 * lado);
    o.rotation.set(-Math.PI / 2, 0, -Math.atan2(dx, dz)); o.rotation.order = 'YXZ'; o.rotation.set(-Math.PI / 2, 0, 0); o.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.atan2(dx, dz)); o.scale.setScalar(1); o.updateMatrix(); huellas.setMatrixAt(i, o.matrix);
    o.quaternion.identity();
  }
  g.add(huellas);
  [0.2, 0.36, 0.52, 0.68, 0.82].forEach((u) => {
    trayecto.getPointAt(u, pa); const poste = new THREE.Group(); poste.position.set(pa.x + 1.4, heightAt(pa.x, pa.z), pa.z - 1.2);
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

  // ---- humo de la chimenea y luz de ventanas sobre la nieve ----
  const humo = emisor({ N: 90, alto: 15, ancho: 1.1, deriva: 7, tam0: 1.1, tam1: 3.6, ciclo: 0.052, alfa: 0.5, c0: '#fff0dc', c1: '#c9d4e6', semilla: 3 });
  humo.position.set(0, 11.3, -5.1); g.add(humo); puntos.push(humo);
  const halo = texHalo();
  [[-4.7, 8.3, 5.4, 3.4], [4.7, 8.3, 5.4, 3.4], [-10.6, 1.2, 8.4, 8.4]].forEach(([x, z, w, h]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: halo, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.07, z); g.add(m); oculto.push(m);
  });
  // veleta: la brújula de la marca sobre el tejado
  const veleta = new THREE.Group(); veleta.position.set(0, H + 3.7, 0); g.add(veleta);
  veleta.add(caja(0.06, 1.2, 0.06, std('#2a303c'), 0, 0.5, 0, false));
  [[0.55, 0], [0.42, 1.2]].forEach(([r, ry]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 40), std('#d9b25a', { metalness: 1, roughness: 0.3, envMapIntensity: 1.5 })); t.position.y = 1.3; t.rotation.y = ry; veleta.add(t); });
  const aguja = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glow('#ff4a63', 1.9)); aguja.scale.set(0.07, 0.5, 0.07); aguja.position.y = 1.3; veleta.add(aguja);

  const mat = hojaMat;
  return {
    group: g, luces, puntos, oculto,
    puerta: { pivote, golpe, aro: golpear, hoja: mat },
    update(t, e) {
      // e: { abierta 0..1, invitar, resaltar }
      pivote.rotation.y = e.abierta * 1.78;
      golpear.visible = e.invitar && e.abierta < 0.05;
      if (golpear.visible) golpear.scale.setScalar(1 + Math.sin(t * 3.2) * 0.1);
      mat.emissiveIntensity += ((e.resaltar ? 0.38 : 0) - mat.emissiveIntensity) * 0.15;
      llamaMat.uniforms.time.value = t;
      const fl = 0.84 + 0.16 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.06 * Math.sin(t * 23);
      luzFuego.intensity = 48 * fl * e.fuerzaLuz;
      luzCol.intensity = 16 * e.fuerzaLuz; luzPorche.intensity = 9 * e.fuerzaLuz;
      troncos.forEach((tr, i) => { tr.material.emissive = tr.material.emissive || new THREE.Color(); });
      miniAstro.rotation.y = t * 0.4; agj.rotation.z = Math.sin(t * 0.5) * 0.6;
      veleta.rotation.y = Math.sin(t * 0.25) * 0.9; aguja.rotation.z = Math.sin(t * 0.4) * 0.5;
      // gente caminando por el camino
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
