/* Escenario del juego: la reconstrucción del castillo (copia fija del .glb del visor 3D: las posiciones
 * del juego están puestas a mano sobre ella), con colisiones
 * calculadas sobre su geometría real, más el mobiliario, la luz y las puertas que se atrancan.
 *
 * Marco «plano»: el del guion de Blender (modelo-3d/castillo_cea_v2.py), con la torre derecha.
 * T(x, y, z) lo pasa a coordenadas de la escena (glTF: Y arriba, −Z norte). */
import * as THREE from 'three';
// @ts-ignore
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// @ts-ignore
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
// @ts-ignore
import { Octree } from 'three/examples/jsm/math/Octree.js';
// @ts-ignore
import { Capsule } from 'three/examples/jsm/math/Capsule.js';
// @ts-ignore
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const GIRO = (-73 * Math.PI) / 180;
const C = Math.cos(GIRO);
const S = Math.sin(GIRO);

export const T = (x: number, y: number, z = 0) => new THREE.Vector3(C * x - S * y, z, -(S * x + C * y));
export const aPlano = (p: { x: number; z: number }) => ({ x: C * p.x - S * p.z, y: -S * p.x - C * p.z });
/** Rumbo en la escena de una dirección del plano. */
export const rumbo = (dx: number, dy: number) => {
  const v = T(dx, dy);
  return Math.atan2(v.x, v.z);
};

export type Tope = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; activo: boolean; malla?: THREE.Object3D };

const RADIO = 0.2;
export const DE_PIE = 1.62;
export const AGACHADO = 1.08;
const PASO = 0.75; // altura a partir de la cual un obstáculo frena (los peldaños del muro son muy empinados)
const ESCALON = 0.62;
const SALTO = 0.25; // lo que un salto añade a ESCALON: se sube a un banco o a un barril, no a un muro
const CAIDA = 1.3; // desnivel que nadie baja andando ni saltando: los bordes hacen de barandilla
const LIMITE = 60; // radio de la zona por la que se anda, alrededor del patio
const VISTA = 1.05; // desde dónde se busca el suelo: por encima de mesas y pretiles, para no colarse debajo
const FIGURAS = /^(Soldado|Guardia|Tirador|Vigia|Artillero|Empujador)/;
const SIN_CHOQUE = /^(Arboleda|Bandera|Gallardete|Rio|Garrucha|Camino|Cadenas|Pozo_soga|Pozo_agua|Hoguera|Puerta_|Paja|Recercos|Reja)/;
const PUERTA_MURO = /^Puerta_exterior(_almenas)?$/;

/**
 * Reparte los triángulos en el octree como `Octree.build()`, pero con hojas más gordas y menos niveles:
 * los de fábrica (8 y 16) no se pueden cambiar en los hijos y gastan cientos de megas en el móvil.
 */
function repartir(o: any, nivel: number) {
  if (o.triangles.length <= 20 || nivel > 9) return;
  const medio = o.box.max.clone().sub(o.box.min).multiplyScalar(0.5);
  for (let i = 0; i < 8; i++) {
    const min = o.box.min.clone().add(new THREE.Vector3(i >> 2, (i >> 1) & 1, i & 1).multiply(medio));
    const h: any = new Octree(new THREE.Box3(min, min.clone().add(medio)));
    for (const t of o.triangles) if (h.box.intersectsTriangle(t)) h.triangles.push(t);
    if (!h.triangles.length) continue;
    repartir(h, nivel + 1);
    o.subTrees.push(h);
  }
  o.triangles = [];
}

export class Mundo {
  escena = new THREE.Scene();
  topes: Tope[] = [];
  tapas: { x0: number; x1: number; y0: number; y1: number; z: number }[] = [];
  puertaAlarma: Tope[] = [];
  reja!: THREE.Group;
  sogaMazmorra!: THREE.Mesh;
  cadenas!: THREE.Group;
  sol!: THREE.DirectionalLight;
  private cielo!: THREE.HemisphereLight;
  private luces: THREE.PointLight[] = [];
  private antorchas: { p: THREE.Vector3; llama: THREE.Mesh; fuerza: number }[] = [];
  private hoguera: THREE.Mesh[] = [];
  octree = new Octree();
  private rayo = new THREE.Ray();
  private capsula = new Capsule(new THREE.Vector3(), new THREE.Vector3(), RADIO);
  private aux = new THREE.Vector3();
  dentro = 0;
  alto = DE_PIE; // altura del jugador, de pie o agachado
  private t = 0;

  async cargar(alAvanzar: (p: number) => void) {
    const draco = new DRACOLoader();
    draco.setDecoderPath('/modelo3d/draco/');
    const cargador = new GLTFLoader();
    cargador.setDRACOLoader(draco);
    const gltf: any = await cargador.loadAsync('/modelo3d/castillo-cea-juego.glb', (e: ProgressEvent) =>
      alAvanzar(Math.min(0.9, e.loaded / (e.total || 870000)) * 0.8),
    );
    draco.dispose();
    alAvanzar(0.85);
    await new Promise((r) => setTimeout(r, 30));
    this.montar(gltf.scene);
    this.amueblar();
    this.iluminar();
    this.octree.calcBox();
    repartir(this.octree, 0);
    this.asentar();
    alAvanzar(1);
  }

  private montar(raiz: THREE.Object3D) {
    raiz.updateMatrixWorld(true);
    const grupos = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; choque: boolean }>();
    raiz.traverse((o: any) => {
      if (!o.isMesh) return;
      const n = o.name + ' ' + (o.parent?.name ?? '');
      if (FIGURAS.test(o.name) || FIGURAS.test(o.parent?.name ?? '')) return;
      const nombre: string = /^(P\d|[A-Z])/.test(o.name) ? o.name : n;
      const padre: string = o.parent?.name ?? '';
      const choca = PUERTA_MURO.test(nombre) || !(SIN_CHOQUE.test(nombre) || SIN_CHOQUE.test(padre));
      const g: THREE.BufferGeometry = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (choca) this.solido(g, nombre.startsWith('Cerro'));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      const clave = `${o.material.name}|${Object.keys(g.attributes).sort()}|${!!g.index}|${o.material.uuid}`;
      if (!grupos.has(clave)) grupos.set(clave, { mat: o.material, geos: [], choque: choca });
      grupos.get(clave)!.geos.push(g);
    });
    for (const { mat, geos } of grupos.values()) {
      const g = geos.length > 1 ? mergeGeometries(geos) : geos[0];
      if (!g) continue;
      const m = new THREE.Mesh(g, mat);
      const suelo = /Terreno|Camino|R[ií]o/.test(mat.name);
      m.castShadow = !suelo;
      m.receiveShadow = true;
      const sm = mat as THREE.MeshStandardMaterial;
      for (const t of [sm.map, sm.normalMap]) if (t) t.anisotropy = 4;
      if (mat.name === 'Terreno') this.hierba(sm);
      this.escena.add(m);
    }
  }

  /** Da al cerro manchas de hierba verde y seca, y grano de cerca, sin texturas que descargar. */
  private hierba(mat: THREE.MeshStandardMaterial) {
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSitio;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSitio = position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vSitio;
          float hz(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x*7.); }
          float rz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(hz(i),hz(i+vec2(1,0)),f.x), mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec2 q = vSitio.xz; float g = rz(q*.09)*.55 + rz(q*.37)*.3 + rz(q*1.7)*.15;
            vec3 verde = vec3(.19,.235,.075), seca = vec3(.44,.37,.17);
            vec3 pasto = mix(verde, seca, smoothstep(.3,.68,g));
            float brizna = rz(q*vec2(17.,23.))*.5 + rz(q*vec2(51.,43.))*.5;
            float cerca = 1. - smoothstep(12., 45., length(vViewPosition));
            diffuseColor.rgb = mix(diffuseColor.rgb, pasto, .74) * (1. + (brizna-.5)*.75*cerca); }`);
    };
    mat.needsUpdate = true;
  }

  /** Añade los triángulos de una geometría (ya en coordenadas de la escena) a las colisiones. */
  private solido(g: THREE.BufferGeometry, recorta = false) {
    const p = g.attributes.position;
    const ix = g.index;
    const n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p as any, ix ? ix.getX(i + k) : i + k));
      if (recorta && v.every((q) => Math.hypot(q.x - 35, q.z) > 85)) continue;
      let t = new THREE.Triangle(v[0], v[1], v[2]);
      if (t.getArea() < 1e-7) continue;
      // La malla del cerro viene con las caras del revés y el rayo que busca el suelo no las vería
      if (recorta && t.getNormal(this.aux).y < 0) t = new THREE.Triangle(v[0], v[2], v[1]);
      this.octree.addTriangle(t);
    }
  }

  /** Caja alineada con la torre, en el marco plano. */
  private caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, choca = false) {
    const g = new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0);
    const m = new THREE.Mesh(g, mat);
    m.position.copy(T((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    m.rotation.y = GIRO;
    m.castShadow = m.receiveShadow = true;
    m.updateMatrixWorld(true);
    if (choca) this.solido(g.clone().applyMatrix4(m.matrixWorld));
    this.escena.add(m);
    return m;
  }

  private amueblar() {
    const madera = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.85 });
    const vieja = new THREE.MeshStandardMaterial({ color: 0x4d3620, roughness: 0.9 });
    const hierro = new THREE.MeshStandardMaterial({ color: 0x23252a, roughness: 0.45, metalness: 0.7 });
    const soga = new THREE.MeshStandardMaterial({ color: 0xa88b5a, roughness: 1 });
    const paja = new THREE.MeshStandardMaterial({ color: 0xb8974a, roughness: 1 });
    const tela = new THREE.MeshStandardMaterial({ color: 0x7a1f26, roughness: 0.95, side: THREE.DoubleSide });

    // Escalera del sótano a la estancia (dentro del muro): canto claro en cada peldaño y luz a media
    // bajada, para que desde arriba se vea que baja (en el modelo es un túnel de ladrillo a oscuras)
    const canto = new THREE.MeshStandardMaterial({ color: 0xcfc2a4, roughness: 0.8 });
    const n01 = 18;
    for (let i = 0; i < n01; i++) {
      const x = 6.85 - i * 0.29;
      const z = ((i + 1) * 3.2) / n01;
      this.caja(x - 0.07, x + 0.005, -4.52, -3.68, z - 0.035, z + 0.006, canto);
    }

    // Escalera de madera de la estancia superior a la azotea
    const n = 15;
    const r = 4.1 / n;
    for (let i = 0; i < n; i++) {
      const y = -1.9 + i * 0.21;
      this.caja(-3.98, -3.12, y, y + 0.24, 11.4 + (i + 1) * r - 0.07, 11.4 + (i + 1) * r, madera, true);
    }
    this.caja(-3.98, -3.12, 1.22, 1.68, 15.42, 15.5, madera, true);
    for (const x of [-4.03, -3.07]) {
      const g = new THREE.BoxGeometry(0.08, 0.26, Math.hypot(3.15, 4.1));
      const m = new THREE.Mesh(g, madera);
      m.position.copy(T(x, -1.9 + 1.575, 11.4 + 2.0));
      m.rotation.set(0, GIRO, 0);
      m.rotateX(Math.atan2(4.1, 3.15));
      m.castShadow = true;
      this.escena.add(m);
    }

    // Barandillas: no dejan caerse de la escalera ni meterse debajo
    for (const [x0, x1, y0, y1, z1] of [[-4.12, -4.06, -1.5, 1.6, 15.3], [-3.04, -2.98, -1.5, 1.6, 15.3], [-4.1, -3, 1.72, 1.78, 14.5]])
      this.topes.push({ x0, x1, y0, y1, z0: 11.4, z1, activo: true });

    // Estancia principal: mesa de la guardia, bancos, barriles y pendones
    this.caja(-1.2, 1.1, 0.35, 1.2, 3.92, 4.0, madera, true);
    for (const x of [-1.05, 0.85]) this.caja(x, x + 0.1, 0.45, 1.1, 3.2, 3.92, vieja, true);
    for (const y of [-0.15, 1.4]) this.caja(-1.1, 1.0, y, y + 0.28, 3.2, 3.64, vieja, true);
    for (const [x, y, z] of [[4.9, 2.4, 3.2], [4.1, 2.55, 3.2], [-4.6, -2.5, 3.2], [2.8, 2.45, 0], [2.0, 2.5, 0], [-5.4, 2.3, 0], [4.6, -2.4, 11.4]]) {
      const g = new THREE.CylinderGeometry(0.3, 0.3, 0.85, 14);
      const m = new THREE.Mesh(g, madera);
      m.position.copy(T(x, y, z + 0.425));
      m.castShadow = m.receiveShadow = true;
      m.updateMatrixWorld();
      this.solido(g.clone().applyMatrix4(m.matrixWorld));
      this.escena.add(m);
      for (const h of [-0.25, 0.25]) {
        const a = new THREE.Mesh(new THREE.CylinderGeometry(0.308, 0.308, 0.05, 14), hierro);
        a.position.copy(m.position).y += h;
        this.escena.add(a);
      }
    }
    for (const x of [-3.4, 3.4]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6), tela);
      m.position.copy(T(x, 2.96, 6.9));
      m.rotation.y = GIRO;
      this.escena.add(m);
    }
    this.caja(-5.6, -3.7, 1.7, 2.6, 11.4, 11.85, vieja, true); // camastro de la estancia superior
    this.caja(-5.55, -3.75, 1.75, 2.55, 11.85, 11.97, paja);

    // Mazmorra: jergón, cadenas del rey, reja de la trampilla y la soga
    this.caja(-10.5, -9.6, 2.1, 3.3, 0.01, 0.12, paja);
    this.cadenas = new THREE.Group();
    for (const y of [2.35, 3.05]) {
      const a = T(-9.6, y, 1.25);
      const b = T(-10.15, 2.7 + (y - 2.7) * 0.6, 0.75);
      for (let i = 0; i <= 9; i++) {
        const k = i / 9;
        const e = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.011, 5, 10), hierro);
        e.position.lerpVectors(a, b, k).y -= Math.sin(k * Math.PI) * 0.12;
        e.rotation.set(0, i * 1.57, 0.6);
        this.cadenas.add(e);
      }
    }
    this.escena.add(this.cadenas);
    this.reja = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const u = -0.33 + i * 0.132;
      for (const g of [new THREE.BoxGeometry(0.035, 0.04, 0.8), new THREE.BoxGeometry(0.8, 0.03, 0.035)]) {
        const m = new THREE.Mesh(g, hierro);
        if ((g.parameters as any).depth > 0.5) m.position.set(u + 0.4, 0, 0);
        else m.position.set(0.4, 0.02, u);
        m.castShadow = true;
        this.reja.add(m);
      }
    }
    this.reja.position.copy(T(-11.8, 3.85, 3.24));
    this.reja.rotation.y = GIRO;
    this.escena.add(this.reja);
    this.sogaMazmorra = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 4.6, 7), soga);
    this.sogaMazmorra.position.copy(T(-11.4, 3.85, 2.5));
    this.sogaMazmorra.visible = false;
    this.escena.add(this.sogaMazmorra);

    this.topes.push({ x0: -1.2, x1: 1.1, y0: -0.15, y1: 1.68, z0: 3.2, z1: 4, activo: true }); // la mesa con sus bancos

    // Trampillas: las demás van cerradas con tablas; por la del rey se baja con la soga
    const esquinas: [number, number][] = [[-11.75, 3.5], [7.05, 7.6], [11.05, -4.2], [-7.75, -8.3]];
    esquinas.forEach(([x, y], i) => {
      for (const z of [3.2, 7.3, 11.4]) {
        this.tapas.push({ x0: x - 0.05, x1: x + 0.75, y0: y - 0.05, y1: y + 0.75, z });
        if (i > 0 || z > 4) this.caja(x - 0.04, x + 0.74, y - 0.04, y + 0.74, z, z + 0.04, vieja);
      }
    });

    // Puertas: la lateral, siempre cerrada; las dos salidas de la estancia se atrancan con la alarma
    const cerrar = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, activo: boolean) => {
      const m = this.caja(x0, x1, y0, y1, z0, z1, vieja);
      m.visible = activo;
      const t: Tope = { x0, x1, y0, y1, z0, z1, activo, malla: m };
      this.topes.push(t);
      return t;
    };
    cerrar(7.95, 8.05, 6.65, 7.85, 3.2, 5.45, true);
    this.puertaAlarma = [cerrar(0.1, 1.5, -4.85, -4.7, 3.2, 5.7, false), cerrar(1.52, 1.64, -4.6, -3.6, 3.2, 5.5, false)];
    for (const t of this.puertaAlarma) {
      const ancha = t.x1 - t.x0 > 1;
      for (const z of [0.7, 1.6]) {
        const m = ancha
          ? this.caja(t.x0, t.x1, t.y1, t.y1 + 0.09, 3.2 + z, 3.36 + z, hierro)
          : this.caja(t.x0 - 0.09, t.x0, t.y0, t.y1, 3.2 + z, 3.36 + z, hierro);
        m.visible = false;
        t.malla!.userData[z] = m;
      }
    }

    // Antorchas en las paredes
    const antorcha = (x: number, y: number, z: number, nx: number, ny: number, fuerza = 6) => {
      const p = T(x + nx * 0.2, y + ny * 0.2, z);
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.022, 0.5, 8), vieja);
      palo.position.copy(p).y -= 0.25;
      const llama = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xffa53a, fog: false, toneMapped: false }));
      llama.position.copy(p).y += 0.12;
      this.escena.add(palo, llama);
      this.antorchas.push({ p: llama.position.clone().add(T(nx * 0.4, ny * 0.4)), llama, fuerza });
    };
    for (const x of [-2.2, 2.6]) {
      antorcha(x, -3, 5.4, 0, 1);
      antorcha(x, 3, 5.4, 0, -1);
      antorcha(x, 3, 13.2, 0, -1);
      antorcha(x, -3, 13.2, 0, 1);
      antorcha(x, -3, 1.7, 0, 1);
    }
    antorcha(-9.55, 4.0, 1.6, -1, 0, 1.6); // en las cámaras pequeñas, menos luz
    antorcha(4.3, -3.65, 3.1, 0, -1, 3.2); // a media escalera del sótano
    antorcha(7.75, -2.6, 1.7, -1, 0, 2.6); // al pie, en el pasillo del muro este
    antorcha(-10.2, 2, 5.1, 0, 1, 1.4);
    // Hoguera del patio (se asienta en el terreno en asentar(), cuando ya hay colisiones)
    const y0 = 0;
    for (const [dx, dz, h] of [[0, 0, 0.75], [0.16, 0.1, 0.5], [-0.15, 0.06, 0.55]]) {
      const l = new THREE.Mesh(new THREE.ConeGeometry(0.17, h, 8), new THREE.MeshBasicMaterial({ color: 0xff8f30, fog: false, toneMapped: false }));
      l.position.set(35.22 + dx, y0 + 0.2 + h / 2, -8.6 + dz);
      this.escena.add(l);
      this.hoguera.push(l);
      this.antorchas.push({ p: new THREE.Vector3(35.22, y0 + 1.1, -8.6), llama: l, fuerza: 6 });
    }
  }

  /** El recinto sigue el relieve real (MDT05 del IGN): el patio baja unos metros hacia la puerta. */
  private asentar() {
    const y = this.suelo(35.22, -8.6, 8) ?? 0;
    for (const l of this.hoguera) l.position.y += y;
    for (const a of this.antorchas) if (this.hoguera.includes(a.llama)) a.p.y += y;
  }

  private iluminar() {
    const horizonte = new THREE.Color(0xe9a873);
    this.escena.fog = new THREE.Fog(horizonte, 70, 330);
    this.cielo = new THREE.HemisphereLight(0xb9c3e6, 0x7d6248, 1.5);
    this.sol = new THREE.DirectionalLight(0xffd0a0, 3.4);
    this.sol.castShadow = true;
    const c = this.sol.shadow.camera;
    c.left = c.bottom = -26;
    c.right = c.top = 26;
    c.near = 1;
    c.far = 160;
    this.sol.shadow.bias = -0.0006;
    this.sol.shadow.normalBias = 0.04;
    this.escena.add(this.cielo, this.sol, this.sol.target);
    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight(i ? 0xffa65c : 0xffc898, 0, i ? 12 : 9, 1.3);
      this.luces.push(l);
      this.escena.add(l);
    }
    const cupula = new THREE.Mesh(
      new THREE.SphereGeometry(480, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { s: { value: new THREE.Vector3(-0.62, 0.3, 0.42).normalize() } },
        vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `varying vec3 d; uniform vec3 s;
          float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5); }
          float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
          void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
            vec3 c = mix(vec3(.93,.60,.38), vec3(.66,.47,.49), smoothstep(0.,.22,y));
            c = mix(c, vec3(.20,.25,.43), smoothstep(.12,.75,y));
            float a = max(dot(v, s), 0.);
            c += vec3(1.,.55,.22)*pow(a,7.)*.4 + vec3(1.,.8,.5)*pow(a,500.)*2.;
            vec2 q = v.xz/(y+.13)*1.3; float f = n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15;
            c = mix(c, vec3(1.,.70,.52), smoothstep(.52,.85,f)*.5*smoothstep(.02,.2,y));
            c += (h(gl_FragCoord.xy*.013)-.5)/90.;
            gl_FragColor = vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    cupula.name = 'cielo';
    this.escena.add(cupula);
    const vega = new THREE.Mesh(new THREE.CircleGeometry(470, 48), new THREE.MeshStandardMaterial({ color: 0x6d7244, roughness: 1 }));
    vega.rotation.x = -Math.PI / 2;
    vega.position.y = -23.2;
    this.escena.add(vega);
  }

  enTorre(p: THREE.Vector3) {
    const q = aPlano(p);
    const cuerpo = Math.abs(q.x) < 8.7 && Math.abs(q.y) < 5.25;
    const torres =
      (q.x > -12.8 && q.x < -8.6 && q.y > 1 && q.y < 5.25) || (q.x < 12.8 && q.x > 8.6 && q.y < -1 && q.y > -5.25) ||
      (q.x > 4.5 && q.x < 8.7 && q.y > 5 && q.y < 9.35) || (q.x < -4.5 && q.x > -8.7 && q.y < -5 && q.y > -9.35);
    return cuerpo || torres;
  }

  ambiente(dt: number, p: THREE.Vector3, camara: THREE.Vector3, mira?: THREE.Vector3) {
    this.t += dt;
    let en = this.enTorre(p) && p.y < 15 ? 1 : 0;
    // En el umbral de una puerta, mirando hacia fuera, se ve el exterior con su luz (y no en penumbra)
    if (en && mira) {
      const q = aPlano(p);
      const m = aPlano(mira);
      const h = Math.hypot(m.x, m.y) || 1;
      if (q.x > -0.9 && q.x < 2.5 && q.y < -2.0 && p.y > 2.6 && p.y < 6) en = 1 - 0.85 * Math.max(0, -m.y / h) * Math.min(1, (-2.0 - q.y) / 1.4);
      else if (q.x > -2.1 && q.x < 0.9 && q.y > 2.0 && p.y < 2.2) en = 1 - 0.85 * Math.max(0, m.y / h) * Math.min(1, (q.y - 2.0) / 1.4);
    }
    this.dentro += (en - this.dentro) * Math.min(1, dt * 3);
    const d = this.dentro;
    this.cielo.intensity = 1.5 - 0.95 * d;
    this.sol.intensity = 3.4 - 2.4 * d;
    this.sol.position.set(p.x - 62, p.y + 48, p.z + 42);
    this.sol.target.position.copy(p);
    const parpadeo = (i: number) => 1 + Math.sin(this.t * 11 + i * 2) * 0.07 + Math.sin(this.t * 23 + i) * 0.05;
    this.luces[0].position.set(p.x, p.y + 2, p.z);
    this.luces[0].intensity = 3.4 * d * parpadeo(0);
    const cerca = this.antorchas.map((a) => ({ a, d: a.p.distanceToSquared(p) })).sort((x, y) => x.d - y.d);
    for (let i = 1; i < 3; i++) {
      const c = cerca[i - 1];
      this.luces[i].position.copy(c.a.p);
      this.luces[i].intensity = c.d < 400 ? c.a.fuerza * parpadeo(i) : 0;
    }
    this.antorchas.forEach((a, i) => a.llama.scale.set(parpadeo(i), parpadeo(i * 3) * 1.05, parpadeo(i + 1)));
    this.escena.getObjectByName('cielo')!.position.copy(camara);
  }

  /** Altura del suelo bajo un punto, o null si no hay. */
  suelo(x: number, z: number, y: number): number | null {
    this.rayo.origin.set(x, y + VISTA, z);
    this.rayo.direction.set(0, -1, 0);
    const r = this.octree.rayIntersect(this.rayo);
    let h: number | null = r ? r.position.y : null;
    const q = aPlano({ x, z });
    for (const t of this.tapas)
      if (q.x > t.x0 && q.x < t.x1 && q.y > t.y0 && q.y < t.y1 && t.z < y + VISTA && (h === null || t.z > h)) h = t.z;
    return h;
  }

  /** Altura libre sobre los pies (como mucho, 2,5 m). */
  techo(p: THREE.Vector3) {
    let h = 2.5;
    for (const [x, z] of [[0, 0], [0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]]) {
      this.rayo.origin.set(p.x + x, p.y + 0.8, p.z + z);
      this.rayo.direction.set(0, 1, 0);
      const r = this.octree.rayIntersect(this.rayo);
      if (r) h = Math.min(h, r.distance + 0.8);
    }
    return h;
  }

  /** Distancia libre desde a hacia b (como mucho, la que hay entre los dos). */
  libre(a: THREE.Vector3, b: THREE.Vector3): number {
    const d = b.clone().sub(a);
    const L = d.length();
    if (L < 1e-4) return 0;
    this.rayo.origin.copy(a);
    this.rayo.direction.copy(d.divideScalar(L));
    const r = this.octree.rayIntersect(this.rayo);
    return r ? Math.min(L, r.distance) : L;
  }

  /**
   * Mueve un personaje en horizontal con choques. Devuelve si se ha movido.
   * `base` es la altura del último suelo que pisó el jugador: con ella, un salto no sirve para pasar
   * por encima de los muros ni para tirarse por un borde.
   */
  mover(p: THREE.Vector3, dx: number, dz: number, cauto = false, base?: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15));
    let bien = true;
    for (let i = 0; i < n; i++) {
      const x = dx / n;
      const z = dz / n;
      if (this.pasito(p, x, z, cauto, base)) continue;
      // Frenado por un obstáculo bajo: resbala a lo largo de los ejes de la torre
      const a = x * C - z * S;
      const b = x * S + z * C;
      if (this.pasito(p, a * C, -a * S, cauto, base) && Math.abs(a) > 1e-3) continue;
      if (this.pasito(p, b * S, b * C, cauto, base) && Math.abs(b) > 1e-3) continue;
      // Y si no, se desvía lo justo para seguir a lo largo del obstáculo
      bien = [0.45, -0.45, 0.9, -0.9, 1.3, -1.3].some((g) => {
        const c = Math.cos(g);
        const q = Math.sin(g);
        return this.pasito(p, (x * c - z * q) * c, (x * q + z * c) * c, cauto, base);
      });
    }
    return bien;
  }

  private pasito(p: THREE.Vector3, dx: number, dz: number, cauto: boolean, base?: number) {
    const x0 = p.x;
    const z0 = p.z;
    const pies = base === undefined ? p.y : Math.min(p.y, base + SALTO);
    p.x += dx;
    p.z += dz;
    const c = this.capsula;
    for (let i = 0; i < 3; i++) {
      c.start.set(p.x, pies + PASO + RADIO, p.z);
      c.end.set(p.x, Math.max(pies + PASO + RADIO, p.y + (base === undefined ? DE_PIE : this.alto) - RADIO), p.z);
      const r = this.octree.capsuleIntersect(c);
      if (!r || r.depth < 1e-4) break;
      if (Math.abs(r.normal.y) > 0.85) break;
      p.x += r.normal.x * r.depth;
      p.z += r.normal.z * r.depth;
    }
    // Puertas cerradas y borde de la azotea, en el marco de la torre
    const q = aPlano(p);
    let toca = false;
    for (const t of this.topes) {
      if (!t.activo || p.y > t.z1 || p.y + 1.6 < t.z0) continue;
      const nx = Math.max(t.x0, Math.min(t.x1, q.x));
      const ny = Math.max(t.y0, Math.min(t.y1, q.y));
      const ex = q.x - nx;
      const ey = q.y - ny;
      const d = Math.hypot(ex, ey);
      if (d < RADIO) {
        toca = true;
        if (d > 1e-4) {
          q.x = nx + (ex / d) * RADIO;
          q.y = ny + (ey / d) * RADIO;
        } else return this.volver(p, x0, z0);
      }
    }
    if (p.y > 15.2 && !this.enAzotea(q)) {
      const a = aPlano({ x: x0, z: z0 });
      if (this.enAzotea({ x: q.x, y: a.y })) q.y = a.y;
      else if (this.enAzotea({ x: a.x, y: q.y })) q.x = a.x;
      else return this.volver(p, x0, z0);
      toca = true;
    }
    if (toca) {
      const v = T(q.x, q.y);
      p.x = v.x;
      p.z = v.z;
    }
    const g = this.suelo(p.x, p.z, p.y);
    if (g === null || g > pies + ESCALON || (cauto && g < p.y - 0.9)) return this.volver(p, x0, z0);
    if (base !== undefined && (Math.hypot(p.x - 32, p.z) > LIMITE || g < base - CAIDA || this.despenadero(p, x0, z0, g))) return this.volver(p, x0, z0);
    if (g > p.y) p.y = g; // los pies suben con cada peldaño, o el cuerpo tropieza con el siguiente
    return true;
  }

  /** Fuera de la torre: ¿el terreno se despeña un paso más allá? (foso y cortados del cerro) */
  private despenadero(p: THREE.Vector3, x0: number, z0: number, g: number) {
    if (Math.hypot(p.x, p.z) < 15) return false;
    const dx = p.x - x0;
    const dz = p.z - z0;
    const d = Math.hypot(dx, dz);
    if (d < 1e-5) return false;
    const h = this.suelo(p.x + (dx / d) * 0.45, p.z + (dz / d) * 0.45, g);
    return h !== null && h < g - 0.4;
  }

  private volver(p: THREE.Vector3, x: number, z: number) {
    p.x = x;
    p.z = z;
    return false;
  }

  private enAzotea({ x, y }: { x: number; y: number }) {
    const m = 1.02;
    return (
      (Math.abs(x) < 8.65 - m && Math.abs(y) < 5.2 - m) ||
      (x > -12.75 + m && x < -6 && y > 1.1 + m && y < 5.2 - m) || (x < 12.75 - m && x > 6 && y < -1.1 - m && y > -5.2 + m) ||
      (x > 4.55 + m && x < 8.65 - m && y > 3 && y < 9.3 - m) || (x < -4.55 - m && x > -8.65 + m && y < -3 && y > -9.3 + m)
    );
  }

  atrancar(si: boolean) {
    for (const t of this.puertaAlarma) {
      t.activo = si;
      t.malla!.visible = si;
      for (const m of Object.values(t.malla!.userData)) (m as THREE.Object3D).visible = si;
    }
  }

  destruir() {
    this.escena.traverse((o: any) => {
      o.geometry?.dispose();
      for (const m of o.material ? [o.material].flat() : []) {
        for (const t of [m.map, m.normalMap]) t?.dispose();
        m.dispose();
      }
    });
  }
}
