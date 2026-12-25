/* Figuras del juego, hechas con primitivas de three.js: no hay que descargar nada.
 * Miran a +Z local, con los pies en el origen. Cada pieza móvil es una sola malla con colores
 * por vértice, para gastar pocas llamadas de dibujo en el móvil. */
import * as THREE from 'three';
// @ts-ignore — módulos de ejemplo de three sin tipos
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];

class Molde {
  geos: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, color: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    let q = g.index ? g.toNonIndexed() : g;
    q.deleteAttribute('uv');
    q.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
        new THREE.Vector3(...s),
      ),
    );
    const c = new THREE.Color(color);
    const n = q.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(a, 3));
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

const cil = (a: number, b: number, h: number, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const esf = (r: number, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);

const PIEL = 0xc98f68;
const CUERO = 0x4a2f1c;
const HIERRO = 0x8d939b;
const MALLA = 0x5d646d;
const ORO = 0xd9a62e;

export type Aspecto = {
  ropa: number;
  calzas?: number;
  capa?: number;
  pelo?: number;
  barba?: boolean;
  tocado: 'casco' | 'corona' | 'velo' | 'tonsura' | 'pelo';
  cota?: boolean;
  largo?: boolean;
  espada?: boolean;
  escudo?: number;
  escala?: number;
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
};

const suave = (x: number) => x * x * (3 - 2 * x);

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
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
    this.material = mat;
    const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55 });
    const pelo = a.pelo ?? 0x3b2415;
    const manga = a.cota ? MALLA : a.ropa;
    this.raiz.add(this.cuerpo);
    this.raiz.scale.setScalar(a.escala ?? 1);
    this.cuerpo.position.y = 0.9;
    this.cuerpo.add(this.torso);

    // Torso
    const t = new Molde();
    t.add(cil(0.2, 0.17, 0.34, 14), a.ropa, [0, 0.38, 0], [0, 0, 0], [1.08, 1, 0.74]);
    t.add(cil(0.17, 0.185, 0.22, 14), a.ropa, [0, 0.12, 0], [0, 0, 0], [1.05, 1, 0.78]);
    t.add(esf(0.2), a.cota ? MALLA : a.ropa, [0, 0.52, 0], [0, 0, 0], [1.12, 0.46, 0.76]);
    t.add(cil(0.198, 0.2, 0.065, 14), CUERO, [0, 0.05, 0], [0, 0, 0], [1.02, 1, 0.8]);
    t.add(caja(0.07, 0.075, 0.03), ORO, [0, 0.05, 0.165]);
    if (a.largo) t.add(cil(0.2, 0.31, 0.86, 16), a.ropa, [0, -0.41, 0], [0, 0, 0], [1, 1, 0.86]);
    else {
      t.add(cil(0.2, 0.275, 0.36, 14), a.ropa, [0, -0.14, 0], [0, 0, 0], [1, 1, 0.84]);
      if (a.cota) t.add(cil(0.272, 0.285, 0.07, 14), MALLA, [0, -0.33, 0], [0, 0, 0], [1, 1, 0.84]);
    }
    if (a.cota) t.add(cil(0.09, 0.15, 0.1, 12), MALLA, [0, 0.6, 0]);
    t.add(cil(0.055, 0.06, 0.12, 10), PIEL, [0, 0.63, 0]);
    if (a.capa !== undefined) t.add(new THREE.TorusGeometry(0.15, 0.04, 6, 16), a.capa, [0, 0.56, 0], [Math.PI / 2, 0, 0], [1.2, 0.9, 1]);
    this.torso.add(t.malla(mat));

    // Capa
    if (a.capa !== undefined) {
      const g = new THREE.PlaneGeometry(0.62, 1.08, 8, 6);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const k = (0.54 - y) / 1.08;
        const x = p.getX(i) * (0.62 + 0.5 * k);
        p.setXYZ(i, x, y - 0.54, -0.05 * Math.cos(x * 9) * k - 0.12 * (1 - (x * 2.2) ** 2) * 0.6);
      }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: a.capa, roughness: 0.9, side: THREE.DoubleSide }));
      m.castShadow = true;
      m.position.set(0, 0.57, -0.1);
      this.torso.add(m);
      this.capa = m;
    }

    // Cabeza
    this.cabeza.position.y = 0.69;
    const h = new Molde();
    h.add(esf(0.115, 16), PIEL, [0, 0.09, 0], [0, 0, 0], [0.9, 1.12, 0.98]);
    h.add(caja(0.028, 0.05, 0.035), PIEL, [0, 0.085, 0.115], [-0.25, 0, 0]);
    for (const s of [-1, 1]) {
      h.add(esf(0.014, 8), 0x17110d, [s * 0.042, 0.112, 0.101]);
      h.add(caja(0.045, 0.011, 0.02), pelo, [s * 0.042, 0.14, 0.102], [0, 0, -s * 0.12]);
      h.add(esf(0.025, 8), PIEL, [s * 0.105, 0.09, 0], [0, 0, 0], [0.5, 1, 0.8]);
    }
    if (a.barba) {
      h.add(esf(0.09, 12), pelo, [0, 0.01, 0.05], [0, 0, 0], [0.94, 0.95, 0.75]);
      h.add(caja(0.075, 0.018, 0.02), pelo, [0, 0.052, 0.112]);
    } else h.add(caja(0.04, 0.009, 0.012), 0x8d4d3c, [0, 0.036, 0.104]);
    const cab = new THREE.Group();
    if (a.tocado === 'casco') {
      if (a.cota) {
        h.add(esf(0.13, 14), MALLA, [0, 0.075, -0.028], [0, 0, 0], [0.98, 1.2, 0.93]);
        h.add(cil(0.105, 0.17, 0.12, 14), MALLA, [0, -0.05, -0.01]);
      }
      const c = new Molde();
      c.add(cil(0.012, 0.132, 0.2, 16), HIERRO, [0, 0.265, 0]);
      c.add(cil(0.135, 0.135, 0.035, 16), 0x6f757d, [0, 0.165, 0]);
      c.add(caja(0.026, 0.11, 0.014), 0x6f757d, [0, 0.105, 0.138]);
      cab.add(c.malla(metal));
    } else if (a.tocado === 'velo') {
      h.add(esf(0.135, 16), 0xe6dcc6, [0, 0.105, -0.028], [0, 0, 0], [0.98, 1.1, 0.96]);
      h.add(cil(0.115, 0.19, 0.2, 14), 0xe6dcc6, [0, -0.04, -0.03]);
    } else {
      h.add(esf(0.12, 14), pelo, [0, 0.125, -0.022], [0, 0, 0], [0.98, a.tocado === 'tonsura' ? 0.72 : 1.0, 0.95]);
      if (a.tocado === 'tonsura') h.add(esf(0.1, 14), PIEL, [0, 0.15, -0.01], [0, 0, 0], [0.92, 0.8, 0.92]);
      else h.add(cil(0.11, 0.13, 0.14, 12), pelo, [0, 0.03, -0.045], [0, 0, 0], [1, 1, 0.75]);
    }
    if (a.tocado === 'corona') {
      const c = new Molde();
      c.add(cil(0.127, 0.12, 0.05, 18), ORO, [0, 0.205, -0.01]);
      for (let i = 0; i < 8; i++) {
        const g = (i / 8) * Math.PI * 2;
        c.add(new THREE.ConeGeometry(0.022, 0.07, 6), ORO, [Math.sin(g) * 0.118, 0.26, Math.cos(g) * 0.118 - 0.01]);
        if (i % 2 === 0) c.add(esf(0.013, 8), 0xa3202b, [Math.sin(g) * 0.128, 0.205, Math.cos(g) * 0.128 - 0.01]);
      }
      cab.add(c.malla(metal));
    }
    this.cabeza.add(h.malla(mat), cab);
    this.torso.add(this.cabeza);

    // Brazos: 0 = derecho (−X al mirar a +Z), 1 = izquierdo
    for (const s of [-1, 1]) {
      const b = new THREE.Group();
      b.position.set(s * 0.245, 0.5, 0);
      const u = new Molde();
      u.add(new THREE.CapsuleGeometry(a.largo ? 0.07 : 0.058, 0.2, 4, 10), manga, [0, -0.13, 0]);
      u.add(esf(0.075, 10), manga, [0, 0, 0]);
      b.add(u.malla(mat));
      const c = new THREE.Group();
      c.position.y = -0.28;
      const l = new Molde();
      l.add(new THREE.CapsuleGeometry(a.largo ? 0.066 : 0.047, 0.16, 4, 10), manga, [0, -0.11, 0]);
      if (a.cota) l.add(cil(0.056, 0.05, 0.1, 10), CUERO, [0, -0.17, 0]);
      l.add(esf(0.05, 10), PIEL, [0, -0.265, 0], [0, 0, 0], [0.85, 1.1, 1]);
      c.add(l.malla(mat));
      if (s === -1 && a.espada) {
        const e = new Molde();
        e.add(caja(0.055, 0.78, 0.014), 0xd5dade, [0, 0.5, 0]);
        e.add(new THREE.ConeGeometry(0.038, 0.1, 4), 0xd5dade, [0, 0.94, 0], [0, Math.PI / 4, 0], [1, 1, 0.26]);
        e.add(caja(0.2, 0.03, 0.035), ORO, [0, 0.1, 0]);
        e.add(cil(0.017, 0.017, 0.15, 8), CUERO, [0, 0.02, 0]);
        e.add(esf(0.03, 10), ORO, [0, -0.07, 0]);
        const m = e.malla(metal);
        m.position.set(0, -0.27, 0.02);
        m.rotation.x = Math.PI / 2 - 0.15;
        c.add(m);
      }
      if (s === 1 && a.escudo !== undefined) {
        // Escudo de cometa, como los del siglo XI
        const f = new THREE.Shape();
        f.moveTo(0, -0.62);
        f.quadraticCurveTo(0.27, -0.12, 0.26, 0.14);
        f.quadraticCurveTo(0.24, 0.38, 0, 0.4);
        f.quadraticCurveTo(-0.24, 0.38, -0.26, 0.14);
        f.quadraticCurveTo(-0.27, -0.12, 0, -0.62);
        const op = { depth: 0.025, bevelEnabled: false, curveSegments: 8 };
        const e = new Molde();
        e.add(new THREE.ExtrudeGeometry(f, op), 0x3a2616, [0, 0, 0], [0, 0, 0], [1.08, 1.06, 1]);
        e.add(new THREE.ExtrudeGeometry(f, op), a.escudo, [0, 0, 0.012]);
        e.add(caja(0.045, 0.86, 0.012), ORO, [0, -0.06, 0.042]);
        e.add(caja(0.44, 0.045, 0.012), ORO, [0, 0.12, 0.042]);
        e.add(esf(0.06, 12), HIERRO, [0, 0.12, 0.04], [0, 0, 0], [1, 1, 0.6]);
        const m = e.malla(mat);
        m.position.set(0.075, -0.16, 0.02);
        m.rotation.y = Math.PI / 2;
        c.add(m);
      }
      b.add(c);
      this.torso.add(b);
      this.brazo.push(b);
      this.codo.push(c);
    }

    // Piernas
    const cz = a.calzas ?? 0x54402c;
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      p.position.set(s * 0.1, 0, 0);
      const u = new Molde();
      u.add(new THREE.CapsuleGeometry(0.083, 0.28, 4, 10), cz, [0, -0.2, 0]);
      p.add(u.malla(mat));
      const r = new THREE.Group();
      r.position.y = -0.42;
      const l = new Molde();
      l.add(new THREE.CapsuleGeometry(0.063, 0.27, 4, 10), cz, [0, -0.18, 0]);
      l.add(cil(0.07, 0.066, 0.2, 10), CUERO, [0, -0.32, 0]);
      l.add(caja(0.105, 0.09, 0.25), CUERO, [0, -0.435, 0.055]);
      r.add(l.malla(mat));
      p.add(r);
      this.cuerpo.add(p);
      this.pierna.push(p);
      this.rodilla.push(r);
    }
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
    if (p.herido && p.herido > 0) {
      inclina -= 0.4 * p.herido;
      cx -= 0.3 * p.herido;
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

export class Caballo {
  raiz = new THREE.Group();
  silla = new THREE.Group();
  private patas: THREE.Group[] = [];
  private cuello = new THREE.Group();
  private cola: THREE.Object3D;
  private tronco = new THREE.Group();
  private fase = Math.random() * 6;

  constructor(color: number, crin = 0x1e1510, manta = 0x8a1f26) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
    const b = new Molde();
    b.add(new THREE.CapsuleGeometry(0.3, 0.85, 6, 16), color, [0, 1.22, 0], [Math.PI / 2, 0, 0], [0.88, 1, 1.06]);
    b.add(esf(0.32), color, [0, 1.27, -0.5], [0, 0, 0], [0.92, 1, 1]);
    b.add(esf(0.3), color, [0, 1.22, 0.5], [0, 0, 0], [0.86, 1.05, 1]);
    b.add(cil(0.315, 0.315, 0.62, 16), manta, [0, 1.22, -0.02], [Math.PI / 2, 0, 0], [0.9, 1, 1.07]);
    b.add(caja(0.34, 0.09, 0.46), CUERO, [0, 1.56, -0.02]);
    b.add(caja(0.32, 0.17, 0.06), CUERO, [0, 1.63, -0.26]);
    b.add(caja(0.18, 0.15, 0.06), CUERO, [0, 1.62, 0.2]);
    this.tronco.add(b.malla(mat));
    this.cuello.position.set(0, 1.35, 0.6);
    const c = new Molde();
    c.add(cil(0.115, 0.21, 0.75, 12), color, [0, 0.27, 0.18], [0.62, 0, 0], [0.75, 1, 1.15]);
    c.add(new THREE.CapsuleGeometry(0.11, 0.34, 4, 12), color, [0, 0.52, 0.56], [2.05, 0, 0], [0.82, 1, 1.05]);
    c.add(esf(0.092), 0x3a2a20, [0, 0.4, 0.78], [0, 0, 0], [0.9, 0.9, 1]);
    for (const s of [-1, 1]) {
      c.add(new THREE.ConeGeometry(0.035, 0.13, 6), color, [s * 0.06, 0.73, 0.39], [-0.15, 0, -s * 0.15]);
      c.add(esf(0.02, 8), 0x0d0907, [s * 0.088, 0.56, 0.52]);
    }
    for (let i = 0; i < 7; i++) c.add(caja(0.045, 0.2, 0.13), crin, [0, 0.12 + i * 0.09, -0.04 + i * 0.062], [0.62, 0, 0]);
    c.add(new THREE.TorusGeometry(0.1, 0.012, 5, 14), CUERO, [0, 0.45, 0.68], [0.45, 0, 0]);
    this.cuello.add(c.malla(mat));
    this.tronco.add(this.cuello);
    const q = new Molde();
    q.add(new THREE.CapsuleGeometry(0.065, 0.6, 4, 8), crin, [0, -0.36, -0.06], [0.12, 0, 0]);
    this.cola = q.malla(mat);
    this.cola.position.set(0, 1.42, -0.78);
    this.tronco.add(this.cola);
    for (const [x, z] of [[-0.15, 0.5], [0.15, 0.5], [-0.16, -0.55], [0.16, -0.55]]) {
      const g = new THREE.Group();
      g.position.set(x, 1.05, z);
      const p = new Molde();
      p.add(new THREE.CapsuleGeometry(0.085, 0.36, 4, 10), color, [0, -0.2, 0]);
      p.add(cil(0.055, 0.045, 0.48, 10), color, [0, -0.68, 0]);
      p.add(cil(0.055, 0.075, 0.12, 10), 0x1c1613, [0, -0.98, 0.01]);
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
