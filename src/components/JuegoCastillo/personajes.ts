/* Figuras del juego, modeladas por código: no hay que descargar nada.
 * Miran a +Z local, con los pies en el origen. Cada pieza móvil es una sola malla con el color y el
 * tipo de materia (piel, tela, malla, cuero, metal, pelo) por vértice; el sombreador dibuja con ese
 * tipo la trama de la tela, las anillas de la cota o las hebras del pelo. */
import * as THREE from 'three';
// @ts-ignore — módulos de ejemplo de three sin tipos
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];
type Color = number | ((x: number, y: number, z: number) => number);

/* ───────────── Materia ───────────── */

const PIEL_T = 0, TELA = 1, MALLA_T = 2, CUERO_T = 3, METAL = 4, PELO = 5, LISO = 6;

const RUIDO = `
  varying vec3 vPieza; varying vec3 vCara; varying float vTipo; varying vec2 vLinea; varying vec3 vOtro;
  float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float anilla(vec2 q){ q /= .013; q.x += .5*mod(floor(q.y),2.); vec2 c = fract(q)-.5; float d = length(c);
    return smoothstep(.16,.3,d)*(1.-smoothstep(.4,.52,d)); }`;

function materia(op: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, ...op });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float tipo; attribute vec2 linea; attribute vec3 otro; varying vec3 vPieza; varying vec3 vCara; varying float vTipo; varying vec2 vLinea; varying vec3 vOtro;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPieza = position; vCara = normal; vTipo = tipo; vLinea = linea; vOtro = otro;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>${RUIDO}`)
      .replace('#include <color_fragment>', `if (vLinea.x < 0.) discard;
        #include <color_fragment>
        diffuseColor.rgb = mix(vOtro, diffuseColor.rgb, smoothstep(-.5, .5, vLinea.y / max(fwidth(vLinea.y), 1e-5)));
        int tp = int(vTipo + .5);
        float lejos = smoothstep(1.4, 5., length(vViewPosition));
        vec2 uvp = abs(vCara.x) > abs(vCara.z) ? vPieza.zy : vPieza.xy;
        float grano = 0., brillo = .85, met = 0.;
        if (tp == 0) { grano = n3(vPieza*260.)*.07; brillo = .6; diffuseColor.rgb *= .95 + .1*n3(vPieza*34.); }
        else if (tp == 1) {
          float pl = n3(vPieza*vec3(26.,3.2,26.));
          float tr = (sin(uvp.x*1500.)*sin(uvp.y*1500.))*.5+.5;
          diffuseColor.rgb *= (.6 + .4*pl) * (1. - .1*tr*(1.-lejos)) * (.85 + .25*n3(vPieza*9.));
          grano = pl*2.2 + tr*.06*(1.-lejos); brillo = .93; }
        else if (tp == 2) { float a = mix(anilla(uvp), .5, lejos);
          diffuseColor.rgb *= .42 + .85*a; grano = a*.6*(1.-lejos); brillo = .42; met = .75; }
        else if (tp == 3) { float g = n3(vPieza*70.)*.6 + n3(vPieza*210.)*.4;
          diffuseColor.rgb *= .72 + .5*g; grano = g*.55; brillo = .55 + .2*g; }
        else if (tp == 4) { float r = n3(vPieza*vec3(150.,12.,150.)); float o = n3(vPieza*22.);
          diffuseColor.rgb *= .8 + .28*o; brillo = .22 + .22*r + .12*o; met = .92; }
        else if (tp == 5) { float r = n3(vPieza*vec3(190.,20.,190.)); float o = n3(vPieza*vec3(48.,9.,48.));
          diffuseColor.rgb *= .5 + .55*r + .45*o; grano = r*.7 + o*.8; brillo = .62; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = brillo;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float dt = dot(sx, r1); vec2 dh = vec2(dFdx(grano), dFdy(grano))*.0032;
          vec3 g = sign(dt)*(dh.x*r1 + dh.y*r2); normal = normalize(max(abs(dt),1e-9)*normal - g*faceDirection); }`);
  };
  m.customProgramCacheKey = () => 'figura';
  m.envMap = reflejo.mapa;
  m.envMapIntensity = 0.7;
  return m;
}

/** Cielo que se refleja en yelmos y espadas, y finura de las mallas (menor en el móvil). Lo pone el motor. */
export const reflejo: { mapa: THREE.Texture | null; detalle: number } = { mapa: null, detalle: 1 };

/* ───────────── Formas ───────────── */

const suave = (x: number) => x * x * (3 - 2 * x);
const rampa = (a: number, b: number, x: number) => suave(Math.max(0, Math.min(1, (x - a) / (b - a))));
const camp = (x: number, s: number) => Math.exp(-(x * x) / (s * s));

/** Lo que se conserva de una pieza: positivo dentro, negativo fuera. El borde lo recorta el sombreador, liso. */
type Corte = (c: V3) => number;

/** Superficie cerrada alrededor del eje Y: u da la vuelta (0 = espalda) y v baja de arriba abajo. */
function envolver(nu: number, nv: number, f: (u: number, v: number) => V3, corte?: Corte) {
  const pos: number[] = [];
  const cor: number[] = [];
  const ix: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i < nu; i++) {
      const p = f(i / nu, j / nv);
      pos.push(...p);
      cor.push(corte ? corte(p) : 1);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * nu + i, b = j * nu + ((i + 1) % nu), c = a + nu, d = b + nu;
      for (const t of [[a, c, b], [b, c, d]]) if (t.some((q) => cor[q] > 0)) ix.push(...t);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('corte', new THREE.Float32BufferAttribute(cor, 1));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/** Tubo de sección elíptica por anillos [y, rx, rz, z?, x?], suavizado, con tapas. `pliegue` ondula el borde de abajo. */
function tubo(an: number[][], lados = 16, op: { pliegue?: number; ondas?: number; pasos?: number } = {}) {
  const L = an.length - 1;
  const n = 2 * Math.max(4, Math.round((lados * reflejo.detalle) / 2));
  const pasos = op.pasos ?? 3;
  const lee = (v: number, k: number) => {
    const t = Math.min(L - 1e-6, v * L);
    const i = Math.floor(t);
    const g = (q: number) => an[Math.max(0, Math.min(L, q))][k] ?? 0;
    const f = t - i;
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    const m = k === 0 ? 0 : 0.5; // la altura va lineal; los radios, en curva
    return m === 0 ? b + (c - b) * f : b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  };
  const nv = L * pasos;
  return envolver(n, nv + 2, (u, w) => {
    const j = Math.round(w * (nv + 2));
    const tapa = j === 0 || j === nv + 2;
    const v = Math.max(0, Math.min(1, (j - 1) / nv));
    const g = u * Math.PI * 2 + Math.PI;
    const k = tapa ? 0.001 : 1 + (op.pliegue ?? 0) * v * v * (Math.sin(g * (op.ondas ?? 9)) + 0.5 * Math.sin(g * 5 + 1));
    return [lee(v, 4) + Math.sin(g) * lee(v, 1) * k, lee(v, 0), lee(v, 3) + Math.cos(g) * lee(v, 2) * k];
  });
}

const cil = (a: number, b: number, h: number, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const esf = (r: number, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const caps = (r: number, h: number, n = 7) => new THREE.CapsuleGeometry(r, h, 2, n);

/** Cabeza esculpida: a cada dirección le corresponde un punto de la cara. */
function cabezaEn(u: number, v: number, k = 1): V3 {
  // Más malla en la cara que en la nuca
  const g0 = u * Math.PI * 2 - Math.PI;
  const g = g0 - 0.45 * Math.sin(g0);
  const a = v * Math.PI;
  const x = Math.sin(g) * Math.sin(a), y = Math.cos(a), z = Math.cos(g) * Math.sin(a);
  const del = Math.max(0, z);
  let X = 0.076 * x * (1 + 0.1 * camp(y - 0.25, 0.5)) * (y < 0 ? 1 + 0.2 * camp(y + 0.45, 0.4) : 1);
  let Y = 0.118 * y;
  let Z = (z > 0 ? 0.088 : 0.1) * z * (y < 0 && z > 0 ? 1 + 0.24 * camp(y + 0.62, 0.42) : 1);
  if (y < -0.35 && z < 0) Z *= 1 - 0.45 * rampa(-0.35, -1, y);
  const s = Math.abs(x);
  Z += del * 0.007 * camp(y - 0.3, 0.13) * camp(s - 0.3, 0.32); // cejas
  Z -= del * 0.013 * camp(y - 0.1, 0.12) * camp(s - 0.4, 0.17); // cuencas
  Z += del * 0.007 * camp(y + 0.12, 0.14) * camp(s - 0.55, 0.2); // pómulos
  X *= 1 - 0.07 * del * camp(y + 0.4, 0.2) * camp(s - 0.75, 0.25); // carrillos
  const nariz = rampa(0.24, -0.16, y) * rampa(-0.33, -0.2, y);
  Z += del * 0.027 * nariz * camp(x, 0.1 + 0.06 * rampa(0.05, -0.2, y));
  Z += del * 0.006 * (camp(y + 0.415, 0.045) + 1.1 * camp(y + 0.52, 0.05)) * camp(x, 0.27); // labios
  Z -= del * 0.005 * camp(y + 0.465, 0.025) * camp(x, 0.3);
  Z += del * 0.007 * camp(y + 0.8, 0.14) * camp(x, 0.25); // mentón
  return [X * k, Y * k, Z * k];
}
const fino = (n: number) => Math.round(n * reflejo.detalle);
const cabezaGeo = (k = 1, corte?: Corte, nu = 44, nv = 36) => envolver(fino(nu), fino(nv), (u, v) => cabezaEn(u, v, k), corte);

class Molde {
  geos: THREE.BufferGeometry[] = [];
  /** `otro` pinta de otro color donde su función es negativa, con el borde liso (orlas, cruces, labios). */
  add(g: THREE.BufferGeometry, tipo: number, color: Color, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], otro?: [number, Corte]) {
    const q = g.index ? g.toNonIndexed() : g;
    q.deleteAttribute('uv');
    const lin = new Float32Array(q.attributes.position.count * 2).fill(1);
    const col2 = new Float32Array(q.attributes.position.count * 3);
    const o = new THREE.Color(otro?.[0] ?? 0);
    for (let i = 0; i < lin.length / 2; i++) {
      const at = q.attributes.position;
      if (q.attributes.corte) lin[i * 2] = q.attributes.corte.getX(i);
      if (otro) lin[i * 2 + 1] = otro[1]([at.getX(i), at.getY(i), at.getZ(i)]);
      col2.set([o.r, o.g, o.b], i * 3);
    }
    q.deleteAttribute('corte');
    q.setAttribute('linea', new THREE.BufferAttribute(lin, 2));
    q.setAttribute('otro', new THREE.BufferAttribute(col2, 3));
    q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const at = q.attributes.position;
    const n = at.count;
    const a = new Float32Array(n * 3);
    const c = new THREE.Color(typeof color === 'number' ? color : 0);
    for (let i = 0; i < n; i++) {
      // Con función, el color va por triángulo: los bordes salen limpios
      if (typeof color !== 'number' && i % 3 === 0)
        c.set(color((at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3, (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3));
      a.set([c.r, c.g, c.b], i * 3);
    }
    q.setAttribute('color', new THREE.BufferAttribute(a, 3));
    q.setAttribute('tipo', new THREE.BufferAttribute(new Float32Array(n).fill(tipo), 1));
    this.geos.push(q);
    return this;
  }
  malla(mat: THREE.Material) {
    const m = new THREE.Mesh(mergeGeometries(this.geos), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

const mezcla = (a: number, b: number, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();

const PIEL = 0xd2996f;
const CUERO = 0x5a3820;
const HIERRO = 0xa9b0b8;
const ANILLAS = 0x8d949c;
const ORO = 0xe0ac3a;
const SUELA = 0x241812;

export type Aspecto = {
  ropa: number;
  ropa2?: number; // segundo color: túnica partida
  ribete?: number;
  calzas?: number;
  capa?: number;
  pelo?: number;
  piel?: number;
  barba?: boolean;
  tocado: 'casco' | 'corona' | 'velo' | 'tonsura' | 'pelo';
  cota?: boolean;
  largo?: boolean;
  armino?: boolean; // cuello de piel
  delantal?: number;
  espada?: boolean;
  escudo?: number;
  escudo2?: number;
  escala?: number;
  arma?: 'arcabuz' | 'atacador'; // paseo: arcabucero de las almenas o artillero con su atacador
};

export type Pose = {
  vel: number;
  ataque?: number; // 0..1, o -1 si no ataca
  golpe?: number; // variante del tajo
  escudo?: boolean;
  herido?: number;
  muerto?: number; // 0..1
  sentado?: boolean;
  hablando?: boolean;
  colgado?: boolean;
  montado?: boolean;
  aire?: boolean;
  agachado?: number; // 0..1
  manos?: 'apunta' | 'atacador' | 'tira' | 'empuja'; // posturas fijas de la gente del paseo
};

export class Figura {
  raiz = new THREE.Group();
  cuerpo = new THREE.Group();
  material: THREE.MeshStandardMaterial;
  private torso = new THREE.Group();
  private cabeza = new THREE.Group();
  private brazo: THREE.Group[] = [];
  private codo: THREE.Group[] = [];
  private pierna: THREE.Group[] = [];
  private rodilla: THREE.Group[] = [];
  private capa?: THREE.Object3D;
  private fase = Math.random() * 6;
  private t = Math.random() * 9;
  private largo: boolean;

  constructor(a: Aspecto) {
    this.largo = !!a.largo;
    const mat = materia();
    this.material = mat;
    this.raiz.add(this.cuerpo);
    this.raiz.scale.setScalar(a.escala ?? 1);
    this.cuerpo.position.y = 0.9;
    this.cuerpo.add(this.torso);
    this.hacerTorso(a, mat);
    this.hacerCabeza(a, mat);
    this.torso.add(this.cabeza);
    for (const s of [-1, 1]) this.hacerBrazo(a, s, mat); // 0 = derecho (−X al mirar a +Z), 1 = izquierdo
    for (const s of [-1, 1]) this.hacerPierna(a, s, mat);
    if (a.arma) this.torso.add(a.arma === 'arcabuz' ? arcabuz() : atacador());
  }

  private hacerTorso(a: Aspecto, mat: THREE.Material) {
    const t = new Molde();
    const orla = a.ribete ?? mezcla(a.ropa, 0x000000, 0.4);
    const partida: Color = a.ropa2 !== undefined ? (x) => (x > 0 ? a.ropa2! : a.ropa) : a.ropa;
    const N0: V3 = [0, 0, 0];
    const U: V3 = [1, 1, 1];
    const bajo = (y0: number): [number, Corte] => [orla, ([, y]) => y - y0];
    // Pecho y espalda
    t.add(
      tubo([[0.6, 0.075, 0.07, -0.005], [0.57, 0.135, 0.09, -0.008], [0.52, 0.196, 0.108, -0.006], [0.45, 0.207, 0.124, 0], [0.36, 0.198, 0.132, 0.006], [0.24, 0.176, 0.122, 0.004], [0.1, 0.165, 0.118], [0.02, 0.172, 0.124]], 28),
      TELA, partida,
    );
    // Faldón
    if (a.largo)
      t.add(tubo([[0.08, 0.168, 0.122], [-0.1, 0.205, 0.165], [-0.42, 0.245, 0.205], [-0.76, 0.295, 0.25], [-0.84, 0.31, 0.262]], 40, { pliegue: 0.055, ondas: 9, pasos: 6 }), TELA, partida, N0, N0, U, bajo(-0.785));
    else {
      if (a.cota) t.add(tubo([[0.05, 0.172, 0.126], [-0.12, 0.2, 0.158], [-0.41, 0.236, 0.196]], 32, { pliegue: 0.03, pasos: 4 }), MALLA_T, ANILLAS);
      t.add(tubo([[0.08, 0.174, 0.128], [-0.08, 0.206, 0.166], [-0.24, 0.24, 0.202], [a.cota ? -0.31 : -0.37, 0.258, 0.218]], 36, { pliegue: 0.06, ondas: 8, pasos: 5 }), TELA, partida, N0, N0, U, bajo(a.cota ? -0.288 : -0.348));
    }
    // Cinturón, hebilla, cabo suelto y bolsa
    t.add(tubo([[0.088, 0.178, 0.133], [0.082, 0.186, 0.141], [0.032, 0.188, 0.143], [0.026, 0.18, 0.135]], 28, { pasos: 1 }), CUERO_T, a.largo && a.tocado === 'tonsura' ? 0xb7a684 : CUERO);
    if (a.tocado === 'tonsura') for (const [x, h] of [[0.05, 0.42], [0.075, 0.34]]) t.add(caps(0.01, h), TELA, 0xb7a684, [x, 0.05 - h / 2, 0.165 + h * 0.06], [-0.12, 0, 0]);
    else {
      t.add(new THREE.TorusGeometry(0.026, 0.006, 6, 14), METAL, ORO, [0, 0.057, 0.146]);
      t.add(caja(0.03, 0.17, 0.008), CUERO_T, CUERO, [0.035, -0.03, 0.163], [-0.22, 0, 0.1]);
    }
    if (!a.cota && !a.armino) t.add(tubo([[0.05, 0.02, 0.014], [0.03, 0.045, 0.028], [-0.035, 0.05, 0.034], [-0.06, 0.03, 0.02]], 12), CUERO_T, mezcla(CUERO, 0, 0.25), [-0.155, -0.01, 0.1], [0, -0.7, 0]);
    // Cuello
    t.add(tubo([[0.72, 0.05, 0.052, 0.004], [0.6, 0.056, 0.058], [0.55, 0.075, 0.07]], 16), PIEL_T, a.piel ?? PIEL);
    if (a.cota) t.add(tubo([[0.68, 0.082, 0.09, -0.004], [0.62, 0.098, 0.098, -0.006], [0.57, 0.165, 0.118, -0.006], [0.52, 0.21, 0.134, -0.004]], 26), MALLA_T, ANILLAS);
    else if (!a.armino) t.add(tubo([[0.612, 0.076, 0.072, 0], [0.6, 0.088, 0.082, 0.002], [0.576, 0.128, 0.096, 0], [0.57, 0.12, 0.09]], 22, { pasos: 1 }), TELA, orla);
    if (a.armino) { // armiño: piel blanca con motas negras
      t.add(tubo([[0.665, 0.085, 0.088, -0.006], [0.655, 0.122, 0.112, -0.004], [0.59, 0.186, 0.142, 0], [0.505, 0.236, 0.162, 0.002], [0.49, 0.215, 0.146]], 34), PELO, 0xf6eedd);
      for (const [y, rx, rz, n] of [[0.63, 0.152, 0.13, 9], [0.585, 0.194, 0.148, 12], [0.535, 0.226, 0.161, 14]])
        for (let i = 0; i < n; i++) {
          const g = ((i + (y > 0.6 ? 0.5 : y > 0.56 ? 0 : 0.5)) / n) * Math.PI * 2;
          t.add(tubo([[0.012, 0.003, 0.002], [-0.006, 0.0065, 0.004], [-0.018, 0.001, 0.001]], 8), LISO, 0x15110f, [Math.sin(g) * rx, y, Math.cos(g) * rz], [-0.5, g, 0]);
        }
    }
    if (a.delantal !== undefined) t.add(tubo([[0.07, 0.11, 0.014, 0.137], [-0.2, 0.15, 0.03, 0.2], [-0.62, 0.17, 0.03, 0.258]], 18, { pliegue: 0.05, ondas: 5, pasos: 5 }), TELA, a.delantal);
    // Vaina, colgada a la izquierda
    if (a.espada) {
      t.add(tubo([[0.06, 0.03, 0.014], [-0.6, 0.024, 0.011], [-0.72, 0.008, 0.006]], 10), CUERO_T, 0x35211a, [0.225, 0.02, -0.02], [0.42, 0, 0.12]);
      t.add(caja(0.066, 0.05, 0.034), METAL, ORO, [0.227, 0.05, -0.008], [0.42, 0, 0.12]);
      t.add(caja(0.035, 0.012, 0.3), CUERO_T, CUERO, [0.195, 0.03, 0.03], [0.1, 0.15, 0]);
    }
    if (a.capa !== undefined) {
      t.add(new THREE.TorusGeometry(0.026, 0.011, 7, 16), METAL, ORO, [a.armino ? 0 : 0.105, a.armino ? 0.575 : 0.525, a.armino ? 0.17 : 0.146], [-0.25, 0.25, 0]);
      if (!a.armino) t.add(tubo([[0.63, 0.1, 0.1, -0.012], [0.6, 0.15, 0.122, -0.008], [0.545, 0.226, 0.144, -0.004], [0.5, 0.232, 0.142, -0.006]], 30, { pliegue: 0.03, ondas: 7 }), TELA, a.capa);
    }
    this.torso.add(t.malla(mat));

    if (a.capa === undefined) return;
    // Capa: media vuelta por la espalda, con pliegues que se abren al caer
    const N = 26, M = 12;
    const pos: number[] = [];
    const ix: number[] = [];
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const u = i / N - 0.5;
        const v = j / M;
        const g = u * Math.PI * (1.12 - 0.12 * v);
        const r = 1 + 0.085 * v * Math.sin(u * 40) + 0.04 * v * Math.sin(u * 17 + 1);
        pos.push(Math.sin(g) * (0.212 + 0.13 * v) * r, -v * 1.12 + 0.02 * v * Math.cos(u * 40), -Math.cos(g) * (0.125 + 0.12 * v) * r + 0.1);
        if (i < N && j < M) { const k = j * (N + 1) + i; ix.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new Molde().add(g, TELA, a.capa, N0, N0, U, [orla, ([, y]) => y + 1.075]).malla(materia({ side: THREE.DoubleSide }));
    m.position.set(0, 0.56, -0.09);
    this.torso.add(m);
    this.capa = m;
  }

  private hacerCabeza(a: Aspecto, mat: THREE.Material) {
    this.cabeza.position.y = 0.665;
    if (a.tocado === 'velo') this.cabeza.scale.set(0.93, 0.95, 0.94);
    const h = new Molde();
    const C: V3 = [0, 0.1, 0]; // centro del cráneo
    const pelo = a.pelo ?? 0x3b2415;
    const piel = a.piel ?? PIEL;
    const mujer = a.tocado === 'velo';
    const rubor = mezcla(piel, 0xb5553c, 0.3);
    const labio = mezcla(piel, 0x963630, mujer ? 0.75 : 0.6);
    const sombra = mezcla(piel, 0x5b2f22, 0.3);
    const barbilla = mezcla(piel, pelo, 0.2);
    // La boca se pinta aparte, con el borde liso; el rubor y las ojeras, vértice a vértice
    const cara = cabezaGeo(1, undefined, 52, 44).toNonIndexed();
    h.add(cara, PIEL_T, piel, C, [0, 0, 0], [1, 1, 1], [labio, ([x, y, z]) => (z < 0.05 ? 1 : Math.hypot(x / 0.022, (y + 0.0565 - x * x * 7) / 0.0068) - 1)]);
    const tinte = cara.attributes.color as THREE.BufferAttribute;
    const cp = cara.attributes.position;
    const c0 = new THREE.Color();
    for (let i = 0; i < cp.count; i++) {
      const x = Math.abs(cp.getX(i)), y = cp.getY(i) - 0.1, z = cp.getZ(i);
      if (z < 0) continue;
      c0.set(piel);
      c0.lerp(new THREE.Color(rubor), Math.min(1, 1.1 * camp(x - 0.043, 0.02) * camp(y + 0.02, 0.018) + 0.9 * camp(x, 0.012) * camp(y + 0.02, 0.014)));
      c0.lerp(new THREE.Color(sombra), 0.75 * camp(x - 0.031, 0.016) * camp(y - 0.014, 0.011));
      if (!mujer && a.tocado !== 'pelo') c0.lerp(new THREE.Color(barbilla), rampa(-0.03, -0.06, y));
      tinte.setXYZ(i, c0.r, c0.g, c0.b);
    }
    h.add(caja(0.034, 0.0014, 0.004), LISO, 0x5a2a24, [0, 0.0447, 0.0895]);
    for (const s of [-1, 1]) {
      const ex = s * 0.0305;
      h.add(esf(0.0122, 12), LISO, 0xded6c8, [ex, 0.1125, 0.0715]);
      h.add(cil(0.0062, 0.0062, 0.002, 12), LISO, mujer ? 0x4c6a4a : 0x4a3220, [ex, 0.1125, 0.0833], [Math.PI / 2, 0, 0]);
      h.add(cil(0.003, 0.003, 0.002, 8), LISO, 0x080606, [ex, 0.1125, 0.0841], [Math.PI / 2, 0, 0]);
      h.add(new THREE.SphereGeometry(0.0137, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), PIEL_T, sombra, [ex, 0.1125, 0.0712], [0.3, 0, -s * 0.08]); // párpado
      for (let i = 0; i < 4; i++) // ceja
        h.add(caps(mujer ? 0.0022 : 0.0036, 0.008, 5), PELO, pelo, [s * (0.016 + i * 0.0088), 0.1325 + [0.0022, 0.0038, 0.003, -0.0005][i], 0.0905 - i * i * 0.0011], [0, 0, Math.PI / 2 + s * [0.12, 0.02, -0.18, -0.4][i]]);
      h.add(tubo([[0.03, 0.004, 0.01], [0.018, 0.008, 0.019], [-0.008, 0.007, 0.014], [-0.027, 0.004, 0.007]], 10), PIEL_T, rubor, [s * 0.077, 0.1, -0.006], [0, s * 0.35, s * 0.08]);
    }
    // Barba y bigote
    if (a.barba)
      h.add(
        envolver(fino(48), fino(40), (u, v) => {
          const [x, y, z] = cabezaEn(u, v, 1.02);
          const b = rampa(-0.02, -0.075, y) * rampa(0, 0.05, z);
          const o = 1 + 0.12 * b + 0.035 * b * Math.sin(x * 420 + y * 90);
          return [x * o, y - 0.034 * rampa(-0.06, -0.11, y) * rampa(-0.01, 0.05, z), z * o + 0.008 * b];
        }, ([x, y, z]) => {
          const boca = Math.hypot(x / 0.021, (y + 0.057) / 0.0075) - 1;
          const mejilla = -0.036 + 0.006 * camp(Math.abs(x) - 0.018, 0.012) + 0.062 * rampa(0.048, 0.074, Math.abs(x)) - y;
          return Math.min(z - 0.004, boca * 0.01, mejilla);
        }),
        PELO, pelo, C,
      );
    // Pelo, cofia o velo: el mismo cráneo, algo mayor, con la cara abierta
    const abierta = (alto: number, ancho: number, bajo: number): Corte => ([x, y, z]) => Math.max(0.012 - z, Math.abs(x) - ancho, y - alto, bajo - y, (Math.hypot(x / ancho, (y - (alto + bajo) / 2) / ((alto - bajo) / 2)) - 1) * 0.05);
    const gorro = new Molde();
    if (a.tocado === 'casco') {
      if (a.cota) {
        h.add(cabezaGeo(1.13, abierta(0.07, 0.062, -0.1), 40, 30), MALLA_T, ANILLAS, C);
        h.add(tubo([[0.06, 0.092, 0.104, -0.008], [-0.03, 0.098, 0.106, -0.008], [-0.1, 0.13, 0.12, -0.006]], 26), MALLA_T, ANILLAS, [0, 0, -0.012]);
      }
      gorro.add(tubo([[0.262, 0.003, 0.003, -0.012], [0.25, 0.022, 0.025, -0.011], [0.215, 0.064, 0.074, -0.008], [0.175, 0.09, 0.106, -0.005], [0.135, 0.097, 0.114, -0.004]], 28), METAL, HIERRO, [0, 0.015, 0]);
      gorro.add(tubo([[0.032, 0.099, 0.116], [0.03, 0.103, 0.12], [0.002, 0.104, 0.121], [0, 0.1, 0.117]], 28, { pasos: 1 }), METAL, mezcla(HIERRO, a.capa !== undefined ? ORO : 0x3c4046, a.capa !== undefined ? 0.8 : 0.45), [0, 0.137, -0.004]);
      gorro.add(caja(0.02, 0.085, 0.006), METAL, mezcla(HIERRO, 0x3c4046, 0.3), [0, 0.112, 0.121], [-0.06, 0, 0]);
      gorro.add(caja(0.03, 0.02, 0.007), METAL, mezcla(HIERRO, 0x3c4046, 0.3), [0, 0.078, 0.1235]);
      for (let i = 0; i < 14; i++) {
        const g = ((i + 0.5) / 14) * Math.PI * 2;
        gorro.add(esf(0.005, 6), METAL, 0xd5d9dd, [Math.sin(g) * 0.104, 0.153, Math.cos(g) * 0.121 - 0.004]);
      }
      this.cabeza.add(gorro.malla(mat));
    } else if (mujer) {
      h.add(cabezaGeo(1.06, ([x, y]) => y - 0.062 + Math.abs(x) * 0.25, 40, 30), PELO, pelo, C);
      const lino = 0xeae2d0;
      h.add(cabezaGeo(1.15, abierta(0.082, 0.064, -0.14), 40, 30), TELA, lino, C);
      h.add(tubo([[0.1, 0.09, 0.1, -0.016], [0, 0.098, 0.106, -0.014], [-0.07, 0.165, 0.142, -0.004], [-0.15, 0.232, 0.176, 0]], 34, { pliegue: 0.07, ondas: 7 }), TELA, lino, [0, 0, -0.012]);
      h.add(tubo([[0.012, 0.09, 0.103], [0.01, 0.093, 0.107], [-0.01, 0.093, 0.107], [-0.012, 0.09, 0.103]], 26, { pasos: 1 }), TELA, a.ribete ?? 0x8c3b34, [0, 0.182, -0.004], [-0.1, 0, 0]);
    } else {
      const corto = a.tocado === 'tonsura';
      const mechones = (k: number, largo: number, corte: Corte) =>
        envolver(fino(56), fino(34), (u, v) => {
          const [x, y, z] = cabezaEn(u, v, k);
          const g = Math.atan2(x, z);
          const o = 1 + 0.028 * Math.sin(g * 19 + y * 30) + 0.018 * Math.sin(g * 31 - y * 55);
          const cae = rampa(0.02, -0.09, y) * largo;
          return [x * o * (1 + cae * 0.4), y - cae * 0.5, z * o - cae * 0.12];
        }, corte);
      h.add(mechones(1.09, corto ? 0 : 0.11, ([x, y, z]) => {
        const frente = Math.max(0.004 - z + 0.1 * rampa(-0.01, 0.05, y) * rampa(0.05, 0.08, Math.abs(x)), y - 0.066 + 0.022 * rampa(0.02, 0.07, Math.abs(x)) + 0.004 * Math.sin(x * 260));
        return corto ? Math.min(frente, 0.082 - y, y + 0.045) : frente;
      }), PELO, pelo, C);
    }
    if (a.tocado === 'corona') {
      gorro.add(tubo([[0.05, 0.088, 0.103], [0.048, 0.092, 0.107], [0.002, 0.09, 0.105], [0, 0.086, 0.101]], 32, { pasos: 1 }), METAL, ORO, [0, 0.163, -0.006]);
      for (let i = 0; i < 8; i++) {
        const g = (i / 8) * Math.PI * 2;
        const x = Math.sin(g), z = Math.cos(g);
        gorro.add(new THREE.ConeGeometry(0.016, 0.044, 4), METAL, ORO, [x * 0.09, 0.232, z * 0.105 - 0.006], [0, g, 0], [1, 1, 0.45]);
        for (const [dx, y] of [[0, 0.258], [-0.013, 0.238], [0.013, 0.238]]) gorro.add(esf(0.0072, 7), METAL, ORO, [x * 0.09 + z * dx, y, z * 0.105 - x * dx - 0.006]);
        gorro.add(esf(0.0085, 8), LISO, i % 2 ? 0x1f5fa8 : 0xb01e2c, [x * 0.092, 0.188, z * 0.107 - 0.006]);
      }
      this.cabeza.add(gorro.malla(mat));
    }
    this.cabeza.add(h.malla(mat));
  }

  private hacerBrazo(a: Aspecto, s: number, mat: THREE.Material) {
    const tm = a.cota ? MALLA_T : TELA;
    const manga: number = a.cota ? ANILLAS : a.ropa2 !== undefined && s > 0 ? a.ropa2 : a.ropa;
    const orla = a.ribete ?? mezcla(a.ropa, 0, 0.4);
    const b = new THREE.Group();
    b.position.set(s * 0.212, 0.468, 0);
    const u = new Molde();
    u.add(tubo([[0.058, 0.02, 0.03], [0.042, 0.045, 0.054], [0.01, 0.062, 0.067], [-0.04, 0.067, 0.071], [-0.13, 0.059, 0.063], [-0.25, 0.051, 0.054], [-0.31, 0.046, 0.05]], 16), tm, manga);
    b.add(u.malla(mat));
    const c = new THREE.Group();
    c.position.y = -0.28;
    const l = new Molde();
    if (a.largo) {
      l.add(tubo([[0.03, 0.052, 0.056], [-0.08, 0.06, 0.066], [-0.19, 0.074, 0.088], [-0.215, 0.078, 0.094]], 18, { pliegue: 0.05, ondas: 6 }), tm, manga, [0, 0, 0], [0, 0, 0], [1, 1, 1], [orla, ([, y]) => y + 0.19]);
      l.add(tubo([[-0.1, 0.035, 0.037], [-0.235, 0.028, 0.031]], 12), TELA, mezcla(manga, 0xffffff, 0.35));
    } else {
      l.add(tubo([[0.035, 0.047, 0.05], [-0.05, 0.05, 0.053], [-0.15, 0.041, 0.044], [-0.225, 0.031, 0.035]], 14), tm, manga, [0, 0, 0], [0, 0, 0], [1, 1, 1], a.cota ? undefined : [orla, ([, y]) => y + 0.2]);
      if (a.cota) {
        l.add(tubo([[-0.07, 0.053, 0.056], [-0.075, 0.056, 0.059], [-0.205, 0.042, 0.046], [-0.21, 0.038, 0.042]], 14, { pasos: 1 }), CUERO_T, CUERO);
        for (const y of [-0.095, -0.14, -0.185]) l.add(new THREE.TorusGeometry(0.052 - (-0.095 - y) * 0.12, 0.0045, 5, 14), CUERO_T, SUELA, [0, y, 0], [Math.PI / 2, 0, 0]);
      }
    }
    // Mano: palma, cuatro dedos recogidos y pulgar
    const pl = a.piel ?? PIEL;
    l.add(tubo([[-0.215, 0.023, 0.028], [-0.245, 0.02, 0.036], [-0.285, 0.018, 0.041], [-0.302, 0.013, 0.036]], 12), PIEL_T, pl);
    for (let i = 0; i < 4; i++) {
      const z = 0.029 - i * 0.0192;
      const k = [0.92, 1, 0.95, 0.8][i];
      l.add(caps(0.0098, 0.026 * k), PIEL_T, pl, [-s * 0.004, -0.312, z], [0, 0, -s * 0.35]);
      l.add(caps(0.0092, 0.022 * k), PIEL_T, pl, [-s * 0.022, -0.326 + (1 - k) * 0.02, z], [0, 0, -s * 1.5]);
      l.add(caps(0.0085, 0.014 * k), PIEL_T, pl, [-s * 0.038, -0.312, z], [0, 0, s * 0.3]);
    }
    l.add(caps(0.0115, 0.032), PIEL_T, pl, [-s * 0.016, -0.262, 0.042], [-0.55, 0, -s * 0.35]);
    l.add(caps(0.01, 0.02), PIEL_T, pl, [-s * 0.028, -0.288, 0.052], [-0.1, 0, -s * 0.5]);
    c.add(l.malla(mat));

    if (s === -1 && a.espada) {
      const e = new Molde();
      const hoja = new THREE.Shape();
      hoja.moveTo(-0.026, 0); hoja.lineTo(0.026, 0); hoja.lineTo(0.019, 0.74); hoja.lineTo(0, 0.84); hoja.lineTo(-0.019, 0.74);
      const H = new THREE.ExtrudeGeometry(hoja, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.0035, bevelSize: 0.004, bevelSegments: 1 });
      e.add(H, METAL, 0xdfe4e8, [0, 0.11, -0.001]);
      for (const z of [-0.0048, 0.0068]) e.add(caja(0.011, 0.56, 0.001), METAL, 0x8b929a, [0, 0.4, z]); // acanaladura
      e.add(tubo([[0.105, 0.012, 0.014], [0.035, 0.013, 0.016], [0, 0.013, 0.016], [-0.035, 0.013, 0.016], [-0.105, 0.012, 0.014]], 10), METAL, ORO, [0, 0.1, 0], [0, 0, Math.PI / 2]);
      e.add(tubo([[0.09, 0.0135, 0.0135], [0.02, 0.016, 0.016], [-0.045, 0.013, 0.013]], 10), CUERO_T, 0x3d2417);
      for (let i = 0; i < 6; i++) e.add(new THREE.TorusGeometry(0.0152, 0.0022, 4, 12), METAL, ORO, [0, 0.075 - i * 0.022, 0], [Math.PI / 2, 0, 0]);
      e.add(cil(0.028, 0.028, 0.02, 16), METAL, ORO, [0, -0.068, 0], [Math.PI / 2, 0, 0]);
      e.add(esf(0.012, 8), LISO, 0xa3202b, [0, -0.068, 0.01], [0, 0, 0], [1, 1, 0.5]);
      const m = e.malla(mat);
      m.position.set(0.02, -0.298, 0.02);
      m.rotation.x = Math.PI / 2 - 0.15;
      c.add(m);
    }
    if (s === 1 && a.escudo !== undefined) c.add(this.hacerEscudo(a, mat));
    b.add(c);
    this.torso.add(b);
    this.brazo.push(b);
    this.codo.push(c);
  }

  /** Escudo de cometa, como los del siglo XI: curvo, con cruz, borde de cuero y bloca de hierro. */
  private hacerEscudo(a: Aspecto, mat: THREE.Material) {
    const N = 22, M = 30;
    const ancho = (y: number) => (y > 0.14 ? 0.27 * Math.sqrt(Math.max(0, 1 - ((y - 0.14) / 0.28) ** 2)) : 0.27 * Math.sqrt(Math.max(0, (y + 0.68) / 0.82)) * (0.72 + 0.28 * rampa(-0.68, 0.14, y)));
    const cara = (fuera: number, k: number) => {
      const pos: number[] = [];
      const ix: number[] = [];
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const y = 0.419 - (j / M) * 1.098;
          const x = ((i / N) * 2 - 1) * ancho(y);
          pos.push(x * k, (y + 0.1) * k - 0.1, fuera - x * x * 0.95 - (y + 0.05) ** 2 * 0.09);
          if (i < N && j < M) { const q = j * (N + 1) + i; ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      return g;
    };
    const e = new Molde();
    const c2 = a.escudo2 ?? ORO;
    e.add(cara(0.05, 1), LISO, a.escudo!, [0, 0, 0], [0, 0, 0], [1, 1, 1], [c2, ([x, y]) => Math.min(Math.abs(x) - 0.03, Math.abs(y - 0.12) - 0.03)]);
    const borde = cara(0.054, 1.015); // cerco de cuero
    const bp = borde.attributes.position;
    borde.setAttribute('corte', new THREE.Float32BufferAttribute(Array.from({ length: bp.count }, (_, i) => Math.max(Math.abs(bp.getX(i)) - ancho(bp.getY(i)) + 0.024, bp.getY(i) - 0.394, -0.61 - bp.getY(i))), 1));
    e.add(borde, CUERO_T, 0x4a2f1c);
    const dorso = cara(0.034, 1);
    const ix = dorso.index!.array as any;
    for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    dorso.computeVertexNormals();
    e.add(dorso, CUERO_T, 0x6b4a2c);
    e.add(new THREE.SphereGeometry(0.056, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), METAL, HIERRO, [0, 0.12, 0.046], [Math.PI / 2, 0, 0], [1, 0.85, 1]);
    e.add(cil(0.075, 0.075, 0.006, 20), METAL, mezcla(HIERRO, 0, 0.3), [0, 0.12, 0.048], [Math.PI / 2, 0, 0]);
    for (const [x, y] of [[-0.2, 0.14], [0.2, 0.14], [0, 0.34], [0, -0.35], [-0.15, -0.16], [0.15, -0.16]]) e.add(esf(0.0095, 7), METAL, 0xd5d9dd, [x, y, 0.053 - x * x * 0.95 - (y + 0.05) ** 2 * 0.09]);
    const m = e.malla(mat);
    m.position.set(0.07, -0.16, 0.02);
    m.rotation.y = Math.PI / 2;
    return m;
  }

  private hacerPierna(a: Aspecto, s: number, mat: THREE.Material) {
    const cz = a.calzas ?? 0x54402c;
    const p = new THREE.Group();
    p.position.set(s * 0.095, 0, 0);
    const u = new Molde();
    u.add(tubo([[0.05, 0.07, 0.08], [-0.06, 0.088, 0.096], [-0.2, 0.079, 0.086], [-0.34, 0.061, 0.066], [-0.43, 0.053, 0.058], [-0.47, 0.045, 0.05]], 16), TELA, cz);
    p.add(u.malla(mat));
    const r = new THREE.Group();
    r.position.y = -0.42;
    const l = new Molde();
    l.add(tubo([[0.03, 0.051, 0.056], [-0.07, 0.056, 0.062, -0.006], [-0.16, 0.053, 0.06, -0.01], [-0.3, 0.038, 0.043, -0.004], [-0.4, 0.034, 0.038]], 14), TELA, cz);
    // Bota: caña vuelta, tobillo, empeine y suela
    const bota = a.cota || a.capa !== undefined ? 0x4a2c1a : CUERO;
    l.add(tubo([[-0.15, 0.058, 0.064, -0.01], [-0.155, 0.067, 0.073, -0.01], [-0.2, 0.066, 0.072, -0.009], [-0.205, 0.058, 0.064, -0.009]], 16, { pasos: 1 }), CUERO_T, mezcla(bota, 0xc99a63, 0.25));
    l.add(tubo([[-0.18, 0.058, 0.065, -0.01], [-0.3, 0.046, 0.051, -0.004], [-0.385, 0.044, 0.052, 0.002], [-0.43, 0.046, 0.06, 0.004], [-0.465, 0.046, 0.064, 0.002]], 16), CUERO_T, bota);
    const pie = (alto: number, k: number) =>
      envolver(18, 12, (q, v) => {
        const g = q * Math.PI * 2, w = v * Math.PI;
        const z = -Math.cos(w); // de talón a punta
        const an = (0.036 + 0.012 * camp(z - 0.35, 0.5)) * Math.pow(Math.sin(w), 0.6) * k;
        const y = Math.cos(g) * alto * (1.1 - 0.55 * rampa(-0.3, 1, z)) * Math.pow(Math.sin(w), 0.6);
        return [Math.sin(g) * an + s * 0.006 * rampa(0, 1, z), Math.max(-0.012, y), z * 0.132 * k];
      });
    l.add(pie(0.07, 1), CUERO_T, bota, [0, -0.458, 0.062]);
    l.add(pie(0.012, 1.05), CUERO_T, SUELA, [0, -0.468, 0.062]);
    l.add(caja(0.1, 0.014, 0.018), CUERO_T, SUELA, [0, -0.405, 0.052], [0.5, 0, 0]);
    r.add(l.malla(mat));
    p.add(r);
    this.cuerpo.add(p);
    this.pierna.push(p);
    this.rodilla.push(r);
  }

  animar(dt: number, p: Pose) {
    this.t += dt;
    const { brazo, codo, pierna, rodilla, torso, cabeza, cuerpo } = this;
    const k = Math.min(1, p.vel / 4.5);
    this.fase += dt * (p.vel > 0.1 ? 4.5 + p.vel * 1.55 : 0);
    const s = Math.sin(this.fase);
    const res = Math.sin(this.t * 1.8);
    const amp = (this.largo ? 0.45 : 0.9) * k;

    let y = 0.9 + Math.abs(Math.cos(this.fase)) * 0.04 * k;
    let inclina = 0.13 * k;
    let gira = s * 0.09 * k;
    const br = [
      [s * amp * 0.75 - 0.12, 0, -0.12],
      [-s * amp * 0.75 - 0.12, 0, 0.12],
    ];
    const cd = [-0.35 - k * 0.5, -0.35 - k * 0.5];
    const pr = [-s * amp, s * amp];
    const rd = [Math.max(0, -Math.cos(this.fase)) * 1.2 * k, Math.max(0, Math.cos(this.fase)) * 1.2 * k];
    let cx = res * 0.02;

    if (p.hablando) {
      br[0][0] = -0.55 + Math.sin(this.t * 3.1) * 0.22;
      cd[0] = -1.1 + Math.sin(this.t * 2.3) * 0.25;
      cx = Math.sin(this.t * 4) * 0.05;
    }
    if (p.escudo) {
      br[1] = [-0.95, 0.75, 0.1];
      cd[1] = -1.05;
      inclina += 0.1;
      y -= 0.05;
    }
    if (p.ataque !== undefined && p.ataque >= 0) {
      const a = p.ataque;
      const arma = suave(Math.min(1, a / 0.38));
      const tajo = suave(Math.min(1, Math.max(0, (a - 0.38) / 0.22)));
      const vuelta = suave(Math.max(0, (a - 0.68) / 0.32));
      if ((p.golpe ?? 0) % 2 === 0) {
        br[0] = [(-2.75 * arma + 2.1 * tajo) * (1 - vuelta) - 0.12, 0, -0.12 - 0.1 * arma + 0.25 * tajo];
        gira = (-0.4 * arma + 0.85 * tajo) * (1 - vuelta);
      } else {
        br[0] = [-1.35 * arma * (1 - vuelta), (-0.4 * arma + 1.1 * tajo) * (1 - vuelta), (-1.2 * arma + 1.5 * tajo) * (1 - vuelta) - 0.1];
        gira = (-0.75 * arma + 1.4 * tajo) * (1 - vuelta);
      }
      cd[0] = (-0.9 * arma + 0.75 * tajo) * (1 - vuelta) - 0.25;
      inclina += 0.22 * tajo * (1 - vuelta);
    }
    if (p.manos === 'apunta') { // arcabuz a la cara: brazo derecho a la culata, el izquierdo bajo el cañón
      br[0] = [-1.3, 0, 0.42]; cd[0] = -0.95;
      br[1] = [-1.38, 0, -0.5]; cd[1] = -0.3;
      cx += 0.12; inclina += 0.06;
    } else if (p.manos === 'atacador') {
      br[0] = [-0.42, 0, -0.32]; cd[0] = -0.85;
    } else if (p.manos === 'tira') { // tirando de las varas del carro, que van detrás
      br[0] = [0.35, 0, -0.12]; br[1] = [0.35, 0, 0.12]; cd[0] = cd[1] = -0.15;
      inclina += 0.28;
    } else if (p.manos === 'empuja') {
      br[0] = [-1.25, 0, 0.1]; br[1] = [-1.25, 0, -0.1]; cd[0] = cd[1] = -0.5;
      inclina += 0.35;
    }
    if (p.herido && p.herido > 0) {
      inclina -= 0.4 * p.herido;
      cx -= 0.3 * p.herido;
    }
    if (p.agachado) {
      const g = p.agachado;
      y -= 0.31 * g;
      inclina += 0.42 * g;
      pr[0] = pr[0] * (1 - 0.5 * g) - 1.12 * g; pr[1] = pr[1] * (1 - 0.5 * g) - 1.12 * g;
      rd[0] = rd[0] * (1 - 0.6 * g) + 1.6 * g; rd[1] = rd[1] * (1 - 0.6 * g) + 1.6 * g;
      cx -= 0.2 * g;
    }
    if (p.aire) {
      pr[0] = -0.7; rd[0] = 1.1; pr[1] = 0.15; rd[1] = 0.6;
    }
    if (p.sentado || p.montado) {
      y = p.montado ? 0.9 : 0.2;
      pr[0] = pr[1] = p.montado ? -1.0 : -1.5;
      rd[0] = rd[1] = p.montado ? 1.1 : 0.25;
      br[0] = [-0.7, 0, 0.1]; br[1] = [-0.7, 0, -0.1];
      cd[0] = cd[1] = -0.7;
    }
    if (p.colgado) {
      br[0] = [-2.55, 0, 0.18]; br[1] = [-2.15, 0, -0.18];
      cd[0] = -0.55; cd[1] = -0.8;
      pr[0] = -1.05; pr[1] = -0.8; rd[0] = 0.7; rd[1] = 0.35;
      inclina = -0.32;
    }
    const f = Math.min(1, dt * (p.ataque !== undefined && p.ataque >= 0 ? 30 : 14));
    const L = (o: THREE.Euler, a: number, b: number, c: number) => {
      o.x += (a - o.x) * f; o.y += (b - o.y) * f; o.z += (c - o.z) * f;
    };
    L(torso.rotation, inclina, gira, 0);
    L(cabeza.rotation, cx - inclina * 0.6, -gira * 0.6, 0);
    for (const i of [0, 1]) {
      L(brazo[i].rotation, br[i][0], br[i][1], br[i][2]);
      L(codo[i].rotation, cd[i], 0, 0);
      L(pierna[i].rotation, pr[i], 0, p.montado ? (i ? 0.5 : -0.5) : 0);
      L(rodilla[i].rotation, rd[i], 0, 0);
    }
    torso.scale.y = 1 + res * 0.006;
    if (this.capa) this.capa.rotation.x = 0.1 + k * 0.6 + Math.sin(this.t * 5 + 1) * 0.05 * (0.4 + k);

    const m = p.muerto ? suave(Math.min(1, p.muerto)) : 0;
    cuerpo.rotation.x = -1.5 * m;
    cuerpo.position.y += (y - cuerpo.position.y) * Math.min(1, dt * 18);
    if (m) cuerpo.position.y = 0.9 - 0.74 * m;
  }

  destello(v: number) {
    this.material.emissive.setRGB(v * 0.7, v * 0.08, v * 0.04);
  }
}

/** Arcabuz de mecha, como los de los tercios: caja de nogal, cañón largo y serpentín. Va en el torso,
 * con la culata al hombro derecho (−X) y la boca hacia delante (+Z). */
function arcabuz() {
  const g = new THREE.Group();
  const nogal = new THREE.MeshStandardMaterial({ color: 0x5a3820, roughness: 0.65 });
  const hierro = new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 0.8, roughness: 0.38 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.x = rx;
    o.castShadow = true;
    g.add(o);
  };
  add(new THREE.BoxGeometry(0.05, 0.065, 0.7), nogal, 0, 0, 0.36);
  add(new THREE.BoxGeometry(0.055, 0.14, 0.24), nogal, 0, -0.045, -0.02, 0.22);
  add(new THREE.CylinderGeometry(0.0135, 0.017, 0.82, 8).rotateX(Math.PI / 2), hierro, 0, 0.035, 0.98);
  add(new THREE.BoxGeometry(0.012, 0.07, 0.06), hierro, 0.032, 0.02, 0.24, -0.5); // serpentín
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 5), new THREE.MeshStandardMaterial({ color: 0x8a7650, roughness: 1 }), 0.05, -0.1, 0.2, 0.9); // mecha
  g.position.set(-0.11, 0.5, 0.1);
  g.rotation.x = -0.04;
  return g;
}

/** Atacador de artillero: asta larga con la lanada (estopa para limpiar el ánima) arriba. */
function atacador() {
  const g = new THREE.Group();
  const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.1, 7), new THREE.MeshStandardMaterial({ color: 0x7a5a36, roughness: 0.8 }));
  asta.position.y = 0.1;
  const lanada = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0x3b332b, roughness: 1 }));
  lanada.position.y = 1.2;
  g.add(asta, lanada);
  g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
  g.position.set(-0.3, 0, 0.14);
  return g;
}

export class Caballo {
  raiz = new THREE.Group();
  silla = new THREE.Group();
  private patas: THREE.Group[] = [];
  private cuello = new THREE.Group();
  private cola: THREE.Object3D;
  private tronco = new THREE.Group();
  private fase = Math.random() * 6;

  constructor(color: number, crin = 0x1e1510, manta = 0x8a1f26) {
    const mat = materia();
    const oscuro = mezcla(color, 0x120c09, 0.65);
    const lomo: V3 = [Math.PI / 2, 0, 0]; // tubos tumbados: su −Y mira a +Z
    const b = new Molde();
    // Tronco: de la grupa al pecho (la z del anillo pasa a ser altura, hacia abajo)
    b.add(tubo([[0.86, 0.05, 0.06, -0.02], [0.8, 0.17, 0.2, 0], [0.6, 0.265, 0.3, -0.02], [0.3, 0.27, 0.29, 0.02], [0, 0.275, 0.305, 0.045], [-0.3, 0.262, 0.315, 0.03], [-0.55, 0.235, 0.32, 0], [-0.74, 0.17, 0.24, -0.03], [-0.82, 0.05, 0.08, -0.05]], 26), LISO, color, [0, 1.24, 0], [-lomo[0], 0, 0], [1, 1, 1]);
    b.add(tubo([[0.3, 0.284, 0.3, 0.02], [0.29, 0.292, 0.312, 0.022], [-0.29, 0.288, 0.328, 0.036], [-0.3, 0.28, 0.316, 0.036]], 28, { pasos: 2 }), TELA, manta, [0, 1.245, -0.02], [-lomo[0], 0, 0], [1, 1, 1], [ORO, ([, , z]) => Math.max(Math.abs(z + 0.02) - 0.285, 0.25 - Math.abs(z + 0.02))]);
    b.add(tubo([[0.05, 0.1, 0.2], [0.02, 0.17, 0.27], [-0.05, 0.2, 0.28], [-0.12, 0.23, 0.25]], 20), CUERO_T, CUERO, [0, 1.565, -0.03]);
    b.add(tubo([[0.15, 0.09, 0.02], [0.1, 0.15, 0.03], [-0.04, 0.17, 0.04]], 16), CUERO_T, mezcla(CUERO, 0, 0.25), [0, 1.63, -0.27], [-0.2, 0, 0]);
    b.add(tubo([[0.13, 0.05, 0.02], [0.08, 0.09, 0.03], [-0.04, 0.12, 0.04]], 16), CUERO_T, mezcla(CUERO, 0, 0.25), [0, 1.61, 0.19], [0.25, 0, 0]);
    b.add(tubo([[0.02, 0.292, 0.318, 0.035], [-0.02, 0.292, 0.318, 0.035]], 24), CUERO_T, SUELA, [0, 1.24, 0.08], [-lomo[0], 0, 0]);
    for (const s of [-1, 1]) {
      b.add(caja(0.008, 0.36, 0.035), CUERO_T, CUERO, [s * 0.3, 1.26, 0.04], [0, 0, s * 0.03]);
      b.add(new THREE.TorusGeometry(0.052, 0.007, 6, 14), METAL, HIERRO, [s * 0.306, 1.04, 0.04], [0, 0.3, 0]);
    }
    this.tronco.add(b.malla(mat));

    this.cuello.position.set(0, 1.35, 0.6);
    const c = new Molde();
    c.add(tubo([[0.72, 0.062, 0.085, 0.02], [0.6, 0.075, 0.12, 0.012], [0.4, 0.088, 0.155], [0.18, 0.115, 0.205, -0.01], [-0.02, 0.15, 0.27, -0.02], [-0.16, 0.12, 0.2, -0.04]], 22), LISO, color, [0, -0.02, -0.03], [0.62, 0, 0]);
    // Cabeza: frente, carrillo, hocico y ollares
    c.add(tubo([[0.1, 0.03, 0.04], [0.06, 0.072, 0.085], [-0.04, 0.082, 0.118, -0.018], [-0.14, 0.068, 0.095, -0.012], [-0.27, 0.05, 0.066], [-0.36, 0.05, 0.06, -0.004], [-0.41, 0.044, 0.05, -0.006], [-0.44, 0.02, 0.025, -0.006]], 22), LISO, (_x, _y, z) => (z > 0.82 ? 0x3d2b22 : z > 0.76 ? mezcla(color, 0x3d2b22, 0.5) : color), [0, 0.6, 0.48], [-0.95, 0, 0]);
    for (const s of [-1, 1]) {
      c.add(tubo([[0.12, 0.003, 0.004], [0.07, 0.022, 0.015], [0.01, 0.026, 0.018], [-0.02, 0.018, 0.016]], 10), LISO, (_x, _y, z) => (z > 0.415 ? oscuro : color), [s * 0.048, 0.68, 0.4], [0.05, 0, -s * 0.18]);
      c.add(esf(0.019, 10), LISO, 0x0d0907, [s * 0.071, 0.585, 0.545], [0, 0, 0], [0.7, 1, 1]);
      c.add(esf(0.011, 8), LISO, 0x140c09, [s * 0.036, 0.385, 0.845]);
      c.add(caps(0.006, 0.3), CUERO_T, SUELA, [s * 0.078, 0.5, 0.6], [-0.95, 0, s * 0.06]);
      c.add(new THREE.TorusGeometry(0.02, 0.005, 5, 12), METAL, HIERRO, [s * 0.058, 0.39, 0.76], [0, Math.PI / 2, 0]);
      c.add(caps(0.006, 0.62), CUERO_T, SUELA, [s * 0.12, 0.32, 0.42], [1.25, s * 0.2, 0]); // riendas
    }
    c.add(new THREE.TorusGeometry(0.062, 0.007, 5, 18), CUERO_T, SUELA, [0, 0.45, 0.7], [0.62, 0, 0], [0.92, 1.12, 1]);
    c.add(new THREE.TorusGeometry(0.086, 0.007, 5, 18), CUERO_T, SUELA, [0, 0.645, 0.49], [0.3, 0, 0], [0.9, 1, 1]);
    for (let i = 0; i < 15; i++) { // crines
      const k = i / 14;
      c.add(tubo([[0.05, 0.012, 0.03], [-0.04, 0.02, 0.036], [-0.17 - 0.04 * Math.sin(i * 2.3), 0.007, 0.014]], 8), PELO, crin, [0.05, 0.02 + k * 0.66, -0.2 + k * 0.5], [0.4, 0, 0.32 + 0.1 * Math.sin(i * 1.7)]);
    }
    c.add(tubo([[0.05, 0.02, 0.02], [-0.05, 0.026, 0.02], [-0.12, 0.008, 0.008]], 8), PELO, crin, [0, 0.675, 0.475], [-0.8, 0, 0]);
    this.cuello.add(c.malla(mat));
    this.tronco.add(this.cuello);
    const q = new Molde();
    q.add(tubo([[0.04, 0.03, 0.03], [-0.12, 0.05, 0.05, -0.05], [-0.45, 0.075, 0.07, -0.1], [-0.72, 0.05, 0.045, -0.09], [-0.86, 0.008, 0.008, -0.07]], 14, { pliegue: 0.1, ondas: 6 }), PELO, crin);
    this.cola = q.malla(mat);
    this.cola.position.set(0, 1.4, -0.8);
    this.tronco.add(this.cola);
    for (const [x, z] of [[-0.15, 0.5], [0.15, 0.5], [-0.16, -0.55], [0.16, -0.55]]) {
      const g = new THREE.Group();
      g.position.set(x, 1.05, z);
      const p = new Molde();
      const t = z < 0; // las traseras, con más muslo y el corvejón atrás
      p.add(
        tubo(t
          ? [[0.16, 0.08, 0.15], [0, 0.105, 0.17, 0.01], [-0.2, 0.08, 0.12, 0.01], [-0.38, 0.052, 0.068, -0.03], [-0.5, 0.046, 0.062, -0.055], [-0.62, 0.036, 0.044, -0.04], [-0.84, 0.034, 0.038, -0.01], [-0.92, 0.044, 0.048, 0.005]]
          : [[0.12, 0.07, 0.12], [-0.05, 0.088, 0.115], [-0.25, 0.064, 0.076], [-0.42, 0.05, 0.054], [-0.5, 0.053, 0.058, 0.006], [-0.6, 0.037, 0.042], [-0.84, 0.034, 0.038], [-0.92, 0.044, 0.048, 0.008]], 16),
        LISO, color, [0, 0, 0], [0, 0, 0], [1, 1, 1], [oscuro, ([, y]) => y + 0.5],
      );
      p.add(tubo([[-0.9, 0.048, 0.052, 0.008], [-0.95, 0.055, 0.062, 0.016], [-1.04, 0.066, 0.078, 0.026]], 14), CUERO_T, 0x2b221d);
      g.add(p.malla(mat));
      this.tronco.add(g);
      this.patas.push(g);
    }
    this.silla.position.set(0, 0.76, -0.03);
    this.tronco.add(this.silla);
    this.raiz.add(this.tronco);
  }

  animar(dt: number, vel: number) {
    const k = Math.min(1, vel / 7);
    this.fase += dt * (vel > 0.1 ? 11 : 1.3);
    const f = this.fase;
    [0, 0.7, 2.6, 3.3].forEach((d, i) => (this.patas[i].rotation.x = Math.sin(f + d) * 0.85 * k));
    this.tronco.position.y = Math.abs(Math.sin(f)) * 0.13 * k;
    this.tronco.rotation.x = Math.sin(f + 0.6) * 0.06 * k;
    this.cuello.rotation.x = Math.sin(f) * (0.03 + 0.12 * k);
    this.cola.rotation.x = 0.1 + k * 0.9 + Math.sin(f * 0.9) * 0.1;
  }
}
