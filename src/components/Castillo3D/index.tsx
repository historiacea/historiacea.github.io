import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './styles.module.css';

/**
 * Visor 3D de la reconstrucción del castillo (web component <model-viewer>).
 *
 * - El JS del visor (~1 MB, incluye three.js) solo se descarga cuando el bloque se acerca a la
 *   pantalla. Los .glb van con Draco; el decodificador se sirve desde /modelo3d/draco/.
 * - Recorrido: 10 puntos numerados. Al pulsar uno, la cámara vuela hasta él y, si está dentro de la
 *   torre, el modelo cambia a la torre cortada por esa planta (castillo-cea-planta-N.glb, que salen
 *   de ../modelo-3d/cortes_web_v2.py + web_v2.py).
 * - Realidad aumentada: en Android (WebXR) los números y sus textos también se ven en RA; en iPhone
 *   (Quick Look) se ve el modelo sin anotaciones.
 *
 * Coordenadas: metros, glTF Y-arriba, +X = este, −Z = norte, origen en el centro de la torre.
 * Órbita de cámara «θ φ r»: θ = 0° mira desde el sur, 90° desde el este, 180° desde el norte.
 */

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': any;
    }
  }
}

type Modelo = 'torre' | 'planta-0' | 'planta-1' | 'planta-2' | 'planta-3' | 'conjunto';

const MODELOS: Record<Modelo, { src: string; etiqueta: string; corta: string }> = {
  torre: { src: '/modelo3d/castillo-cea-torre.glb', etiqueta: 'Torre entera', corta: 'Torre' },
  'planta-0': { src: '/modelo3d/castillo-cea-planta-0.glb', etiqueta: 'Planta 0 · sótano', corta: 'Sótano' },
  'planta-1': { src: '/modelo3d/castillo-cea-planta-1.glb', etiqueta: 'Planta 1 · estancia principal', corta: 'Planta 1' },
  'planta-2': { src: '/modelo3d/castillo-cea-planta-2.glb', etiqueta: 'Planta 2 · torrecillas', corta: 'Planta 2' },
  'planta-3': { src: '/modelo3d/castillo-cea-planta-3.glb', etiqueta: 'Planta 3 · piso alto', corta: 'Planta 3' },
  conjunto: { src: '/modelo3d/castillo-cea-conjunto.glb', etiqueta: 'Torre, recinto y cerro', corta: 'Recinto' },
};
const PLANTAS: Modelo[] = ['torre', 'planta-0', 'planta-1', 'planta-2', 'planta-3'];

// Para la realidad aumentada, la torre lleva los 10 puntos dentro del modelo como carteles 3D
// (Quick Look y Scene Viewer no muestran anotaciones HTML). Sale de ../modelo-3d/ra_web_v2.py.
// Una versión de RA por modelo (torre entera y cada planta cortada), a escala 1:20 y con sus puntos
// como carteles 3D.
const raGlb = (m: Modelo) => `/modelo3d/castillo-cea-${m}-ra.glb`;
const raUsdz = (m: Modelo) => `/modelo3d/castillo-cea-${m}-ra.usdz`;
const esAndroid = () => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
const esMovil = () => esAndroid() || esIOS();
const esIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

type Camara = { orbit: string; target: string; fov?: string };

const CAMARA_INICIAL: Record<Modelo, Camara> = {
  torre: { orbit: '35deg 74deg 84m', target: '0m 9.5m 0m' },
  'planta-0': { orbit: '30deg 42deg 58m', target: '0m 0m 0m' },
  'planta-1': { orbit: '30deg 42deg 62m', target: '0m 3.2m 0m' },
  'planta-2': { orbit: '30deg 42deg 64m', target: '0m 7.3m 0m' },
  'planta-3': { orbit: '30deg 42deg 66m', target: '0m 11.4m 0m' },
  conjunto: { orbit: '30deg 62deg 175m', target: '18m 2m -6m' },
};

type Punto = {
  id: string;
  titulo: string;
  texto: string;
  modelo: Modelo;
  pos: string; // dónde va el número (glTF)
  cam: Camara; // adónde vuela la cámara
};

export const PUNTOS: Punto[] = [
  {
    id: 'torre',
    titulo: 'Una torre artillera',
    texto:
      'Un cuerpo de 17,3 × 10,4 m y 17 m de alto, con muros de más de dos metros y cuatro torrecillas de 4 × 4 m que salen de las esquinas girando como un molinete. La levantaron los Sandoval y Rojas en la segunda mitad del siglo XV.',
    modelo: 'torre',
    pos: '0m 18.4m 0m',
    cam: { orbit: '35deg 74deg 84m', target: '0m 9.5m 0m' },
  },
  {
    id: 'puerta',
    titulo: 'Se entraba por el piso 1',
    texto:
      'La puerta no está a ras de suelo: abre en el primer piso, a 3,2 m, y se llegaba por una escalera de madera que se podía retirar. Sin ella, la torre quedaba cerrada. (Aquí va en la cara oeste; el diagnóstico de 2015 la sitúa en la este.)',
    modelo: 'torre',
    pos: '-3.5m 4.6m 2.4m',
    cam: { orbit: '-70deg 82deg 34m', target: '-3.5m 4m 2.4m' },
  },
  {
    id: 'puerta-baja',
    titulo: 'La puerta baja',
    texto:
      'A ras de suelo, en la cara este, un portillo pequeño daba al sótano, el almacén. La ventana enrejada de encima es la de la estancia principal: hoy es el gran boquete de la cara este.',
    modelo: 'torre',
    pos: '3.7m 1.2m -2.2m',
    cam: { orbit: '105deg 84deg 32m', target: '3.7m 3m -2.2m' },
  },
  {
    id: 'sotano',
    titulo: 'Planta 0: el sótano',
    texto:
      'Una sala abovedada de 12 × 6 m, casi a oscuras: solo la alumbran saeteras. Guardaba el grano, el vino y la munición. Desde aquí, una escalera metida en el muro sube a la planta principal.',
    modelo: 'planta-0',
    pos: '-3.8m 1m -3.8m',
    cam: { orbit: '20deg 40deg 40m', target: '-1m 0m -1m' },
  },
  {
    id: 'mazmorra',
    titulo: 'La mazmorra',
    texto:
      'La base de la torrecilla noreste no tiene puerta: solo se bajaba por una trampilla desde el piso de arriba. Era la mazmorra; la reconstrucción pone dentro a un preso con su vela.',
    modelo: 'planta-0',
    pos: '0.1m 1.6m -10.5m',
    cam: { orbit: '170deg 38deg 18m', target: '0.1m 0.6m -10.5m' },
  },
  {
    id: 'estancia',
    titulo: 'Planta 1: la estancia principal',
    texto:
      'Aquí desembocaba la puerta. Es la sala grande, de doble altura: la bóveda cierra a casi 11 m. Tiene la ventana enrejada de la cara este y la mesa de la guardia; las trampillas del suelo de las torrecillas bajan a la mazmorra y a los almacenes.',
    modelo: 'planta-1',
    pos: '-0.3m 4.8m -2.3m',
    cam: { orbit: '25deg 42deg 34m', target: '0m 3.5m -1.5m' },
  },
  {
    id: 'escalera',
    titulo: 'La escalera dentro del muro',
    texto:
      'Junto a la puerta arranca un único tramo recto y empinado, de 30 peldaños, que sube por el grueso del muro oeste hasta el piso alto sin asomarse a la sala. Quien subía, lo hacía de uno en uno.',
    modelo: 'planta-2',
    pos: '-4.7m 8.6m -1.3m',
    cam: { orbit: '-55deg 40deg 26m', target: '-4.7m 7.5m -1.3m' },
  },
  {
    id: 'torrecillas',
    titulo: 'Torrecillas y troneras',
    texto:
      'Cada torrecilla tiene cuatro pisos pequeños unidos por escalas de mano. Sus saeteras y troneras miran a la cara vecina de la torre: quien llegara al pie del muro quedaba a tiro desde el flanco.',
    modelo: 'planta-2',
    pos: '9m 8.8m 4.4m',
    cam: { orbit: '120deg 42deg 24m', target: '8.5m 7.8m 4.2m' },
  },
  {
    id: 'piso-alto',
    titulo: 'Planta 3: el piso alto',
    texto:
      'La estancia de arriba, más baja. Sus ventanitas son pequeñas por fuera y por dentro se abren en cuña, con hueco para un hombre. Una escalera de madera sube a la azotea por una escotilla.',
    modelo: 'planta-3',
    pos: '-1.3m 13.6m -3.3m',
    cam: { orbit: '20deg 45deg 36m', target: '-1m 12m -2m' },
  },
  {
    id: 'azotea',
    titulo: 'La azotea',
    texto:
      'Una terraza almenada a 15,5 m. Desde aquí vigilaban la vega del Cea y el camino; en una torrecilla, un falconete, pieza ligera de artillería, apunta al valle.',
    modelo: 'torre',
    pos: '3m 18.2m -4.1m',
    cam: { orbit: '20deg 48deg 46m', target: '0m 15.5m 0m' },
  },
];

const HOTSPOTS_CONJUNTO = [
  { id: 'c-torre', pos: '0m 18m 0m', titulo: 'La torre artillera', texto: 'Levantada por los Sandoval y Rojas en la segunda mitad del siglo XV sobre el castillo que Pedro I mandó derribar en 1354.' },
  { id: 'c-puerta', pos: '60.5m 10m -16.1m', titulo: 'Puerta del recinto', texto: 'Acceso al recinto con puente levadizo y rastrillo. El trazado de la muralla es aproximado: solo quedan restos.' },
];

type Props = {
  /** Imagen que se ve mientras carga el modelo. */
  poster?: string;
};

export default function Castillo3D({ poster = '/img/castillo/reconstruccion/esquina-sureste.jpg' }: Props): JSX.Element {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mvRef = useRef<HTMLElement & { [k: string]: any }>(null);
  const [activo, setActivo] = useState(false); // JS del visor solicitado
  const [listo, setListo] = useState(false); // web component registrado
  const [primeraCarga, setPrimeraCarga] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [progreso, setProgreso] = useState(0);
  const [error, setError] = useState(false);
  const [modelo, setModelo] = useState<Modelo>('torre');
  const [camara, setCamara] = useState<Camara>(CAMARA_INICIAL.torre);
  const [paso, setPaso] = useState<number | null>(null);
  const [girando, setGirando] = useState(true);
  const [puedeRA, setPuedeRA] = useState(false);
  const [pideRA, setPideRA] = useState(false); // se llegó con #ra (QR del móvil)
  const [srcRA, setSrcRA] = useState(false); // la torre con carteles cargada para entrar en RA
  const [enRA, setEnRA] = useState(false);
  const [movil, setMovil] = useState(false);
  useEffect(() => setMovil(esMovil()), []);
  const precargado = useRef(false);

  const conjunto = modelo === 'conjunto';

  // Carga diferida: el visor se descarga al acercarse a la pantalla (o al llegar con #ra).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (window.location.hash === '#ra') {
      setPideRA(true);
      setActivo(true);
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setActivo(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    // Botón «Ver en tu móvil» de la cabecera de la página
    const irRA = () => {
      setPideRA(true);
      setActivo(true);
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    window.addEventListener('castillo3d:ra', irRA);
    return () => {
      io.disconnect();
      window.removeEventListener('castillo3d:ra', irRA);
    };
  }, []);

  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    import('@google/model-viewer')
      .then((mod: any) => {
        const MV = mod.ModelViewerElement ?? customElements.get('model-viewer');
        if (MV) {
          MV.dracoDecoderLocation = '/modelo3d/draco/';
          // Sin reescalado dinámico: en equipos lentos el visor bajaba la resolución.
          MV.minimumRenderScale = 1;
        }
        if (vivo) setListo(true);
      })
      .catch(() => vivo && setError(true));
    return () => {
      vivo = false;
    };
  }, [activo]);

  // Eventos del web component (se recrea al pasar a «Torre, recinto y cerro» y al volver).
  useEffect(() => {
    const mv = mvRef.current;
    if (!listo || !mv) return;
    const onProgress = (e: any) => setProgreso(Math.round((e.detail?.totalProgress ?? 0) * 100));
    const onLoad = () => {
      setCargando(false);
      setPrimeraCarga(true);
      setPuedeRA(Boolean(mv.canActivateAR));

    };
    const onError = () => setError(true);
    const onAR = (e: any) => {
      const st = e.detail?.status;
      if (st === 'session-started' || st === 'object-placed') {
        setEnRA(true);
        setPideRA(false);
      }
      if (st === 'not-presenting' || st === 'failed') {
        setEnRA(false);
        if (st === 'not-presenting') setSrcRA(false); // de vuelta al modelo del visor
      }
    };
    // Scene Viewer (Android) abre otra app: al volver, el visor recupera su modelo
    const onVisible = () => document.visibilityState === 'visible' && !mv.getAttribute('ar-status')?.includes('session') && setSrcRA(false);
    mv.addEventListener('progress', onProgress);
    mv.addEventListener('load', onLoad);
    mv.addEventListener('error', onError);
    mv.addEventListener('ar-status', onAR);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      mv.removeEventListener('progress', onProgress);
      mv.removeEventListener('load', onLoad);
      mv.removeEventListener('error', onError);
      mv.removeEventListener('ar-status', onAR);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [listo, conjunto]);

  // Vuelo de cámara: se asigna por propiedad para que funcione aunque el atributo no cambie (p. ej.
  // «Recentrar» después de girar a mano, o volver al mismo punto).
  useEffect(() => {
    const mv = mvRef.current;
    if (!mv || !primeraCarga) return;
    mv.cameraTarget = camara.target;
    mv.cameraOrbit = camara.orbit;
    mv.fieldOfView = camara.fov ?? '30deg';
  }, [camara, primeraCarga]);

  // Los cortes se piden al empezar el recorrido o elegir una planta: luego cambian al instante.
  const precargar = useCallback(() => {
    if (precargado.current) return;
    precargado.current = true;
    for (const m of ['planta-0', 'planta-1', 'planta-2', 'planta-3'] as Modelo[]) {
      fetch(MODELOS[m].src).catch(() => undefined);
    }
  }, []);

  const verModelo = (m: Modelo, cam?: Camara) => {
    if (m !== modelo) {
      setCargando(true);
      setProgreso(0);
      setModelo(m);
    }
    setCamara(cam ?? CAMARA_INICIAL[m]);
  };

  const irA = (i: number) => {
    const p = PUNTOS[(i + PUNTOS.length) % PUNTOS.length];
    const idx = PUNTOS.indexOf(p);
    precargar();
    setGirando(false);
    setPaso(idx);
    verModelo(p.modelo, p.cam);
  };

  const elegirPlanta = (m: Modelo) => {
    if (m !== 'torre' && m !== 'conjunto') precargar();
    setPaso(null);
    setGirando(m === 'torre' || m === 'conjunto');
    verModelo(m);
  };

  const encuadrar = () => setCamara({ ...(paso !== null ? PUNTOS[paso].cam : CAMARA_INICIAL[modelo]) });

  const pantallaCompleta = () => {
    const el = wrapRef.current as any;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el);
  };

  // RA: en iPhone, Quick Look abre el USDZ con los carteles (ios-src). En Android se pasa al modelo de RA
  // y se abre el visor de Google (Scene Viewer: moverlo, girarlo, cambiar el tamaño, ver como objeto);
  // si solo hay WebXR, se entra en cuanto carga.
  const abrirRA = () => {
    const mv = mvRef.current;
    if (!mv) return;
    setPideRA(false);
    if (conjunto || esIOS() || srcRA) {
      mv.activateAR?.();
      return;
    }
    mv.src = raGlb(modelo); // ya, sin esperar a React: Scene Viewer recibe esta URL
    setSrcRA(true);
    mv.activateAR?.();
  };

  // Con la torre de RA cargada, los puntos ya van en el modelo como carteles: sin números HTML.
  const actual = paso !== null ? PUNTOS[paso] : null;
  // En la torre entera solo los puntos de fuera (los de dentro se ven al cortarla): en el móvil, todos a
  // la vez se amontonaban. Con el modelo de RA cargado, los puntos ya van en él como carteles.
  const visibles = conjunto || srcRA ? [] : PUNTOS.filter((p) => p.modelo === modelo);
  const src = !conjunto && srcRA ? raGlb(modelo) : MODELOS[modelo].src;

  return (
    <div className={styles.visor} ref={wrapRef}>
      <div className={styles.escena}>
        {listo && !error && (
          <model-viewer
            ref={mvRef}
            key={conjunto ? 'conjunto' : 'torre'}
            // React 18 no pasa className a los web components: tamaño en línea.
            style={{ display: 'block', width: '100%', height: '100%', background: 'transparent' }}
            src={src}
            {...(!conjunto ? { 'ios-src': raUsdz(modelo) } : {})}
            alt="Reconstrucción hipotética en 3D del castillo de Cea (León): torre artillera del siglo XV con cuatro torrecillas en esvástica"
            camera-controls=""
            touch-action="pan-y"
            interaction-prompt="auto"
            {...(girando ? { 'auto-rotate': '' } : {})}
            auto-rotate-delay="1500"
            rotation-per-second="12deg"
            camera-orbit={camara.orbit}
            camera-target={camara.target}
            field-of-view={camara.fov ?? '30deg'}
            min-camera-orbit={conjunto ? 'auto auto 30m' : 'auto auto 8m'}
            max-camera-orbit={conjunto ? 'auto 80deg 320m' : 'auto 84deg 130m'}
            shadow-intensity="1"
            shadow-softness="0.8"
            exposure="1"
            tone-mapping="neutral"
            environment-image="neutral"
            ar=""
            ar-modes="scene-viewer webxr quick-look"
            ar-scale="auto"
            interpolation-decay="90">
            {visibles.map((p) => {
              const n = PUNTOS.indexOf(p) + 1;
              const abierto = paso === n - 1;
              const dentro = modelo === 'torre' && p.modelo !== 'torre';
              return (
                <button
                  key={p.id}
                  type="button"
                  slot={`hotspot-${p.id}`}
                  data-position={p.pos}
                  data-normal="0m 1m 0m"
                  data-visibility-attribute="visible"
                  className={`${styles.hotspot} ${abierto ? styles.hotspotAbierto : ''} ${dentro ? styles.hotspotDentro : ''}`}
                  aria-label={`${n}. ${p.titulo}`}
                  aria-pressed={abierto}
                  onClick={(e) => {
                    e.stopPropagation();
                    irA(n - 1);
                  }}>
                  <span className={styles.hotspotNum}>{n}</span>
                  {/* En RA (WebXR) el panel de abajo no se ve: el texto va junto al número */}
                  <span className={styles.hotspotTarjeta}>
                    <strong>{p.titulo}</strong>
                    <span>{p.texto}</span>
                  </span>
                </button>
              );
            })}
            {conjunto &&
              HOTSPOTS_CONJUNTO.map((h, i) => (
                <button
                  key={h.id}
                  type="button"
                  slot={`hotspot-${h.id}`}
                  data-position={h.pos}
                  data-normal="0m 1m 0m"
                  className={`${styles.hotspot} ${styles.hotspotConTexto}`}
                  aria-label={h.titulo}>
                  <span className={styles.hotspotNum}>{i + 1}</span>
                  <span className={styles.hotspotTarjeta}>
                    <strong>{h.titulo}</strong>
                    <span>{h.texto}</span>
                  </span>
                </button>
              ))}
            {/* El botón de RA es propio (abajo): el del componente queda oculto */}
            <span slot="ar-button" style={{ display: 'none' }} />
          </model-viewer>
        )}

        {/* Cortina de la primera carga, con el render como póster */}
        <div className={`${styles.cortina} ${primeraCarga ? styles.cortinaFuera : ''}`} aria-hidden={primeraCarga}>
          <img src={poster} alt="" className={styles.poster} loading="lazy" />
          <div className={styles.cortinaInfo}>
            {error ? (
              <span>No se ha podido cargar el visor 3D en este navegador.</span>
            ) : (
              <>
                <span className={styles.spinner} aria-hidden="true" />
                <span>Cargando el modelo 3D{progreso > 0 ? ` · ${progreso}%` : '…'}</span>
                <span className={styles.barra}>
                  <span style={{ width: `${progreso}%` }} />
                </span>
              </>
            )}
          </div>
        </div>

        {primeraCarga && cargando && (
          <div className={styles.aviso}>
            <span className={styles.spinner} aria-hidden="true" />
            {MODELOS[modelo].etiqueta}…
          </div>
        )}

        {!conjunto && primeraCarga && modelo !== 'torre' && (
          <div className={styles.chipPlanta}>Cortada por la {MODELOS[modelo].etiqueta.toLowerCase()}</div>
        )}

        {primeraCarga && puedeRA && !enRA && (
          <button type="button" className={styles.botonAR} onClick={abrirRA}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 2l8 4.5v9L12 20l-8-4.5v-9L12 2zm0 2.3L6.2 7.5 12 10.7l5.8-3.2L12 4.3zM5.5 9.2v5.4l5.5 3.1v-5.4L5.5 9.2zm13 0L13 12.3v5.4l5.5-3.1V9.2z" fill="currentColor" />
            </svg>
            {conjunto
              ? 'Verlo en tu espacio (RA)'
              : modelo === 'torre'
                ? 'Verlo en tu espacio, con los 10 puntos'
                : `Verlo en tu espacio: ${MODELOS[modelo].corta.toLowerCase()} cortada`}
          </button>
        )}

        {/* Móvil sin RA en este navegador (Firefox, por ejemplo): cómo verlo */}
        {primeraCarga && !puedeRA && movil && (
          esAndroid() ? (
            <a
              className={styles.botonAR}
              href={`intent://${typeof window !== 'undefined' ? window.location.host + window.location.pathname : ''}#ra#Intent;scheme=https;package=com.android.chrome;end`}>
              Este navegador no tiene RA: ábrelo en Chrome
            </a>
          ) : (
            <span className={`${styles.botonAR} ${styles.botonARinfo}`}>Para verlo en tu espacio, abre esta página en Safari</span>
          )
        )}

        {/* Llegada desde el QR / botón «Ver en tu móvil»: un toque abre la RA */}
        {pideRA && primeraCarga && puedeRA && (
          <button type="button" className={styles.botonRAGrande} onClick={abrirRA}>
            <strong>Toca para poner el castillo en tu espacio</strong>
            <span>Apunta al suelo y muévete alrededor</span>
          </button>
        )}
      </div>

      {/* Plantas */}
      {!conjunto && (
        <div className={styles.plantas} role="tablist" aria-label="Ver la torre por plantas">
          {PLANTAS.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={modelo === m}
              className={modelo === m ? styles.plantaActiva : ''}
              onClick={() => elegirPlanta(m)}>
              {MODELOS[m].corta}
            </button>
          ))}
        </div>
      )}

      {/* Recorrido guiado */}
      {!conjunto && (
        <div className={styles.guia} aria-live="polite">
          {actual ? (
            <>
              <div className={styles.guiaCabecera}>
                <span className={styles.guiaNum}>{(paso ?? 0) + 1}</span>
                <div>
                  <span className={styles.guiaDonde}>
                    Punto {(paso ?? 0) + 1} de {PUNTOS.length} · {MODELOS[actual.modelo].etiqueta}
                  </span>
                  <h3>{actual.titulo}</h3>
                </div>
              </div>
              <p>{actual.texto}</p>
              <div className={styles.guiaBotones}>
                <button type="button" onClick={() => irA((paso ?? 0) - 1)}>
                  ← Anterior
                </button>
                <div className={styles.puntitos}>
                  {PUNTOS.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`${i + 1}. ${p.titulo}`}
                      className={i === paso ? styles.puntitoActivo : ''}
                      onClick={() => irA(i)}
                    />
                  ))}
                </div>
                <button type="button" className={styles.siguiente} onClick={() => irA((paso ?? 0) + 1)}>
                  Siguiente →
                </button>
              </div>
            </>
          ) : (
            <div className={styles.guiaInicio}>
              <div>
                <h3>Recorre la torre por dentro</h3>
                <p>
                  Diez paradas: por dónde se entraba, el sótano, la mazmorra, la escalera escondida en el
                  muro, las torrecillas y la azotea. La torre se corta planta a planta.
                </p>
              </div>
              <button type="button" className={styles.empezar} onClick={() => irA(0)}>
                Empezar el recorrido
              </button>
            </div>
          )}
        </div>
      )}

      <div className={styles.controles}>
        <div className={styles.segmentos} role="tablist" aria-label="Qué mostrar">
          <button type="button" role="tab" aria-selected={!conjunto} className={!conjunto ? styles.segActivo : ''} onClick={() => elegirPlanta('torre')}>
            La torre
          </button>
          <button type="button" role="tab" aria-selected={conjunto} className={conjunto ? styles.segActivo : ''} onClick={() => elegirPlanta('conjunto')}>
            Torre, recinto y cerro
          </button>
        </div>
        <div className={styles.acciones}>
          <button type="button" onClick={() => setGirando((g) => !g)} aria-pressed={girando}>
            {girando ? 'Pausar giro' : 'Girar'}
          </button>
          <button type="button" onClick={encuadrar}>Recentrar</button>
          <button type="button" onClick={pantallaCompleta}>Pantalla completa</button>
        </div>
      </div>
      <p className={styles.ayuda}>
        Arrastra para girar · rueda o pellizco para acercarte · pulsa un número para ir a él
      </p>
    </div>
  );
}
