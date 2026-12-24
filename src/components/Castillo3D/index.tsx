import { useEffect, useRef, useState } from 'react';
import styles from './styles.module.css';

/**
 * Visor 3D de la reconstrucción del castillo (web component <model-viewer>).
 *
 * - El JS del visor (~1 MB, incluye three.js) solo se descarga cuando el
 *   bloque se acerca a la pantalla: no penaliza la carga de la página.
 * - Los .glb van comprimidos con Draco y el decodificador se sirve desde
 *   /modelo3d/draco/ (sin peticiones a terceros).
 * - Los .glb se generan desde ../modelo-3d con Blender (ver README del modelo).
 *
 * Coordenadas de las anotaciones: metros, glTF Y-arriba, +X = este,
 * -Z = norte, con el origen en el centro de la torre.
 */

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': any;
    }
  }
}

type Hotspot = { id: string; pos: string; normal?: string; titulo: string; texto: string };

const VISTAS = {
  torre: {
    etiqueta: 'La torre',
    src: '/modelo3d/castillo-cea-torre.glb',
    orbit: '35deg 74deg 84m',
    target: '0m 9.5m 0m',
    minOrbit: 'auto auto 20m',
    maxOrbit: 'auto 82deg 120m',
    hotspots: [
      { id: 'puerta', pos: '-4.9m 4.8m 2.4m', titulo: 'Puerta elevada', texto: 'La entrada quedaba en alto y se subía por una escalera de madera que podía retirarse. La reconstrucción la pone en la cara oeste; el diagnóstico de 2015 la sitúa en la este, sobre la puerta baja.' },
      { id: 'torrecilla', pos: '-0.1m 17.6m 12.7m', titulo: 'Torrecillas en esvástica', texto: 'Cuatro torrecillas de unos 4 × 4 m salen de las esquinas girando como un molinete: así cada una barre con su fuego la cara vecina.' },
      { id: 'terraza', pos: '2m 16.6m 1m', titulo: 'Terraza almenada', texto: 'Sobre tres niveles abovedados, una terraza a cielo abierto con las almenas a unos 16,4 m del suelo interior.' },
    ] as Hotspot[],
  },
  conjunto: {
    etiqueta: 'Torre, recinto y cerro',
    src: '/modelo3d/castillo-cea-conjunto.glb',
    orbit: '30deg 62deg 175m',
    target: '18m 2m -6m',
    minOrbit: 'auto auto 30m',
    maxOrbit: 'auto 80deg 320m',
    hotspots: [
      { id: 'torre', pos: '0m 18m 0m', titulo: 'La torre artillera', texto: 'Levantada por los Sandoval y Rojas en la segunda mitad del siglo XV sobre el castillo que Pedro I mandó derribar en 1354.' },
      { id: 'puerta-ext', pos: '60.5m 10m -16.1m', titulo: 'Puerta del recinto', texto: 'Acceso al recinto con puente levadizo y rastrillo. El trazado de la muralla es aproximado: solo quedan restos.' },
    ] as Hotspot[],
  },
} as const;

type Vista = keyof typeof VISTAS;

type Props = {
  /** Imagen que se ve mientras carga el modelo. */
  poster?: string;
};

export default function Castillo3D({ poster = '/img/castillo/reconstruccion/esquina-sureste.jpg' }: Props): JSX.Element {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mvRef = useRef<HTMLElement & { [k: string]: any }>(null);
  const [activo, setActivo] = useState(false); // JS del visor solicitado
  const [listo, setListo] = useState(false); // web component registrado
  const [cargado, setCargado] = useState(false); // modelo pintado
  const [progreso, setProgreso] = useState(0);
  const [vista, setVista] = useState<Vista>('torre');
  const [girando, setGirando] = useState(true);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [error, setError] = useState(false);

  // Carga diferida: el visor se descarga al acercarse a la pantalla.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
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
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    import('@google/model-viewer')
      .then((mod: any) => {
        const MV = mod.ModelViewerElement ?? customElements.get('model-viewer');
        if (MV) {
          MV.dracoDecoderLocation = '/modelo3d/draco/';
          // Sin reescalado dinámico: en equipos lentos el visor bajaba la
          // resolución y el modelo se veía diminuto en una esquina.
          MV.minimumRenderScale = 1;
        }
        if (vivo) setListo(true);
      })
      .catch(() => vivo && setError(true));
    return () => {
      vivo = false;
    };
  }, [activo]);

  // Eventos del web component.
  useEffect(() => {
    const mv = mvRef.current;
    if (!listo || !mv) return;
    const onProgress = (e: any) => setProgreso(Math.round((e.detail?.totalProgress ?? 0) * 100));
    const onLoad = () => setCargado(true);
    const onError = () => setError(true);
    mv.addEventListener('progress', onProgress);
    mv.addEventListener('load', onLoad);
    mv.addEventListener('error', onError);
    return () => {
      mv.removeEventListener('progress', onProgress);
      mv.removeEventListener('load', onLoad);
      mv.removeEventListener('error', onError);
    };
    // key={vista} crea un <model-viewer> nuevo en cada vista: hay que volver a escuchar
    // sus eventos o la cortina de carga no se retira nunca.
  }, [listo, vista]);

  const cambiarVista = (v: Vista) => {
    if (v === vista) return;
    setCargado(false);
    setProgreso(0);
    setAbierto(null);
    setVista(v);
  };

  const encuadrar = () => {
    const mv = mvRef.current;
    if (!mv) return;
    mv.cameraOrbit = VISTAS[vista].orbit;
    mv.cameraTarget = VISTAS[vista].target;
    mv.fieldOfView = 'auto';
  };

  const pantallaCompleta = () => {
    const el = wrapRef.current as any;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el);
  };

  const v = VISTAS[vista];

  return (
    <div className={styles.visor} ref={wrapRef}>
      <div className={styles.escena}>
        {listo && !error && (
          <model-viewer
            ref={mvRef}
            key={vista}
            // React 18 no pasa className a los web components: tamaño en línea.
            style={{ display: 'block', width: '100%', height: '100%', background: 'transparent' }}
            src={v.src}
            alt="Reconstrucción hipotética en 3D del castillo de Cea (León): torre artillera del siglo XV con cuatro torrecillas en esvástica"
            camera-controls=""
            touch-action="pan-y"
            interaction-prompt="auto"
            {...(girando ? { 'auto-rotate': '' } : {})}
            auto-rotate-delay="1500"
            rotation-per-second="12deg"
            camera-orbit={v.orbit}
            camera-target={v.target}
            min-camera-orbit={v.minOrbit}
            max-camera-orbit={v.maxOrbit}
            field-of-view="30deg"
            shadow-intensity="1"
            shadow-softness="0.8"
            exposure="1"
            tone-mapping="neutral"
            environment-image="neutral"
            ar=""
            ar-modes="webxr scene-viewer quick-look"
            interpolation-decay="120">
            {v.hotspots.map((h, i) => (
              <button
                key={h.id}
                type="button"
                slot={`hotspot-${h.id}`}
                data-position={h.pos}
                data-normal={h.normal ?? '0m 1m 0m'}
                data-visibility-attribute="visible"
                className={`${styles.hotspot} ${abierto === h.id ? styles.hotspotAbierto : ''}`}
                aria-expanded={abierto === h.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setAbierto(abierto === h.id ? null : h.id);
                  setGirando(false);
                }}>
                <span className={styles.hotspotNum}>{i + 1}</span>
                <span className={styles.hotspotTarjeta}>
                  <strong>{h.titulo}</strong>
                  <span>{h.texto}</span>
                </span>
              </button>
            ))}
            <button slot="ar-button" type="button" className={styles.botonAR}>
              Ver en tu entorno (RA)
            </button>
          </model-viewer>
        )}

        {/* Cortina de carga con el render como póster */}
        <div className={`${styles.cortina} ${cargado ? styles.cortinaFuera : ''}`} aria-hidden={cargado}>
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
      </div>

      <div className={styles.controles}>
        <div className={styles.segmentos} role="tablist" aria-label="Qué mostrar">
          {(Object.keys(VISTAS) as Vista[]).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={vista === k}
              className={vista === k ? styles.segActivo : ''}
              onClick={() => cambiarVista(k)}>
              {VISTAS[k].etiqueta}
            </button>
          ))}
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
        Arrastra para girar · rueda o pellizco para acercarte · pulsa los números para saber más
      </p>
    </div>
  );
}
