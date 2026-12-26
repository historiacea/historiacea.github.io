/* Motor de «El rey cautivo»: bucle, cámara, combate, personajes que siguen al jugador y misiones.
 * No sabe nada de React: avisa a la interfaz con `ui.set(...)`. */
import * as THREE from 'three';
import { AGACHADO, DE_PIE, Mundo, T, aPlano, rumbo } from './mundo';
import { CON_PUNTO, LUGARES, PARADAS, PUNTOS_PASEO, SAETERA, lugarEn, type PuntoPaseo } from './lugares';
import { Figura, Caballo, reflejo, type Aspecto, type Pose } from './personajes';
import { Sonido } from './sonido';
import { DIALOGOS, OBJETIVOS, VOCES, type Linea } from './guion';

export type EstadoUi = {
  fase: 'cargando' | 'portada' | 'jugando' | 'caido' | 'fin' | 'error';
  progreso: number;
  vida: number;
  objetivo: string;
  accion: string | null;
  dialogo: Linea | null;
  voz: { quien: string; texto: string; n: number } | null;
  jefe: number | null;
  pausa: boolean;
  negro: boolean;
  descenso: boolean;
  cine: boolean;
  lugar: { titulo: string; texto: string; n: number } | null; // cartel del paseo
  punto: { id: string; n: string; titulo: string; texto: string } | null; // ficha de un punto del paseo
  vistos: number; // puntos del paseo ya visitados
  agachado: boolean;
  ojos: boolean; // vista en primera persona
};

export type Ui = { set: (p: Partial<EstadoUi>) => void; marcador: () => HTMLElement | null };

type EstadoEnemigo = 'quieto' | 'persigue' | 'prepara' | 'golpea' | 'recupera' | 'aturdido' | 'muerto';

type Enemigo = {
  fig: Figura; p: THREE.Vector3; casa: THREE.Vector3; giroCasa: number; giro: number; vida: number; max: number;
  estado: EstadoEnemigo; t: number; vel: number; jefe: boolean; grupo: string; herido: number; golpe: number;
  dano: number; ve: boolean; libre: boolean; tVista: number; activo: boolean;
};

type Vecino = { id: string; fig: Figura; p: THREE.Vector3; giro: number; giro0: number };
type Punto = { p: THREE.Vector3; r?: number };
type Interaccion = { p: THREE.Vector3; r: number; texto: string; hacer: () => void };

const ALTURA_OJOS = 1.62;
const VIDA = 100;

const FORTUN: Aspecto = { ropa: 0x9c1f27, capa: 0x7a141c, ribete: 0xd9a62e, calzas: 0x3b2f27, tocado: 'casco', cota: true, espada: true, escudo: 0xa3222b, barba: true, pelo: 0x4a2c18 };
const SOLDADO: Aspecto = { ropa: 0x5d3f86, ropa2: 0xd8ccb2, calzas: 0x4a4038, tocado: 'casco', cota: true, espada: true, escudo: 0x5d3f86, escudo2: 0xe4d9c0, barba: true, pelo: 0x2b1b10 };
const CARCELERO: Aspecto = { ropa: 0x5f4e34, ribete: 0x2f2418, calzas: 0x2f2a26, tocado: 'pelo', barba: true, espada: true, pelo: 0x22150c, piel: 0xbb835c, delantal: 0x3f2a1b, escala: 1.07 };
const ALCAIDE: Aspecto = { ropa: 0x23202c, ribete: 0xd9a62e, capa: 0x4b2d6e, calzas: 0x26232a, tocado: 'casco', cota: true, espada: true, escudo: 0x231f2c, barba: true, pelo: 0x17100b, escala: 1.14 };
const GARCIA: Aspecto = { ropa: 0x2a5096, ribete: 0xd9a62e, calzas: 0x3b3330, tocado: 'corona', barba: true, pelo: 0x5a3820 };
const FERNANDO: Aspecto = { ropa: 0x641f63, ribete: 0xd9a62e, capa: 0x7a1f5c, tocado: 'corona', armino: true, barba: true, pelo: 0x9a948b, piel: 0xcf9e7c, largo: true };
const MUNIA: Aspecto = { ropa: 0x8a5b3a, ribete: 0x5a3320, tocado: 'velo', largo: true, pelo: 0x5a3820, piel: 0xdba67f, delantal: 0xcdbf9f };
const VELA: Aspecto = { ropa: 0x2c2622, tocado: 'tonsura', largo: true, pelo: 0x85796d, piel: 0xcf9a76, barba: true };
const MOZO: Aspecto = { ropa: 0x7f8a4e, ribete: 0x4c5230, calzas: 0x6b5138, tocado: 'pelo', pelo: 0x9a6430, piel: 0xdca47a };
const NAVARRO: Aspecto = { ropa: 0x8f1d24, ribete: 0xd9a62e, capa: 0x4a3a2c, tocado: 'casco', cota: true, barba: true };

const VIAJERO: Aspecto = { ropa: 0x3f6b5c, ribete: 0xc9b27a, capa: 0x5b4630, calzas: 0x4a3c30, tocado: 'pelo', pelo: 0x5a3820 };

const difGiro = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const enSuelo = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z);

export class Juego {
  mundo = new Mundo();
  sonido = new Sonido();
  entrada = { x: 0, y: 0, escudo: false, corre: false, gira: 0 };
  hecho = { aldeana: false, puerta: false, soga: false, llave: false, abajo: false, libre: false, arriba: false, alcaide: false, tierra: false };
  p = enSuelo(60.4, 9.8);
  giro = 0;
  camGiro = 2.4;
  camInc = 0.2;
  enemigos: Enemigo[] = [];
  modo: 'libre' | 'dialogo' | 'guion' | 'descenso' | 'final' = 'libre';
  interaccion: Interaccion | null = null;

  private render: THREE.WebGLRenderer;
  private camara = new THREE.PerspectiveCamera(62, 1, 0.08, 1000);
  private heroe: Figura;
  private rey = { fig: null as unknown as Figura, p: T(-10.0, 2.7, 0.1), giro: rumbo(-1, 0), vel: 0, rastro: [] as THREE.Vector3[] };
  private fernando: Figura;
  private vecinos: Vecino[] = [];
  private caballos: Caballo[] = [];
  private jinetes: Figura[] = [];
  private vida = VIDA;
  private vy = 0;
  private enTierra = true;
  private base = 0; // altura del último suelo pisado
  private quiereAgacharse = false;
  private tAgachado = 0; // > 0: agachado solo, porque el techo es bajo
  private agacha = 0; // 0..1, para la postura y la cámara
  private tAtasco = 0;
  private buenas: THREE.Vector3[] = [];
  private ojos = false;
  private lugar = '';
  // Paseo: números flotantes de los puntos, cuáles se han visto, la ficha abierta y la saetera
  private marcas = new Map<string, { s: THREE.Sprite; y: number; esc: number }>();
  private vistos = new Set<string>();
  private puntoAqui = '';
  private ultimo = -1; // índice del último punto visitado: el rombo lleva al que le sigue
  private puntoCerrado = '';
  private tSalida = 0;
  private flechas: { m: THREE.Group; v: THREE.Vector3; vida: number; clavada: boolean; silbo: boolean; recorrido: number }[] = [];
  private tiro = { t: 0.5, n: 0 };
  private mira = new THREE.Vector3();
  private gente: { fig: Figura; p: THREE.Vector3; pose: Pose }[] = [];
  private alturas = new WeakMap<THREE.Vector3, number>(); // suelo bajo los puntos de las rutas
  private vel = 0;
  private ataque = -1;
  private golpeN = 0;
  private yaDio = false;
  private colaAtaque = 0;
  private herido = 0;
  private tSinDano = 0;
  private tEscudo = 0;
  private tMirada = 9;
  private camDist = 4;
  private zancada = 0;
  private yVista = 0;
  private lineas: Linea[] = [];
  private trasDialogo?: () => void;
  private oyente: THREE.Vector3 | null = null;
  private control = { p: new THREE.Vector3(), giro: 0 };
  private ruta: Punto[] = [];
  private iRuta = 0;
  private objetivo = '';
  private nVoz = 0;
  private guion: ((dt: number) => boolean) | null = null;
  private bajada = { x: -2.4, z: 16.6, fuera: 0, vFuera: 0, tPiedra: 1.6, aviso: false };
  private piedras: { m: THREE.Mesh; x: number; z: number; v: number; viva: boolean }[] = [];
  private sogas: THREE.Mesh[] = [];
  private chispas: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = [];
  private tFinal = 0;
  private antes = 0;
  private tiempo = 0;
  private cuadro = 0;
  private lentos = 0;
  private vivo = true;
  private pausado = false;
  private empezado = false;
  private v = new THREE.Vector3();

  constructor(private lienzo: HTMLCanvasElement, private ui: Ui, private movil: boolean, private explorar = false) {
    this.render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: !movil, powerPreference: 'high-performance' });
    this.render.setPixelRatio(Math.min(window.devicePixelRatio, movil ? 1.6 : 2));
    this.render.shadowMap.enabled = true;
    this.render.shadowMap.type = THREE.PCFShadowMap;
    this.render.toneMapping = THREE.ACESFilmicToneMapping;
    this.render.toneMappingExposure = 1.3;
    this.reflejar();
    reflejo.detalle = movil ? 0.7 : 1;
    this.heroe = new Figura(explorar ? VIAJERO : FORTUN);
    this.rey.fig = new Figura(GARCIA);
    this.fernando = new Figura(FERNANDO);
  }

  /** Un cielo pequeño, solo para los reflejos del metal. */
  private reflejar() {
    const e = new THREE.Scene();
    const g = new THREE.SphereGeometry(10, 24, 16);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 10;
      const sol = Math.max(0, (p.getX(i) * -0.62 + p.getY(i) * 0.3 + p.getZ(i) * 0.42) / 8.05) ** 8;
      if (y > 0) c.setRGB(0.95, 0.66, 0.46).lerp(new THREE.Color(0.36, 0.45, 0.68), Math.min(1, y * 1.6));
      else c.setRGB(0.24, 0.19, 0.13);
      col.set([c.r + sol * 4, c.g + sol * 2.8, c.b + sol * 1.6], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
    e.add(new THREE.Mesh(g, m));
    const pm = new THREE.PMREMGenerator(this.render);
    reflejo.mapa = pm.fromScene(e, 0.02).texture;
    pm.dispose();
    g.dispose();
    m.dispose();
  }

  async cargar() {
    await this.mundo.cargar((progreso) => this.ui.set({ progreso }));
    if (!this.vivo) return;
    this.mundo.sol.shadow.mapSize.setScalar(this.movil ? 1024 : 2048);
    const e = this.mundo.escena;
    e.add(this.heroe.raiz, this.rey.fig.raiz, this.fernando.raiz);
    this.fernando.raiz.visible = false;
    this.fernando.raiz.position.copy(T(6.2, 2.6, 15.5));
    this.fernando.raiz.rotation.y = rumbo(-1, -0.2);

    if (!this.explorar) this.poblar();

    const piedra = new THREE.MeshStandardMaterial({ color: 0x8b7a62, roughness: 1 });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.27), piedra);
      m.castShadow = true;
      m.visible = false;
      e.add(m);
      this.piedras.push({ m, x: 0, z: 0, v: 0, viva: false });
    }
    const soga = new THREE.MeshStandardMaterial({ color: 0xb59763, roughness: 1 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 7).translate(0, 0.5, 0).rotateX(Math.PI / 2), soga);
      m.visible = false;
      m.castShadow = true;
      e.add(m);
      this.sogas.push(m);
    }
    const ascua = new THREE.MeshBasicMaterial({ color: 0xffd58a });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), ascua);
      m.visible = false;
      e.add(m);
      this.chispas.push({ m, v: new THREE.Vector3(), t: 0 });
    }
    [[0x6b4226, 1.2, 20.6], [0x3a2a20, 3.8, 21.6], [0x9b8a76, 6.6, 20.4]].forEach(([color, x, y], i) => {
      const c = new Caballo(color, i === 2 ? 0x5d5348 : undefined);
      c.raiz.position.copy(this.apoyar(enSuelo(x, y)));
      c.raiz.rotation.y = 2.1;
      c.raiz.visible = false;
      this.caballos.push(c);
      e.add(c.raiz);
    });
    for (let i = 0; i < 2; i++) {
      const f = new Figura(NAVARRO);
      f.raiz.position.copy(this.apoyar(i ? enSuelo(8.4, 21.6) : enSuelo(0.4, 18.6)));
      f.raiz.rotation.y = i ? -2.2 : -2.6;
      f.raiz.visible = false;
      this.jinetes.push(f);
      e.add(f.raiz);
    }

    if (this.explorar) {
      this.p.copy(PARADAS[0].p());
      this.giro = this.camGiro = PARADAS[0].giro;
      this.ponerMarcas();
      this.ponerGente();
    }
    this.apoyar(this.p);
    this.yVista = this.p.y;
    this.guardar();
    this.ajustar();
    this.render.compile(e, this.camara);
    this.ui.set({ fase: 'portada' });
    this.antes = performance.now();
    this.render.setAnimationLoop(() => this.bucle());
  }

  /** Vecinos y guardias: solo en el juego, no en el paseo. */
  private poblar() {
    this.vecino('aldeana', MUNIA, enSuelo(67.6, 1.6), -2.3);
    this.vecino('monje', VELA, enSuelo(33.6, -9.9), 1.3);
    this.vecino('mozo', MOZO, enSuelo(40.2, -10.2), 0.7);

    this.enemigo(SOLDADO, enSuelo(59.6, -17.4), 0.6, 'puerta', 3);
    this.enemigo({ ...SOLDADO, barba: false }, enSuelo(57.6, -20), 0.6, 'puerta', 2);
    this.enemigo(SOLDADO, T(7.6, -7.6), rumbo(0.3, -1), 'pie', 3);
    this.enemigo(SOLDADO, T(3, -0.9, 3.2), rumbo(-0.6, -1), 'sala', 2);
    this.enemigo(CARCELERO, T(-3.6, 0, 3.2), rumbo(1, -0.5), 'sala', 4, 16);
    this.enemigo(SOLDADO, T(1.6, 0.3, 11.4), rumbo(-1, 0), 'alta', 3).activo = false;
    this.enemigo(ALCAIDE, T(2.6, 1, 15.5), rumbo(-1, 0), 'azotea', 8, 20, true).activo = false;
  }

  empezar() {
    this.sonido.iniciar();
    this.empezado = true;
    if (this.explorar) {
      this.camInc = -0.04;
      this.verOjos(true);
    } else this.giro = this.camGiro = Math.atan2(68 - this.p.x, -2 - this.p.z);
    this.ui.set({ fase: 'jugando', vida: this.vida });
  }

  /* ───────────── Entrada ───────────── */

  girar(dx: number, dy: number) {
    if (this.modo !== 'libre') return;
    this.camGiro -= dx;
    this.camInc = Math.max(this.ojos ? -1.35 : -0.45, Math.min(this.ojos ? 1.3 : 1.1, this.camInc + dy));
    this.tMirada = 0;
  }

  atacar() {
    if (this.modo === 'dialogo') return this.siguiente();
    if (this.modo === 'libre' && this.jugando && !this.explorar) this.colaAtaque = 0.4;
  }

  saltar() {
    if (!this.jugando) return;
    if (this.modo === 'dialogo') return this.siguiente();
    if (this.modo === 'descenso') {
      if (this.bajada.fuera < 0.05) {
        this.bajada.vFuera = 4.1;
        this.sonido.soga();
      }
    } else if (this.modo === 'libre' && this.enTierra) {
      if (this.quiereAgacharse) this.agacharse(false);
      if (this.mundo.techo(this.p) < 1.9) return; // bajo un techo bajo no se salta
      this.vy = 4.6;
      this.enTierra = false;
    }
  }

  agacharse(si = !this.quiereAgacharse) {
    if (!this.jugando || this.modo !== 'libre') return;
    this.quiereAgacharse = si;
    this.ui.set({ agachado: si });
  }

  /** Cambia entre ver con los ojos del personaje y verlo desde fuera. */
  verOjos(si = !this.ojos) {
    this.ojos = si;
    this.camInc = Math.max(-0.3, Math.min(0.5, this.camInc));
    this.ui.set({ ojos: si });
    this.ajustar();
  }

  /** Lleva al visitante a una de las paradas del paseo. */
  irA(id: string) {
    const q = PUNTOS_PASEO.find((s) => s.id === id)?.ir ?? PARADAS.find((s) => s.id === id);
    if (!q || !this.explorar) return;
    this.pausar(false);
    this.fundido(() => {
      this.p.copy(q.p());
      if (this.p.y < 0.1 && !this.mundo.enTorre(this.p)) this.apoyar(this.p);
      this.giro = this.camGiro = q.giro;
      this.camInc = -0.04;
      this.vy = 0;
      this.enTierra = true;
      this.yVista = this.p.y;
      this.hecho.abajo = id === 'mazmorra';
      this.guardar();
    });
  }

  accion() {
    if (this.modo === 'dialogo') return this.siguiente();
    if (this.modo === 'libre' && this.jugando) this.interaccion?.hacer();
  }

  pausar(si: boolean) {
    if (!this.empezado || this.modo === 'final') return;
    this.pausado = si;
    this.sonido.pausar(si);
    this.ui.set({ pausa: si });
  }

  get enPausa() { return this.pausado; }
  private get jugando() { return this.empezado && !this.pausado && this.vida > 0; }

  reintentar() {
    this.vida = VIDA;
    this.p.copy(this.control.p);
    this.giro = this.camGiro = this.control.giro;
    this.vy = this.herido = this.tAgachado = 0;
    this.quiereAgacharse = false;
    this.buenas = [];
    this.enTierra = true;
    this.ui.set({ agachado: false });
    this.ataque = -1;
    this.tMuerte = 0;
    this.modo = 'libre';
    this.yVista = this.p.y;
    this.heroe.destello(0);
    for (const e of this.enemigos)
      if (e.estado !== 'muerto') {
        e.p.copy(e.casa);
        e.giro = e.giroCasa;
        e.vida = e.max;
        e.estado = 'quieto';
        e.ve = false;
      }
    if (this.hecho.libre) {
      this.rey.p.copy(this.p);
      this.rey.rastro = [];
    }
    if (this.hecho.alcaide && !this.hecho.tierra) this.empezarDescenso();
    this.ui.set({ fase: 'jugando', vida: VIDA, jefe: null });
  }

  /* ───────────── Personajes ───────────── */

  private apoyar(p: THREE.Vector3) {
    let h = this.mundo.suelo(p.x, p.z, p.y + 3);
    // Al aire libre (las posiciones puestas a mano van a y = 0): el recinto sigue el relieve real y baja
    // varios metros hacia la puerta, así que el primer suelo puede ser el adarve o el tejado de la
    // puerta. Se baja de superficie en superficie hasta el suelo de verdad.
    if (p.y < 0.5 && !this.mundo.enTorre(p))
      for (let k = 0; k < 6 && h !== null; k++) {
        const b = this.mundo.suelo(p.x, p.z, h - 1.2);
        if (b === null || b < h - 12 || this.mundo.techo(new THREE.Vector3(p.x, b, p.z)) < 1.7) break;
        h = b;
      }
    if (h !== null) p.y = h;
    return p;
  }

  private vecino(id: string, a: Aspecto, p: THREE.Vector3, giro: number) {
    const fig = new Figura(a);
    this.apoyar(p);
    this.mundo.escena.add(fig.raiz);
    this.vecinos.push({ id, fig, p, giro, giro0: giro });
  }

  private enemigo(a: Aspecto, p: THREE.Vector3, giro: number, grupo: string, vida: number, dano = 12, jefe = false) {
    const fig = new Figura(a);
    if (p.y < 1) this.apoyar(p);
    this.mundo.escena.add(fig.raiz);
    const e: Enemigo = {
      fig, p, casa: p.clone(), giroCasa: giro, giro, vida, max: vida, estado: 'quieto', t: 0, vel: 0, jefe, grupo,
      herido: 0, golpe: 0, dano, ve: false, libre: true, tVista: Math.random() * 0.3, activo: true,
    };
    this.enemigos.push(e);
    return e;
  }

  private voz(k: keyof typeof VOCES) {
    const [quien, texto] = VOCES[k];
    this.ui.set({ voz: { quien, texto, n: ++this.nVoz } });
  }

  private guardar() {
    this.control.p.copy(this.p);
    this.control.giro = this.giro;
    this.vida = Math.max(this.vida, 60);
    this.ui.set({ vida: this.vida });
  }

  private grupoVencido(g: string) {
    return this.enemigos.every((e) => e.grupo !== g || e.estado === 'muerto');
  }

  /* ───────────── Diálogos ───────────── */

  private hablar(id: string, con: THREE.Vector3 | null, fin?: () => void) {
    this.lineas = [...DIALOGOS[id]];
    this.trasDialogo = fin;
    this.oyente = con;
    this.modo = 'dialogo';
    this.vel = 0;
    this.ataque = -1;
    if (con) this.giro = Math.atan2(con.x - this.p.x, con.z - this.p.z);
    this.interaccion = null;
    this.ui.set({ dialogo: this.lineas.shift()!, accion: null, voz: null });
  }

  siguiente() {
    if (this.modo !== 'dialogo' || this.pausado) return;
    this.sonido.letra();
    const l = this.lineas.shift();
    if (l) return this.ui.set({ dialogo: l });
    this.modo = 'libre';
    this.oyente = null;
    this.ui.set({ dialogo: null });
    const f = this.trasDialogo;
    this.trasDialogo = undefined;
    f?.();
  }

  /** Funde a negro, ejecuta `f` y vuelve. */
  private fundido(f: () => void) {
    this.modo = 'guion';
    this.ui.set({ negro: true, accion: null });
    let t = 0;
    let hecho = false;
    this.guion = (dt) => {
      t += dt;
      if (t > 0.5 && !hecho) {
        hecho = true;
        this.modo = 'libre';
        f();
        this.ui.set({ negro: false });
      }
      return t > 0.55;
    };
  }

  /* ───────────── Misiones ───────────── */

  private mision(): [keyof typeof OBJETIVOS, Punto[]] {
    const h = this.hecho;
    const P = (x: number, y: number, z: number, r?: number): Punto => ({ p: T(x, y, z), r });
    const Q = (x: number, z: number, r = 2.5): Punto => ({ p: enSuelo(x, z), r });
    const v = (id: string) => ({ p: this.vecinos.find((n) => n.id === id)!.p, r: 0.4 });
    const puente = [Q(68.6, -4.2, 1.6), Q(62.2, -13.6, 1.8)];
    const patio = [...puente, Q(58.4, -19.4, 1.2), Q(54.6, -17, 1.8)];
    if (!h.aldeana && !h.puerta) return ['aldeana', [v('aldeana')]];
    if (!h.puerta) return ['puerta', [...puente, { p: (this.enemigos.find((e) => e.grupo === 'puerta' && e.estado !== 'muerto') ?? this.enemigos[0]).p, r: 0.1 }]];
    if (!h.soga) return ['monje', [...patio, Q(46, -10), v('monje')]];
    if (!h.llave)
      return ['carcelero', [Q(19, -2, 3), Q(18.4, 11.5, 3), Q(8, 16.4, 3), P(13.6, -7.2, 0, 1.6), P(6.4, -5.9, 0, 1.3), P(1.0, -5.9, 3.2, 0.9), P(0.8, -2.2, 3.2, 1.2), { p: this.enemigos[4].p, r: 0.1 }]];
    if (!h.abajo) return ['trampilla', [P(-5.2, 2.3, 3.2, 1), P(-10.6, 3.15, 3.2, 0.1)]];
    if (!h.libre) return ['rey', [{ p: this.rey.p, r: 0.1 }]];
    if (!h.arriba) return ['subir', [P(-11.4, 3.85, 0, 0.1)]];
    if (!h.alcaide) {
      if (this.subido) return ['alcaide', [{ p: this.enemigos[6].p, r: 0.1 }]];
      return ['azotea', [P(-9.6, 3, 3.2, 1), P(-5.1, 2.2, 3.2, 1), P(-2.6, -1.5, 3.2, 1), P(0.8, -2.4, 3.2, 0.8), P(0.5, -4.1, 3.2, 0.6), P(-5.6, -4.1, 11.4, 0.5), P(-4.9, -2.3, 11.4, 0.7), P(-3.55, -2.4, 11.4, 0.3), P(-3.55, 1.5, 15.5, 0.8), P(-1, 1.5, 15.5, 0.1)]];
    }
    if (!h.tierra) return ['soga', [P(-2.4, -4.1, 15.5, 0.1)]];
    return ['caballos', [P(0.6, -7.7, 0, 1.4), P(7.5, -7.9, 0, 1.4), P(13.6, -7.2, 0, 1.6), { p: this.caballos[1].raiz.position, r: 0.1 }]];
  }

  private actualizarMision() {
    const [id, ruta] = this.mision();
    if (id !== this.objetivo) {
      this.objetivo = id;
      this.iRuta = 0;
      this.ui.set({ objetivo: OBJETIVOS[id] });
    }
    this.ruta = ruta;
    for (let i = ruta.length - 1; i >= this.iRuta; i--) {
      const q = ruta[i];
      const alto = q.p.y === 0 ? 3 : 0.5;
      if (Math.hypot(q.p.x - this.p.x, q.p.z - this.p.z) < (q.r ?? 1) && Math.abs(q.p.y - this.p.y) < alto) {
        this.iRuta = Math.min(i + 1, ruta.length - 1);
        break;
      }
    }
    // Si un combate aparta al jugador de una escalera, se le vuelve a señalar el arranque
    const desde = ruta[this.iRuta - 1]?.p;
    const hasta = ruta[this.iRuta]?.p;
    if (desde && hasta && hasta.y - desde.y > 1) {
      const vx = hasta.x - desde.x;
      const vz = hasta.z - desde.z;
      const k = Math.max(0, Math.min(1, ((this.p.x - desde.x) * vx + (this.p.z - desde.z) * vz) / (vx * vx + vz * vz)));
      const lejos = Math.hypot(desde.x + vx * k - this.p.x, desde.z + vz * k - this.p.z) > 0.8;
      const debajo = this.p.y < desde.y + (hasta.y - desde.y) * k - 1.2;
      if (lejos || debajo) this.iRuta--;
    }
  }

  get siguientePunto() { return this.ruta[Math.min(this.iRuta, this.ruta.length - 1)]?.p; }

  private buscarInteraccion() {
    const h = this.hecho;
    const l: Interaccion[] = [];
    const n = (id: string) => this.vecinos.find((q) => q.id === id)!;
    const charla = (id: string, texto: string, dialogo: string, fin?: () => void) =>
      l.push({ p: n(id).p, r: 2.5, texto, hacer: () => this.hablar(dialogo, n(id).p, fin) });
    charla('aldeana', 'Hablar', h.aldeana ? 'aldeana2' : 'aldeana', () => { h.aldeana = true; });
    charla('mozo', 'Hablar', 'mozo');
    if (h.puerta)
      charla('monje', 'Hablar', h.soga ? 'monje2' : 'monje', () => {
        if (h.soga) return;
        h.soga = true;
        this.vida = VIDA;
        this.sonido.premio();
        this.voz('soga');
        this.guardar();
      });
    if (!h.abajo)
      l.push({
        p: T(-11.4, 3.85, 3.2), r: 1.9, texto: h.llave && h.soga ? 'Bajar con la soga' : 'Mirar la trampilla',
        hacer: () => (!h.llave ? this.voz('sinLlave') : !h.soga ? this.voz('sinSoga') : this.bajarMazmorra()),
      });
    if (h.abajo && !h.libre) l.push({ p: this.rey.p, r: 1.7, texto: 'Romper las cadenas', hacer: () => this.liberar() });
    if (h.libre && !h.arriba) l.push({ p: T(-11.4, 3.85, 0), r: 2.4, texto: 'Subir por la soga', hacer: () => this.subirMazmorra() });
    if (h.libre && !h.alcaide)
      for (const t of this.mundo.puertaAlarma)
        l.push({ p: T((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, 3.2), r: 1.1, texto: 'Abrir la puerta', hacer: () => this.voz('atrancada') });
    if (h.alcaide && !h.tierra) l.push({ p: T(-2.4, -4.1, 15.5), r: 1.7, texto: 'Saltar con la soga', hacer: () => this.fundido(() => this.empezarDescenso()) });
    if (h.tierra) l.push({ p: this.caballos[1].raiz.position, r: 3.2, texto: 'Montar', hacer: () => this.hablar('caballos', this.jinetes[0].raiz.position, () => this.fundido(() => this.final())) });
    let mejor: Interaccion | null = null;
    let d0 = 1e9;
    for (const i of l) {
      const d = Math.hypot(i.p.x - this.p.x, i.p.z - this.p.z);
      if (d < i.r && d < d0 && Math.abs(i.p.y - this.p.y) < 1.6) { d0 = d; mejor = i; }
    }
    if (this.enemigos.some((e) => e.ve && e.estado !== 'muerto' && e.p.distanceTo(this.p) < 4)) mejor = null;
    if (mejor?.texto !== this.interaccion?.texto) this.ui.set({ accion: mejor?.texto ?? null });
    this.interaccion = mejor;
  }

  /** El paseo: carteles al entrar en cada sitio y la trampilla de la mazmorra. */
  private pasear() {
    if (this.modo !== 'libre') return;
    const dentro = this.mundo.enTorre(this.p);
    const id = lugarEn(this.p, dentro);
    if (id !== this.lugar) {
      this.lugar = id;
      const l = LUGARES.find((q) => q.id === id)!;
      // Donde hay un punto numerado, su ficha ya lo cuenta: aquí solo el nombre del sitio
      if (CON_PUNTO.has(id)) this.ui.set({ objetivo: l.titulo, lugar: null });
      else this.ui.set({ objetivo: l.titulo, lugar: { titulo: l.titulo, texto: l.texto, n: ++this.nVoz } });
    }
    this.mirarPuntos(dentro);
    const cerca = (q: THREE.Vector3, r: number) => Math.hypot(q.x - this.p.x, q.z - this.p.z) < r && Math.abs(q.y - this.p.y) < 1.4;
    let i: Interaccion | null = null;
    const arriba = T(-11.4, 3.85, 3.2);
    const abajo = T(-11.4, 3.85, 0);
    if (cerca(arriba, 1.9)) i = { p: arriba, r: 1.9, texto: 'Bajar a la mazmorra', hacer: () => this.bajarMazmorra() };
    else if (cerca(abajo, 2.4))
      i = {
        p: abajo, r: 2.4, texto: 'Subir por la soga',
        hacer: () => {
          this.sonido.soga();
          this.fundido(() => {
            this.p.copy(T(-10.4, 3.1, 3.2));
            this.giro = this.camGiro = rumbo(1, -0.1);
            this.yVista = this.p.y;
            this.hecho.abajo = false;
          });
        },
      };
    if (i?.texto !== this.interaccion?.texto) this.ui.set({ accion: i?.texto ?? null });
    this.interaccion = i;
  }

  /* ───────────── Paseo: puntos numerados y saetera ───────────── */

  /** Un número flotante por punto, como los del visor 3D (y «!» para la saetera). */
  private ponerMarcas() {
    for (const pt of PUNTOS_PASEO) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d')!;
      const aviso = pt.n === '!';
      g.beginPath();
      g.arc(64, 64, 58, 0, Math.PI * 2);
      g.fillStyle = 'rgba(23,18,15,0.9)';
      g.fill();
      g.beginPath();
      g.arc(64, 64, 49, 0, Math.PI * 2);
      g.fillStyle = aviso ? '#d4373c' : '#e0b07a';
      g.fill();
      g.fillStyle = aviso ? '#fff' : '#17120f';
      g.font = `800 ${pt.n.length > 1 ? 54 : 66}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(pt.n, 64, 68);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
      const esc = pt.grande ? 2.4 : 0.5;
      s.scale.setScalar(esc);
      const m = pt.marca();
      s.position.copy(m);
      s.renderOrder = 5;
      this.mundo.escena.add(s);
      this.marcas.set(pt.id, { s, y: m.y, esc });
    }
  }

  /** Gente de la guarnición, quieta en su puesto (solo en el paseo): arcabuceros en las almenas de la
   * muralla y de la azotea, un verso con su artillero sobre la puerta, el artillero del falconete de la
   * azotea y los que tiran del carro de la culebrina en el patio. Marco real: x este, y norte (escena: x, −y). */
  private ponerGente() {
    const e = this.mundo.escena;
    const arcabucero: Aspecto = { ropa: 0x7a5a2e, ropa2: 0x8f2a2a, ribete: 0x3a2a1a, calzas: 0x3b2f27, tocado: 'casco', barba: true, pelo: 0x3a2414, arma: 'arcabuz' };
    const artillero: Aspecto = { ropa: 0x5b4a3a, ribete: 0x2f2418, calzas: 0x2f2a26, tocado: 'pelo', barba: true, pelo: 0x22150c, delantal: 0x3f2a1b, arma: 'atacador' };
    const mozo: Aspecto = { ropa: 0x7f8a4e, ribete: 0x4c5230, calzas: 0x6b5138, tocado: 'pelo', pelo: 0x9a6430, piel: 0xdca47a };
    const poner = (a: Aspecto, p: THREE.Vector3, giro: number, manos: Pose['manos'], alto: 'suelo' | 'adarve' | number) => {
      const fig = new Figura(a);
      if (alto === 'suelo') this.apoyar(p);
      else if (alto === 'adarve') p.y = this.mundo.suelo(p.x, p.z, 9) ?? p.y;
      else p.y = alto;
      fig.raiz.position.copy(p);
      fig.raiz.rotation.y = giro;
      e.add(fig.raiz);
      this.gente.push({ fig, p, pose: { vel: 0, manos } });
    };
    const R = (x: number, y: number) => new THREE.Vector3(x, 0, -y);
    const giroReal = (dx: number, dy: number) => Math.atan2(dx, -dy);
    // Muralla del sureste y del noreste: asomados entre las almenas, mirando afuera
    poner(arcabucero, R(37.2, -1.05), giroReal(0.616, -0.788), 'apunta', 'adarve');
    poner({ ...arcabucero, ropa2: 0x2a4f7a, barba: false }, R(21.82, -13.08), giroReal(0.616, -0.788), 'apunta', 'adarve');
    poner({ ...arcabucero, ropa2: undefined, ropa: 0x4f5a3a }, R(49.85, 37.55), giroReal(0.8127, 0.5826), 'apunta', 'adarve');
    // Sobre la puerta: un verso (cañón pequeño giratorio) asomado a una tronera del parapeto, con su
    // artillero detrás. Marco de la puerta: GD a lo largo del lienzo, GN hacia fuera; terraza a 6,9 m
    const gx = 60.924 + 0.832 * 0.65, gy = 15.483 + 0.555 * 0.65;
    const gn = giroReal(0.5547, -0.8321);
    const V = R(gx - 0.5547 * 0.15, gy + 0.8321 * 0.15);
    const yPuerta = this.mundo.suelo(V.x, V.z, 6.8) ?? 5.4;
    const verso = this.verso();
    verso.position.set(V.x, yPuerta, V.z);
    verso.rotation.y = gn;
    e.add(verso);
    poner(artillero, R(gx - 0.5547 * 1.3 - 0.832 * 0.5, gy + 0.8321 * 1.3 - 0.555 * 0.5), gn + 0.4, 'atacador', yPuerta);
    // Azotea: el artillero del falconete (torrecilla sureste del plano) y un arcabucero hacia la vega
    poner(artillero, T(9.45, -3.95, 15.5), rumbo(1, 0.2), 'atacador', 15.5);
    poner(arcabucero, T(-2.63, -4.15, 15.5), rumbo(0, -1), 'apunta', 15.5);
    // Patio: dos mozos tiran de las varas del carro de la culebrina y otro empuja por detrás
    const ca = giroReal(-0.584, -0.811);
    poner(mozo, R(54.86, 19.0), ca, 'tira', 'suelo');
    poner({ ...mozo, ropa: 0x6b4a32, pelo: 0x2b1b10, barba: true }, R(53.91, 19.56), ca, 'tira', 'suelo');
    poner({ ...mozo, ropa: 0x2a5096, tocado: 'casco' }, R(57.19, 23.17), ca, 'empuja', 'suelo');
  }

  /** Verso: cañón corto de bronce sobre una horquilla, que se apoya en el parapeto y gira con una cola. */
  private verso() {
    const g = new THREE.Group();
    const bronce = new THREE.MeshStandardMaterial({ color: 0x9a7438, metalness: 0.85, roughness: 0.35 });
    const hierro = new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 0.7, roughness: 0.45 });
    const madera = new THREE.MeshStandardMaterial({ color: 0x5e4129, roughness: 0.85 });
    const m = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      o.castShadow = true;
      g.add(o);
      return o;
    };
    m(new THREE.BoxGeometry(0.22, 0.95, 0.22), madera, 0, 0.475, 0.2); // poste
    m(new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI).rotateY(Math.PI / 2), hierro, 0, 1.0, 0.2); // horquilla
    m(new THREE.CylinderGeometry(0.055, 0.075, 1.15, 12).rotateX(Math.PI / 2), bronce, 0, 1.03, 0.35);
    m(new THREE.TorusGeometry(0.058, 0.012, 6, 14), bronce, 0, 1.03, 0.92); // brocal
    m(new THREE.CylinderGeometry(0.016, 0.016, 0.7, 6).rotateX(Math.PI / 2 - 0.2), hierro, 0, 0.98, -0.5); // cola
    m(new THREE.SphereGeometry(0.06, 8, 6), hierro, -0.35, 0.05, -0.25);
    m(new THREE.SphereGeometry(0.06, 8, 6), hierro, -0.47, 0.05, -0.2);
    return g;
  }

  /** ¿Ha llegado a un punto? Abre su ficha (y en la escalera de la puerta, disparan). */
  private mirarPuntos(dentro: boolean) {
    const q = aPlano(this.p);
    const orden = [...PUNTOS_PASEO.slice(1), PUNTOS_PASEO[0]]; // la torre, la última: es la zona más grande
    const aqui = orden.find((pt) => pt.llega(q, this.p.y, dentro));
    const ahora = performance.now();
    if (aqui) this.tSalida = ahora;
    if (aqui && aqui.id !== this.puntoAqui) {
      this.puntoAqui = aqui.id;
      const nuevo = !this.vistos.has(aqui.id);
      this.vistos.add(aqui.id);
      this.ultimo = PUNTOS_PASEO.indexOf(aqui);
      const numerados = PUNTOS_PASEO.filter((pt) => pt.n !== '!' && this.vistos.has(pt.id)).length;
      if (aqui.id !== this.puntoCerrado) this.ui.set({ punto: { id: aqui.id, n: aqui.n, titulo: aqui.titulo, texto: aqui.texto }, vistos: numerados, lugar: null });
      if (nuevo && aqui.id !== 'saetera') this.sonido.punto();
      const mk = this.marcas.get(aqui.id);
      if (mk) (mk.s.material as THREE.SpriteMaterial).opacity = 0.42;
      if (aqui.id === 'saetera') this.tiro = { t: 0.45, n: 0 };
    } else if (!aqui && this.puntoAqui && ahora - this.tSalida > 1800) {
      this.puntoAqui = this.puntoCerrado = '';
      this.ui.set({ punto: null });
    }
  }

  /** Cierra la ficha abierta (no vuelve a salir hasta que se sale del sitio). */
  cerrarPunto() {
    this.puntoCerrado = this.puntoAqui;
    this.ui.set({ punto: null });
  }

  /** El siguiente punto sin ver, para el rombo que guía el paseo. */
  private get siguienteVisita(): PuntoPaseo | undefined {
    const n = PUNTOS_PASEO.length;
    for (let k = 1; k <= n; k++) {
      const pt = PUNTOS_PASEO[(this.ultimo + k + n) % n];
      if (!this.vistos.has(pt.id)) return pt;
    }
    return undefined;
  }

  /** Flechas: las dispara alguien escondido en la tronera de la torrecilla, a quien sube a la puerta. */
  private saeteras(dt: number) {
    for (const [, mk] of this.marcas) {
      mk.s.position.y = mk.y + Math.sin(this.tiempo * 2.2 + mk.y) * (mk.esc > 1 ? 0.25 : 0.05);
    }
    if (this.puntoAqui === 'saetera' && this.modo === 'libre' && this.tiro.n < 3) {
      this.tiro.t -= dt;
      if (this.tiro.t <= 0) {
        this.disparar();
        this.tiro.n++;
        this.tiro.t = 5.5;
      }
    }
    for (const f of this.flechas) {
      if (f.vida <= 0) continue;
      f.vida -= dt;
      if (f.vida <= 0) { f.m.visible = false; continue; }
      if (f.clavada) continue;
      const paso = f.v.length() * dt;
      const dir = f.v.clone().normalize();
      const a = f.m.position.clone().addScaledVector(dir, 0.4); // la punta
      const libre = this.mundo.libre(a, a.clone().addScaledVector(dir, paso));
      if (libre < paso - 1e-3) {
        f.m.position.addScaledVector(dir, libre + 0.08);
        f.clavada = true;
        f.vida = 9;
        this.sonido.clavar();
        continue;
      }
      f.m.position.addScaledVector(dir, paso); // en tan poco trecho, recta: es el tiro que se ha comprobado limpio
      f.recorrido += paso;
      const cerca = f.m.position.distanceTo(this.v.set(this.p.x, this.p.y + 1.4, this.p.z));
      if (!f.silbo && cerca < 2.4) { f.silbo = true; this.sonido.silbido(); }
      if (f.recorrido > 45) f.vida = 0.01;
    }
  }

  private disparar() {
    // Tres aberturas en la cara de la torrecilla que mira a la escalera: troneras de los pisos 0 y 1 y la
    // saetera del 2. Se dispara por la que tenga tiro limpio (el rellano tapa a quien va abajo), y a dar
    // cerca: a un palmo largo de la cabeza, a un lado o por encima, para que se clave detrás.
    const cabeza = new THREE.Vector3(this.p.x, this.p.y + 1.45, this.p.z);
    const opciones: [THREE.Vector3, THREE.Vector3][] = [];
    for (const z of [1.15, 4.55, 8.2]) {
      const o = SAETERA(z);
      const d = cabeza.clone().sub(o).normalize();
      const lado = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
      for (const [l, a] of [[0.55, 0.15], [-0.55, 0.15], [0.8, 0.3], [-0.8, 0.3], [0, 0.5]]) {
        const b = cabeza.clone().addScaledVector(lado, l);
        b.y += a;
        const L = b.distanceTo(o);
        if (this.mundo.libre(o, b) >= L - 0.05) opciones.push([o, b]);
      }
    }
    if (!opciones.length) return;
    const [o, blanco] = opciones[Math.floor(Math.random() * opciones.length)];
    let f = this.flechas.find((x) => x.vida <= 0);
    if (!f) {
      if (this.flechas.length >= 5) f = this.flechas.reduce((a, b) => (a.vida < b.vida ? a : b));
      else {
        const m = new THREE.Group();
        const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.8, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.8 }));
        const punta = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 6).rotateX(Math.PI / 2).translate(0, 0, 0.44), new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.7, roughness: 0.4 }));
        const plumas = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 1, side: THREE.DoubleSide });
        m.add(asta, punta);
        for (const g of [0, Math.PI / 2]) {
          const p = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.14).translate(0, 0, 0).rotateY(Math.PI / 2), plumas);
          p.position.z = -0.33;
          p.rotation.z = g;
          m.add(p);
        }
        m.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
        this.mundo.escena.add(m);
        f = { m, v: new THREE.Vector3(), vida: 0, clavada: false, silbo: false, recorrido: 0 };
        this.flechas.push(f);
      }
    }
    f.v.copy(blanco.sub(o).normalize().multiplyScalar(24));
    f.m.position.copy(o);
    f.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.v.clone().normalize());
    f.m.visible = true;
    f.vida = 4;
    f.clavada = f.silbo = false;
    f.recorrido = 0;
    this.sonido.disparo();
  }

  private bajarMazmorra() {
    this.interaccion = null;
    this.modo = 'guion';
    this.ui.set({ accion: null });
    this.sonido.cadena();
    this.mundo.sogaMazmorra.visible = true;
    const desde = this.p.clone();
    const boca = T(-11.4, 3.85, 3.2);
    let t = 0;
    this.guion = (dt) => {
      t += dt;
      this.mundo.reja.rotation.z = Math.min(1, t / 0.7) * 1.75;
      if (t < 0.8) return false;
      const a = Math.min(1, (t - 0.8) / 0.4);
      this.p.lerpVectors(desde, boca, a);
      if (a < 1) return false;
      this.colgado = true;
      this.p.y = Math.max(0, 3.2 - (t - 1.2) * 1.9);
      this.giro = rumbo(1, -0.7);
      this.camGiro += difGiro(this.giro, this.camGiro) * Math.min(1, dt * 4);
      this.yVista = this.p.y;
      if (this.p.y > 0) return false;
      this.colgado = false;
      this.hecho.abajo = true;
      this.p.copy(T(-11.2, 3.6, 0));
      this.modo = 'libre';
      this.guardar();
      return true;
    };
  }

  private liberar() {
    this.hablar('rey', this.rey.p, () => {
      this.sonido.cadena();
      this.mundo.cadenas.visible = false;
      this.hecho.libre = true;
      this.guardar();
    });
  }

  private subirMazmorra() {
    this.sonido.soga();
    this.fundido(() => {
      this.p.copy(T(-10.4, 3.1, 3.2));
      this.rey.p.copy(T(-10.9, 2.5, 3.2));
      this.rey.rastro = [];
      this.giro = this.camGiro = rumbo(1, -0.1);
      this.yVista = this.p.y;
      this.hecho.arriba = true;
      this.mundo.atrancar(true);
      this.enemigos[5].activo = true;
      this.enemigos[6].activo = true;
      this.fernando.raiz.visible = true;
      this.guardar();
      this.sonido.alarma();
      this.hablar('alarma', this.rey.p.clone());
    });
  }

  private subido = false;
  private llegarAzotea() {
    this.subido = true;
    this.guardar();
    this.hablar('fernando', this.fernando.raiz.position, () => {
      const a = this.enemigos[6];
      a.ve = true;
      a.estado = 'persigue';
      this.ui.set({ jefe: 1 });
    });
  }

  /* ───────────── Combate ───────────── */

  private combate(dt: number) {
    this.colaAtaque -= dt;
    if (this.ataque < 0 && this.colaAtaque > 0 && !this.entrada.escudo) {
      this.colaAtaque = 0;
      this.ataque = 0;
      this.yaDio = false;
      this.golpeN++;
      this.sonido.tajo();
      const o = this.cercano(3.4);
      if (o) this.giro = Math.atan2(o.p.x - this.p.x, o.p.z - this.p.z);
    }
    if (this.ataque >= 0) {
      this.ataque += dt / 0.46;
      if (this.ataque < 0.55) {
        const o = this.cercano(3.4);
        const v = o && o.p.distanceTo(this.p) < 1.3 ? 0 : 2.6;
        this.andar(Math.sin(this.giro) * v * dt, Math.cos(this.giro) * v * dt);
      }
      if (this.ataque > 0.42 && !this.yaDio) {
        this.yaDio = true;
        for (const e of this.enemigos) {
          if (!e.activo || e.estado === 'muerto' || Math.abs(e.p.y - this.p.y) > 1.3) continue;
          const dx = e.p.x - this.p.x;
          const dz = e.p.z - this.p.z;
          if (Math.hypot(dx, dz) < 2.1 && Math.abs(difGiro(Math.atan2(dx, dz), this.giro)) < 1.15 && this.seVen(e)) this.herir(e);
        }
      }
      if (this.ataque >= 1) this.ataque = -1;
    }
  }

  /** ¿Hay línea despejada entre el enemigo y el jugador? Nadie pelea a través de los muros. */
  private seVen(e: Enemigo) {
    const a = e.p.clone().setY(e.p.y + 1.45);
    const b = this.p.clone().setY(this.p.y + 1.35);
    return this.mundo.libre(a, b) > a.distanceTo(b) - 0.15;
  }

  private cercano(r: number) {
    let m: Enemigo | null = null;
    for (const e of this.enemigos)
      if (e.activo && e.estado !== 'muerto' && Math.abs(e.p.y - this.p.y) < 1.3) {
        const d = Math.hypot(e.p.x - this.p.x, e.p.z - this.p.z);
        if (d < r) { r = d; m = e; }
      }
    return m;
  }

  private herir(e: Enemigo) {
    e.vida--;
    e.ve = true;
    e.herido = 1;
    this.sonido.golpe();
    this.saltarChispas(e.p, 1.2);
    const g = Math.atan2(e.p.x - this.p.x, e.p.z - this.p.z);
    this.mundo.mover(e.p, Math.sin(g) * (e.jefe ? 0.2 : 0.45), Math.cos(g) * (e.jefe ? 0.2 : 0.45), true);
    if (e.jefe) this.ui.set({ jefe: Math.max(0, e.vida / e.max) });
    if (e.vida <= 0) {
      e.estado = 'muerto';
      e.t = 0;
      this.sonido.dolor();
      this.trasVencer(e);
    } else if (!e.jefe || e.estado !== 'prepara') {
      e.estado = 'aturdido';
      e.t = e.jefe ? 0.22 : 0.42;
    }
  }

  private trasVencer(e: Enemigo) {
    const h = this.hecho;
    if (e.grupo === 'puerta' && this.grupoVencido('puerta')) { h.puerta = true; this.guardar(); }
    if (e.grupo === 'pie') this.guardar();
    if (e === this.enemigos[4]) {
      h.llave = true;
      this.sonido.premio();
      this.voz('llave');
      this.guardar();
    }
    if (e.jefe) {
      this.ui.set({ jefe: null, accion: null });
      this.modo = 'guion';
      let t = 0;
      this.guion = (dt) => {
        t += dt;
        if (t < 1.3) return false;
        h.alcaide = true;
        this.guardar();
        this.sonido.alarma();
        this.hablar('vencido', this.fernando.raiz.position);
        return true;
      };
    }
  }

  private recibir(dano: number, desde: THREE.Vector3 | null, e?: Enemigo) {
    if (this.vida <= 0) return;
    if (desde && this.entrada.escudo && this.ataque < 0) {
      const g = Math.atan2(desde.x - this.p.x, desde.z - this.p.z);
      if (Math.abs(difGiro(g, this.giro)) < 1.25) {
        this.sonido.choque();
        this.saltarChispas(this.v.copy(this.p).addScaledVector(new THREE.Vector3(Math.sin(g), 0, Math.cos(g)), 0.5), 1.2);
        this.andar(-Math.sin(g) * 0.2, -Math.cos(g) * 0.2);
        if (e) { e.estado = 'aturdido'; e.t = this.tEscudo < 0.35 ? 1.2 : 0.55; }
        return;
      }
    }
    this.vida = Math.max(0, this.vida - dano);
    this.herido = 1;
    this.tSinDano = 0;
    this.sonido.golpe();
    this.sonido.dolor();
    navigator.vibrate?.(60);
    this.ui.set({ vida: this.vida });
    if (this.vida <= 0) {
      this.tMuerte = 0.001;
      this.ui.set({ accion: null });
      this.interaccion = null;
    }
  }
  private tMuerte = 0;
  private colgado = false;

  private saltarChispas(p: THREE.Vector3, y: number) {
    let n = 0;
    for (const c of this.chispas) {
      if (c.t > 0) continue;
      c.t = 0.35;
      c.m.visible = true;
      c.m.position.set(p.x, p.y + y, p.z);
      c.v.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(5);
      if (++n > 7) break;
    }
  }

  private moverEnemigos(dt: number) {
    let atacan = this.enemigos.filter((e) => e.estado === 'prepara' || e.estado === 'golpea').length;
    let pelea = false;
    for (const e of this.enemigos) {
      e.fig.raiz.visible = e.activo && !(e.estado === 'muerto' && e.t > 7);
      if (!e.activo) continue;
      e.t += e.estado === 'aturdido' ? -dt : dt;
      e.herido = Math.max(0, e.herido - dt * 4);
      e.fig.destello(e.herido);
      let vel = 0;
      const dx = this.p.x - e.p.x;
      const dz = this.p.z - e.p.z;
      const d = Math.hypot(dx, dz);
      const mismo = Math.abs(this.p.y - e.p.y) < 2.4;
      const quieto = this.modo !== 'libre' || this.vida <= 0;
      if (e.estado !== 'muerto' && !quieto) {
        const g = Math.atan2(dx, dz);
        if (e.ve && (e.tVista -= dt) < 0) {
          e.tVista = 0.2;
          e.libre = this.seVen(e);
        }
        if (e.ve) {
          pelea = pelea || (d < 14 && mismo);
          if (d > 24 || Math.abs(this.p.y - e.p.y) > 5) { e.ve = false; e.estado = 'quieto'; e.vida = e.max; }
        } else if ((e.tVista -= dt) < 0) {
          e.tVista = 0.25;
          if (d < (e.grupo === 'puerta' ? 8.5 : 7.5) && mismo && !e.jefe) {
            if (this.seVen(e)) {
              for (const o of this.enemigos) if (o.grupo === e.grupo && o.estado === 'quieto') { o.ve = true; o.estado = 'persigue'; o.t = 0; }
              this.voz(e.p.y > 2 ? 'intruso' : 'alto');
            }
          }
        }
        const gira = (k: number) => (e.giro += difGiro(g, e.giro) * Math.min(1, dt * k));
        switch (e.estado) {
          case 'quieto': {
            const hx = e.casa.x - e.p.x;
            const hz = e.casa.z - e.p.z;
            if (Math.hypot(hx, hz) > 0.6) {
              e.giro += difGiro(Math.atan2(hx, hz), e.giro) * Math.min(1, dt * 6);
              vel = 2;
            } else e.giro += difGiro(e.giroCasa, e.giro) * Math.min(1, dt * 3);
            break;
          }
          case 'persigue':
            gira(9);
            if (d > 1.75) {
              const espera = atacan > 0 && d < 3;
              vel = espera || (!e.libre && d < 3) ? 0 : e.jefe ? 3.7 : 3.3;
            } else if (atacan === 0 && mismo && e.libre && e.t > 0.35) {
              e.estado = 'prepara';
              e.t = 0;
              e.golpe++;
              atacan++;
            }
            break;
          case 'prepara':
            gira(6);
            if (e.t > (e.jefe ? 0.5 : 0.62)) { e.estado = 'golpea'; e.t = 0; this.sonido.tajo(); }
            break;
          case 'golpea':
            if (e.t < 0.12) vel = 3.4;
            else if (e.t - dt < 0.12 && e.libre && d < 2.1 && Math.abs(this.p.y - e.p.y) < 1.2 && Math.abs(difGiro(g, e.giro)) < 0.9) this.recibir(e.dano, e.p, e);
            if (e.estado === 'golpea' && e.t > 0.35) { e.estado = 'recupera'; e.t = 0; }
            break;
          case 'recupera':
            gira(3);
            if (e.t > (e.jefe ? (e.golpe % 3 ? 0.35 : 1.1) : 0.8)) { e.estado = 'persigue'; e.t = 0; }
            break;
          case 'aturdido':
            if (e.t <= 0) { e.estado = 'persigue'; e.t = 0; }
            break;
        }
        if (vel) this.mundo.mover(e.p, Math.sin(e.giro) * vel * dt, Math.cos(e.giro) * vel * dt, true);
        for (const o of this.enemigos)
          if (o !== e && o.activo && o.estado !== 'muerto') {
            const ox = e.p.x - o.p.x;
            const oz = e.p.z - o.p.z;
            const s = Math.hypot(ox, oz);
            if (s < 0.9 && s > 0.01 && Math.abs(o.p.y - e.p.y) < 1) this.mundo.mover(e.p, (ox / s) * dt * 2, (oz / s) * dt * 2, true);
          }
        const h = this.mundo.suelo(e.p.x, e.p.z, e.p.y);
        if (h !== null) e.p.y += (h - e.p.y) * Math.min(1, dt * 14);
      }
      e.vel += (vel - e.vel) * Math.min(1, dt * 10);
      e.fig.raiz.position.copy(e.p);
      e.fig.raiz.rotation.y = e.giro;
      const pose: Pose = { vel: e.vel, herido: e.herido, golpe: e.golpe };
      if (e.estado === 'prepara') pose.ataque = Math.min(0.38, (e.t / (e.jefe ? 0.5 : 0.62)) * 0.38);
      if (e.estado === 'golpea') pose.ataque = 0.38 + (e.t / 0.35) * 0.35;
      if (e.estado === 'recupera' && e.t < 0.3) pose.ataque = 0.73 + (e.t / 0.3) * 0.27;
      if (e.estado === 'muerto') pose.muerto = e.t / 0.6;
      e.fig.animar(dt, pose);
    }
    this.sonido.tension = pelea || this.modo === 'descenso' || (this.hecho.arriba && !this.hecho.tierra);
  }

  /* ───────────── Jugador ───────────── */

  /** Mueve al jugador. En el suelo, la referencia es lo que pisa; en el aire, de dónde saltó. */
  private andar(dx: number, dz: number) {
    const m = this.mundo;
    if (this.enTierra) this.base = this.p.y;
    m.alto = this.quiereAgacharse || this.tAgachado > 0 ? AGACHADO : DE_PIE;
    const desde = this.p.clone();
    m.mover(this.p, dx, dz, false, this.base);
    const L = Math.hypot(dx, dz);
    const hecho = Math.hypot(this.p.x - desde.x, this.p.z - desde.z);
    // Si de pie no cabe y agachado sí, se agacha solo
    if (m.alto === DE_PIE && this.enTierra && L > 0.01 && hecho < L * 0.45) {
      const q = desde.clone();
      m.alto = AGACHADO;
      m.mover(q, dx, dz, false, this.base);
      if (Math.hypot(q.x - desde.x, q.z - desde.z) > Math.max(hecho * 1.5, L * 0.6)) {
        this.p.copy(q);
        this.tAgachado = 0.35;
      }
    }
    if (this.enTierra && L > 0.01 && Math.hypot(this.p.x - desde.x, this.p.z - desde.z) < L * 0.45) this.esquivar(dx / L, dz / L, L);
  }

  /** Apoyado en una jamba o una esquina: si a un lado hay hueco para seguir, se corre hacia él. */
  private esquivar(ux: number, uz: number, L: number) {
    for (const d of [0.12, 0.24, 0.36])
      for (const s of [d, -d]) {
        const q = this.p.clone();
        this.mundo.mover(q, -uz * s, ux * s, false, this.base);
        const x = q.x;
        const z = q.z;
        this.mundo.mover(q, ux * 0.4, uz * 0.4, false, this.base);
        if ((q.x - x) * ux + (q.z - z) * uz < 0.33) continue;
        const paso = (Math.sign(s) * Math.min(L, d)) as number;
        this.mundo.mover(this.p, -uz * paso, ux * paso, false, this.base);
        return;
      }
  }

  /** Postura, y salida de los rincones: si no hay forma de moverse, vuelve unos pasos atrás. */
  private postura(dt: number, empuja: boolean, x0: number, z0: number) {
    if (this.tAgachado > 0 || (!this.quiereAgacharse && this.agacha > 0.5)) {
      if (this.mundo.techo(this.p) < DE_PIE + 0.03) this.tAgachado = 0.25;
      else this.tAgachado -= dt;
    }
    const baja = this.quiereAgacharse || this.tAgachado > 0 ? 1 : 0;
    this.agacha += (baja - this.agacha) * Math.min(1, dt * 12);
    const movido = Math.hypot(this.p.x - x0, this.p.z - z0);
    const u = this.buenas[this.buenas.length - 1];
    if (this.enTierra && movido > 0.01 && (!u || u.distanceTo(this.p) > 0.6)) {
      this.buenas.push(this.p.clone());
      if (this.buenas.length > 8) this.buenas.shift();
    }
    this.tAtasco = empuja && movido < 0.004 ? this.tAtasco + dt : 0;
    if (this.tAtasco < 1) return;
    this.tAtasco = 0;
    for (let i = 0; i < 8; i++) {
      const q = this.p.clone();
      this.mundo.alto = AGACHADO;
      this.mundo.mover(q, Math.sin((i * Math.PI) / 4) * 0.3, Math.cos((i * Math.PI) / 4) * 0.3, false, this.base);
      if (Math.hypot(q.x - this.p.x, q.z - this.p.z) > 0.2) return; // hay salida: solo está contra una pared
    }
    this.buenas.pop();
    const q = this.buenas.pop();
    if (q) this.p.copy(q);
  }

  private moverJugador(dt: number) {
    const { x, y, escudo } = this.entrada;
    const xi = this.p.x;
    const zi = this.p.z;
    if (this.entrada.gira) { this.camGiro -= this.entrada.gira * dt * 1.9; this.tMirada = 0; }
    const m = Math.min(1, Math.hypot(x, y));
    this.tMirada += dt;
    this.tEscudo = escudo ? this.tEscudo + dt : 0;
    let vel = 0;
    if (m > 0.12 && this.ataque < 0) {
      const f = this.camGiro;
      const dx = Math.sin(f) * y - Math.cos(f) * x;
      const dz = Math.cos(f) * y + Math.sin(f) * x;
      const g = Math.atan2(dx, dz);
      const paso = this.explorar ? (this.entrada.corre ? 6.4 : this.movil ? 4.2 : 3.7) : 5;
      vel = (escudo ? 1.7 : paso * (1 - 0.55 * this.agacha)) * m;
      const o = escudo ? this.cercano(5) : null;
      const mira = o ? Math.atan2(o.p.x - this.p.x, o.p.z - this.p.z) : g;
      this.giro += difGiro(mira, this.giro) * Math.min(1, dt * 13);
      const x0 = this.p.x;
      const z0 = this.p.z;
      const y0 = this.p.y;
      this.andar(Math.sin(g) * vel * dt, Math.cos(g) * vel * dt);
      vel = Math.min(vel, Math.hypot(this.p.x - x0, this.p.z - z0) / dt + 0.3);
      // En las escaleras empinadas se sube más despacio
      const h = this.mundo.suelo(this.p.x, this.p.z, this.p.y);
      if (h !== null && this.enTierra && Math.abs(h - y0) > vel * dt * 0.9 && Math.abs(h - y0) < 0.7) {
        this.p.x = x0 + (this.p.x - x0) * 0.62;
        this.p.z = z0 + (this.p.z - z0) * 0.62;
      }
      // La cámara se coloca sola detrás si no se está mirando a mano
      if (this.tMirada > 0.9 && y > -0.4 && !this.ojos) this.camGiro -= x * dt * 1.9;
    } else if (escudo) {
      const o = this.cercano(5);
      if (o) this.giro += difGiro(Math.atan2(o.p.x - this.p.x, o.p.z - this.p.z), this.giro) * Math.min(1, dt * 12);
    }
    if (this.tMirada > 2.5 && vel > 1 && !this.ojos) this.camInc += (0.2 - this.camInc) * Math.min(1, dt * 1.2);
    for (const n of this.vecinos) this.apartar(n.p, 0.6);
    for (const e of this.enemigos) if (e.activo && e.estado !== 'muerto') this.apartar(e.p, 0.75);

    this.postura(dt, m > 0.5 && this.ataque < 0, xi, zi);
    this.vel += (vel - this.vel) * Math.min(1, dt * 12);
    const h = this.mundo.suelo(this.p.x, this.p.z, this.p.y);
    if (this.enTierra) {
      if (h !== null && this.p.y - h < 0.65) this.p.y = h;
      else { this.enTierra = false; this.vy = 0; }
    } else {
      if (this.vy > 0 && this.mundo.techo(this.p) < 1.74) this.vy = 0; // la cabeza topa con el techo
      this.vy -= 13 * dt;
      this.p.y += this.vy * dt;
      if (h !== null && this.vy <= 0 && this.p.y <= h) { this.p.y = h; this.enTierra = true; this.sonido.pisada(); }
    }
    // Fuera de los límites o caído al foso: vuelta al último punto seguro
    if (this.p.y < -9 || Math.hypot(this.p.x - 32, this.p.z) > 78) {
      this.fundido(() => {
        this.p.copy(this.control.p);
        this.giro = this.camGiro = this.control.giro;
        this.yVista = this.p.y;
      });
    }
    this.zancada += this.vel * dt;
    if (this.zancada > 1.7 && this.enTierra) { this.zancada = 0; this.sonido.pisada(); }
    this.tSinDano += dt;
    if (this.tSinDano > 6 && this.vida < VIDA && this.vida > 0) {
      const a = Math.floor(this.vida);
      this.vida = Math.min(VIDA, this.vida + dt * 5);
      if (Math.floor(this.vida) !== a) this.ui.set({ vida: this.vida });
    }
  }

  private apartar(q: THREE.Vector3, r: number) {
    if (Math.abs(q.y - this.p.y) > 1.4) return;
    const dx = this.p.x - q.x;
    const dz = this.p.z - q.z;
    const d = Math.hypot(dx, dz);
    if (d < r && d > 0.001) this.andar((dx / d) * (r - d), (dz / d) * (r - d));
  }

  private moverRey(dt: number) {
    const r = this.rey;
    let vel = 0;
    const h = this.hecho;
    if (!h.libre) {
      r.fig.raiz.position.copy(r.p);
      r.fig.raiz.rotation.y = r.giro;
      return r.fig.animar(dt, { vel: 0, sentado: true });
    }
    // Sigue las huellas del jugador: así sube escaleras y pasa puertas sin perderse
    const u = r.rastro[r.rastro.length - 1];
    if (this.enTierra && (!u || u.distanceTo(this.p) > 0.25)) r.rastro.push(this.p.clone());
    let largo = 0;
    let a = r.p;
    for (const q of r.rastro) { largo += a.distanceTo(q); a = q; }
    const hueco = this.enemigos.some((e) => e.ve && e.estado !== 'muerto') ? 5 : 1.9; // en las peleas se queda atrás
    if (largo > hueco && r.rastro.length && this.modo === 'libre') {
      vel = Math.min(6.5, 2 + (largo - hueco) * 2.4);
      let resta = vel * dt;
      while (resta > 0 && r.rastro.length) {
        const q = r.rastro[0];
        const d = r.p.distanceTo(q);
        if (d <= resta) { r.p.copy(q); r.rastro.shift(); resta -= d; }
        else {
          r.giro += difGiro(Math.atan2(q.x - r.p.x, q.z - r.p.z), r.giro) * Math.min(1, dt * 10);
          r.p.lerp(q, resta / d);
          resta = 0;
        }
      }
    } else if (this.modo === 'dialogo') r.giro += difGiro(Math.atan2(this.p.x - r.p.x, this.p.z - r.p.z), r.giro) * Math.min(1, dt * 5);
    r.vel += (vel - r.vel) * Math.min(1, dt * 8);
    r.fig.raiz.position.set(r.p.x, r.fig.raiz.position.y + (r.p.y - r.fig.raiz.position.y) * Math.min(1, dt * 16), r.p.z);
    if (Math.abs(r.fig.raiz.position.y - r.p.y) > 1.5) r.fig.raiz.position.y = r.p.y;
    r.fig.raiz.rotation.y = r.giro;
    r.fig.animar(dt, { vel: r.vel });
  }

  /* ───────────── El descenso con la soga ───────────── */

  private empezarDescenso() {
    this.modo = 'descenso';
    this.bajada = { x: -2.4, z: 16.6, fuera: 0, vFuera: 0, tPiedra: 2, aviso: false };
    for (const q of this.piedras) { q.viva = false; q.m.visible = false; }
    for (const s of this.sogas) s.visible = true;
    for (const c of [...this.caballos, ...this.jinetes]) c.raiz.visible = true;
    this.fernando.raiz.visible = false;
    this.interaccion = null;
    this.ui.set({ descenso: true, accion: null });
    this.camara.position.copy(T(-2.4, -13, 18));
  }

  private descender(dt: number) {
    const b = this.bajada;
    const volando = b.fuera > 0.05 || b.vFuera > 0;
    b.x = Math.max(-3.9, Math.min(-0.75, b.x + this.entrada.x * dt * 2.3));
    if (volando) {
      b.vFuera -= 9.5 * dt;
      b.fuera = Math.max(0, b.fuera + b.vFuera * dt);
      b.z -= dt * 3.6;
      if (b.fuera === 0) { b.vFuera = 0; this.sonido.pisada(); }
    } else b.z -= dt * (0.35 + Math.max(0, -this.entrada.y) * 1.1);

    b.tPiedra -= dt;
    if (b.tPiedra < 0 && b.z > 4.5) {
      const q = this.piedras.find((s) => !s.viva);
      if (q) {
        q.viva = true;
        q.x = Math.max(-3.9, Math.min(-0.75, b.x + (Math.random() - 0.5) * 0.7));
        q.z = Math.min(17.6, b.z + 8);
        q.v = 0;
        q.m.visible = true;
      }
      if (!b.aviso) { b.aviso = true; this.voz('piedra'); }
      b.tPiedra = 1.35;
    }
    for (const q of this.piedras) {
      if (!q.viva) continue;
      q.v += 6.5 * dt;
      q.z -= q.v * dt;
      q.m.position.copy(T(q.x, -5.62, q.z));
      q.m.rotation.x += dt * 5;
      q.m.rotation.z += dt * 3;
      if (Math.abs(q.x - b.x) < 0.55 && q.z - b.z < 1.7 && q.z - b.z > 0 && b.fuera < 0.75) {
        q.viva = false;
        q.m.visible = false;
        this.sonido.piedra();
        this.saltarChispas(q.m.position, 0);
        this.recibir(18, null);
      } else if (q.z < 0) { q.viva = false; q.m.visible = false; this.sonido.piedra(); }
    }

    this.p.copy(T(b.x, -5.62 - b.fuera, b.z));
    this.giro = rumbo(0, 1);
    const r = this.rey;
    const zr = Math.min(16.8, b.z + 1.5 + Math.sin(this.tiempo * 2) * 0.12);
    r.p.copy(T(b.x > -2.3 ? -3.75 : -0.75, -5.62, zr));
    r.p.lerpVectors(r.fig.raiz.position, r.p, r.fig.raiz.position.distanceTo(r.p) > 4 ? 1 : Math.min(1, dt * 3));
    r.fig.raiz.position.copy(r.p);
    r.fig.raiz.rotation.y = rumbo(0, 1);
    r.fig.animar(dt, { vel: 0, colgado: true });
    this.tender(0, T(-2.4, -5.25, 17.1), this.p, 1.95);
    this.tender(2, T(-2.0, -5.25, 17.1), r.p, 1.95);

    if (b.z <= 0.05 && this.vida > 0) {
      this.hecho.tierra = true;
      this.modo = 'libre';
      this.p.copy(this.apoyar(T(b.x, -6.6, 0)));
      r.p.copy(this.apoyar(T(b.x + 1.2, -6.4, 0)));
      r.rastro = [];
      this.giro = this.camGiro = rumbo(-0.1, -1);
      this.camInc = 0.18;
      this.yVista = this.p.y;
      this.enTierra = true;
      this.ui.set({ descenso: false });
      this.guardar();
      this.sonido.premio();
    }
  }

  /** Soga desde la almena hasta las manos, y el cabo suelto hasta el suelo. */
  private tender(i: number, a: THREE.Vector3, pie: THREE.Vector3, alto: number) {
    const b = pie.clone();
    b.y += alto;
    const fin = pie.clone().setY(Math.min(0.1, pie.y));
    for (const [m, p, q] of [[this.sogas[i], a, b], [this.sogas[i + 1], b, fin]] as const) {
      m.position.copy(p);
      m.lookAt(q);
      m.scale.set(1, 1, Math.max(0.01, p.distanceTo(q)));
    }
  }

  /* ───────────── Final ───────────── */

  private final() {
    this.modo = 'final';
    this.tFinal = 0;
    this.heroe.destello(0);
    this.interaccion = null;
    this.ui.set({ cine: true, accion: null, objetivo: '' });
    const montar = (f: Figura, c: Caballo) => c.silla.add(f.raiz);
    montar(this.rey.fig, this.caballos[0]);
    montar(this.heroe, this.caballos[1]);
    montar(this.jinetes[0], this.caballos[2]);
    this.jinetes[1].raiz.visible = false;
    this.rey.fig.raiz.visible = this.heroe.raiz.visible = true;
  }

  private animarFinal(dt: number) {
    this.tFinal += dt;
    const t = this.tFinal;
    const a = enSuelo(-1, 21);
    const b = enSuelo(31, 3);
    const dir = b.clone().sub(a).normalize();
    const g = Math.atan2(dir.x, dir.z);
    this.caballos.forEach((c, i) => {
      const s = t * 7.2 - [0, 3.1, 5.6][i];
      c.raiz.position.copy(a).addScaledVector(dir, s);
      c.raiz.position.x += [0, 0.6, -0.5][i];
      c.raiz.position.z += [0, 1.6, -1.2][i];
      c.raiz.position.y = 3;
      const h = this.mundo.suelo(c.raiz.position.x, c.raiz.position.z, 3);
      c.raiz.position.y = h ?? 0;
      c.raiz.rotation.y = g;
      c.animar(dt, 8);
    });
    const p: Pose = { vel: 0, montado: true };
    for (const f of [this.rey.fig, this.heroe, this.jinetes[0]]) {
      f.raiz.visible = true; // la cámara del juego puede haberlos ocultado en el último fotograma
      f.raiz.position.set(0, -0.02, 0);
      f.raiz.rotation.set(0, 0, 0);
      f.animar(dt, p);
    }
    if (Math.floor(t * 2.4) !== Math.floor((t - dt) * 2.4) && t < 5) this.sonido.galope();
    const c = this.caballos[0].raiz.position;
    this.p.copy(c);
    const y0 = this.mundo.suelo(12 + t * 0.5, 18.3, 4) ?? 0; // el recinto sigue el relieve real: baja hacia el este
    this.camara.position.set(12 + t * 0.5, y0 + 1.7 + t * 0.35, 18.3);
    this.v.set(c.x - 1, c.y + 2.2 + t * 0.55, c.z);
    this.camara.lookAt(this.v);
    if (t > 4.6 && t - dt <= 4.6) this.ui.set({ negro: true });
    if (t > 5.4) {
      this.ui.set({ fase: 'fin', negro: false });
      this.render.setAnimationLoop(null);
    }
  }

  /* ───────────── Cámara ───────────── */

  private moverCamara(dt: number) {
    const cam = this.camara;
    this.yVista += (this.p.y - this.yVista) * Math.min(1, dt * 11);
    const ojo = this.v.set(this.p.x, this.yVista + ALTURA_OJOS - 0.6 * this.agacha, this.p.z).clone();
    if (this.modo === 'descenso') {
      const b = this.bajada;
      const ideal = T(b.x * 0.5 - 3.6, -13.4, Math.max(5.7, b.z + 2.6)); // por encima de la muralla
      cam.position.lerp(ideal, Math.min(1, dt * 4));
      cam.lookAt(T(b.x * 0.7 - 0.6, -5.6, b.z + 1.3));
      this.heroe.raiz.visible = this.rey.fig.raiz.visible = true;
      return;
    }
    if (this.modo === 'dialogo' && this.oyente) {
      const o = this.oyente;
      const cara = new THREE.Vector3(o.x, o.y + (o === this.rey.p && !this.hecho.libre ? 0.35 : 1.12), o.z);
      const d = new THREE.Vector3(o.x - this.p.x, 0, o.z - this.p.z).normalize();
      // Si quien habla está lejos (Fernando, en la azotea), un primer plano suyo
      if (Math.hypot(o.x - this.p.x, o.z - this.p.z) > 4) {
        cam.position.set(o.x - d.x * 2.3 - d.z * 0.7, o.y + 1.55, o.z - d.z * 2.3 + d.x * 0.7);
        this.foco.copy(cara);
        cam.lookAt(this.foco);
        this.heroe.raiz.visible = true;
        return;
      }
      const ideal = ojo.clone().addScaledVector(d, -1.35).add(new THREE.Vector3(-d.z * 0.75, 0.12, d.x * 0.75));
      const lado = ojo.clone().add(new THREE.Vector3(0, 0.05, 0));
      const l = this.mundo.libre(lado, ideal);
      const L = lado.distanceTo(ideal);
      const pos = l < L - 0.01 ? lado.clone().lerp(ideal, Math.max(0, l - 0.2) / L) : ideal;
      cam.position.lerp(pos, Math.min(1, dt * 6));
      this.foco.lerp(cara, Math.min(1, dt * 7));
      cam.lookAt(this.foco);
      this.heroe.raiz.visible = cam.position.distanceTo(ojo) > 0.85;
      this.camGiro = Math.atan2(d.x, d.z);
      this.camDist = 1.4;
      return;
    }
    if (this.ojos) {
      const k = Math.min(1, this.vel / 3.7);
      cam.position.copy(ojo);
      cam.position.y += Math.sin(this.zancada * 3.7) * 0.022 * k;
      const ci = Math.cos(this.camInc);
      this.foco.set(ojo.x + Math.sin(this.camGiro) * ci, cam.position.y - Math.sin(this.camInc), ojo.z + Math.cos(this.camGiro) * ci);
      cam.lookAt(this.foco);
      this.heroe.raiz.visible = false;
      this.rey.fig.raiz.visible = true;
      return;
    }
    const dentro = this.mundo.enTorre(this.p) && this.p.y < 15;
    const largo = dentro ? 2.9 : 4.4;
    const ci = Math.cos(this.camInc);
    const dir = new THREE.Vector3(-Math.sin(this.camGiro) * ci, Math.sin(this.camInc), -Math.cos(this.camGiro) * ci);
    const fin = ojo.clone().addScaledVector(dir, largo);
    // Tres rayos: que la cámara no atraviese esquinas ni bóvedas
    let l = this.mundo.libre(ojo, fin);
    const lado = new THREE.Vector3(Math.cos(this.camGiro), 0, -Math.sin(this.camGiro)).multiplyScalar(0.16);
    for (const s of [-1, 1]) l = Math.min(l, this.mundo.libre(ojo.clone().addScaledVector(lado, s), fin.clone().addScaledVector(lado, s)));
    if (l < largo) l = Math.max(0.05, l - 0.22);
    this.camDist = l < this.camDist ? l : this.camDist + (l - this.camDist) * Math.min(1, dt * 4);
    cam.position.copy(ojo).addScaledVector(dir, this.camDist);
    this.foco.copy(ojo).addScaledVector(dir, -3);
    cam.lookAt(this.foco);
    this.heroe.raiz.visible = this.camDist > 0.85;
    // El rey no tapa la vista cuando queda entre la cámara y el jugador
    const r = this.rey.fig.raiz.position;
    const dr = Math.hypot(r.x - cam.position.x, r.z - cam.position.z);
    const delante = (r.x - cam.position.x) * Math.sin(this.camGiro) + (r.z - cam.position.z) * Math.cos(this.camGiro);
    this.rey.fig.raiz.visible = dr > 0.6 && !(dr < this.camDist - 0.3 && delante > dr * 0.88 && Math.abs(r.y - this.p.y) < 2);
  }
  private foco = new THREE.Vector3();

  private marcar() {
    const el = this.ui.marcador();
    if (!el) return;
    const piedra = this.modo === 'descenso' && this.piedras.find((s) => s.viva && s.z > this.bajada.z);
    el.classList.toggle('piedra', !!piedra);
    if (piedra) {
      const v = T(piedra.x, -5.62, Math.min(piedra.z, this.bajada.z + 3.4)).project(this.camara);
      el.style.opacity = '1';
      el.style.transform = `translate(${((v.x + 1) / 2) * this.lienzo.clientWidth}px, ${((1 - v.y) / 2) * this.lienzo.clientHeight}px)`;
      el.lastElementChild!.textContent = '¡Piedra!';
      return;
    }
    if (this.explorar) return this.marcarVisita(el);
    const q = this.siguientePunto;
    if (!q || this.modo !== 'libre' || !this.jugando) { el.style.opacity = '0'; return; }
    if (q.y === 0 && !this.alturas.has(q)) this.alturas.set(q, this.apoyar(new THREE.Vector3(q.x, 0, q.z)).y);
    const y = q.y === 0 ? this.alturas.get(q)! : q.y;
    const v = new THREE.Vector3(q.x, y + 2.15, q.z);
    const d = Math.hypot(q.x - this.p.x, q.z - this.p.z);
    v.project(this.camara);
    let { x: sx, y: sy } = v;
    if (v.z > 1) { sx = -sx * 9; sy = -0.4; }
    const w = this.lienzo.clientWidth;
    const h = this.lienzo.clientHeight;
    const px = Math.max(34, Math.min(w - 34, ((sx + 1) / 2) * w));
    const py = Math.max(96, Math.min(h * 0.72, ((1 - sy) / 2) * h));
    el.style.opacity = d < 1.6 ? '0' : '1';
    el.style.transform = `translate(${px}px, ${py}px)`;
    const s = el.lastElementChild as HTMLElement;
    const m = `${Math.round(d)} m`;
    if (s.textContent !== m) s.textContent = m;
  }

  /* ───────────── Bucle ───────────── */

  ajustar() {
    const w = this.lienzo.clientWidth || 1;
    const h = this.lienzo.clientHeight || 1;
    this.camara.aspect = w / h;
    this.camara.fov = this.ojos ? (w < h ? 82 : 66) : w < h ? 74 : 60;
    this.camara.updateProjectionMatrix();
    this.render.setSize(w, h, false);
  }

  private bucle() {
    const ahora = performance.now();
    const real = (ahora - this.antes) / 1000;
    this.antes = ahora;
    const dt = Math.min(0.05, real);
    if (this.pausado) return;
    this.vigilarRendimiento(real);
    this.paso(dt);
    this.render.render(this.mundo.escena, this.camara);
  }

  /** Un paso de simulación. */
  paso(dt: number) {
    this.tiempo += dt;
    if (!this.empezado) {
      const t = this.tiempo * 0.05 + 0.5;
      this.camara.position.set(Math.sin(t) * 46 + 5, 17, Math.cos(t) * 46);
      this.camara.lookAt(2, 9, 0);
      this.mundo.ambiente(dt, this.v.set(0, 16, 0), this.camara.position);
      for (const e of this.enemigos) { e.fig.raiz.position.copy(e.p); e.fig.raiz.rotation.y = e.giro; e.fig.raiz.visible = e.activo; e.fig.animar(dt, { vel: 0 }); }
      for (const n of this.vecinos) { n.fig.raiz.position.copy(n.p); n.fig.raiz.rotation.y = n.giro; n.fig.animar(dt, { vel: 0 }); }
      this.heroe.raiz.position.copy(this.p);
      this.rey.fig.raiz.position.copy(this.rey.p);
      this.rey.fig.raiz.rotation.y = this.rey.giro;
      this.rey.fig.animar(dt, { vel: 0, sentado: true });
      return;
    }
    if (this.modo === 'final') {
      this.animarFinal(dt);
      this.mundo.ambiente(dt, this.p, this.camara.position);
      return;
    }
    if (this.guion) {
      const g = this.guion;
      if (g(dt) && this.guion === g) this.guion = null;
    }
    this.herido = Math.max(0, this.herido - dt * 3);
    this.heroe.destello(this.herido * 0.7);
    if (this.vida <= 0) {
      const t = this.tMuerte;
      this.tMuerte += dt;
      if (t < 1.6 && this.tMuerte >= 1.6) this.ui.set({ fase: 'caido' });
    } else if (this.modo === 'libre') {
      this.combate(dt);
      this.moverJugador(dt);
      if (this.explorar) this.pasear();
      else if (this.modo === 'libre') {
        this.actualizarMision();
        this.buscarInteraccion();
        if (this.hecho.arriba && !this.subido && this.p.y > 15.4 && this.enTierra) this.llegarAzotea();
      }
    } else if (this.modo === 'descenso') this.descender(dt);
    else this.vel *= 0.8;

    this.moverEnemigos(dt);
    if (this.modo !== 'descenso') this.moverRey(dt);
    if (this.fernando.raiz.visible) this.fernando.animar(dt, { vel: 0, hablando: this.modo === 'dialogo' && this.oyente === this.fernando.raiz.position });
    for (const n of this.vecinos) {
      const habla = this.modo === 'dialogo' && this.oyente === n.p;
      const cerca = n.p.distanceTo(this.p) < 5;
      n.giro += difGiro(cerca ? Math.atan2(this.p.x - n.p.x, this.p.z - n.p.z) : n.giro0, n.giro) * Math.min(1, dt * 4);
      n.fig.raiz.position.copy(n.p);
      n.fig.raiz.rotation.y = n.giro;
      n.fig.animar(dt, { vel: 0, hablando: habla });
    }
    for (const c of this.caballos) if (c.raiz.visible) c.animar(dt, 0);
    for (const j of this.jinetes) if (j.raiz.visible) j.animar(dt, { vel: 0 });
    for (const c of this.chispas)
      if (c.t > 0) {
        c.t -= dt;
        c.v.y -= 12 * dt;
        c.m.position.addScaledVector(c.v, dt);
        if (c.t <= 0) c.m.visible = false;
      }

    const r = this.heroe.raiz;
    const colgado = this.modo === 'descenso' || this.colgado;
    r.position.set(this.p.x, colgado || !this.enTierra ? this.p.y : r.position.y + (this.p.y - r.position.y) * Math.min(1, dt * 18), this.p.z);
    if (Math.abs(r.position.y - this.p.y) > 1) r.position.y = this.p.y;
    r.rotation.y = this.giro;
    this.heroe.animar(dt, {
      vel: this.vel, ataque: this.ataque, golpe: this.golpeN, herido: this.herido, colgado,
      escudo: this.entrada.escudo && this.modo === 'libre', aire: !this.enTierra && this.modo === 'libre',
      muerto: this.vida <= 0 ? this.tMuerte / 0.7 : 0, agachado: this.modo === 'libre' && this.enTierra ? this.agacha : 0,
    });
    for (const f of [this.heroe, this.rey.fig, this.fernando, ...this.enemigos.map((e) => e.fig)]) f.material.envMapIntensity = 0.7 - 0.55 * this.mundo.dentro;
    this.moverCamara(dt);
    if (this.explorar) {
      this.saeteras(dt);
      for (const g of this.gente) if (g.p.distanceToSquared(this.p) < 3600) g.fig.animar(dt, g.pose);
    }
    this.camara.getWorldDirection(this.mira);
    this.mundo.ambiente(dt, this.p, this.camara.position, this.mira);
    this.marcar();
  }

  /** En el paseo, el rombo señala el siguiente punto sin ver, con su número y la distancia. */
  private marcarVisita(el: HTMLElement) {
    const pt = this.siguienteVisita;
    if (!pt || this.modo !== 'libre' || !this.jugando || this.puntoAqui) { el.style.opacity = '0'; return; }
    const m = this.marcas.get(pt.id)!.s.position;
    const d = Math.hypot(m.x - this.p.x, m.z - this.p.z);
    const v = m.clone().project(this.camara);
    let { x: sx, y: sy } = v;
    if (v.z > 1) { sx = -sx * 9; sy = -0.4; }
    const w = this.lienzo.clientWidth;
    const h = this.lienzo.clientHeight;
    el.style.opacity = d < 2.5 ? '0' : '1';
    el.style.transform = `translate(${Math.max(34, Math.min(w - 34, ((sx + 1) / 2) * w))}px, ${Math.max(96, Math.min(h * 0.72, ((1 - sy) / 2) * h))}px)`;
    const s = el.lastElementChild as HTMLElement;
    const t = `${pt.n} · ${Math.round(d)} m`;
    if (s.textContent !== t) s.textContent = t;
  }

  /** Si el equipo va justo, baja la resolución y, si no basta, quita las sombras. */
  private vigilarRendimiento(dt: number) {
    if (dt > 0.3) return;
    this.lentos += dt > 1 / 32 ? 1 : 0;
    if (++this.cuadro < 90) return;
    if (this.lentos > 55) {
      const r = this.render.getPixelRatio();
      if (r > 1) this.render.setPixelRatio(Math.max(1, r * 0.75));
      else if (this.mundo.sol.castShadow) this.mundo.sol.castShadow = false;
      else if (r > 0.7) this.render.setPixelRatio(0.7);
      this.ajustar();
    }
    this.cuadro = this.lentos = 0;
  }

  destruir() {
    this.vivo = false;
    this.render.setAnimationLoop(null);
    this.sonido.destruir();
    this.mundo.destruir();
    reflejo.mapa?.dispose();
    reflejo.mapa = null;
    this.render.dispose();
  }
}
