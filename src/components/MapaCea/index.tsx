import { useEffect, useRef, useState } from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import 'maplibre-gl/dist/maplibre-gl.css';
import styles from './styles.module.css';
import { crearCapaModelo } from './capaModelo';

const MAPTILER_KEY = 'lHhxlYuJjTH7DBRZ3lUu';

// Coordenadas de Cea (León) — posición del castillo como referencia del pueblo.
const CEA: [number, number] = [-5.014586, 42.463532];

// Coordenadas exactas del castillo (torre).
const CASTILLO: [number, number] = [-5.014586, 42.463532];

// Perímetro del recinto: el trazado de la muralla del modelo 3D (castillo_cea_v2.py, WALL_PTS); por el
// lado del río va por el borde del cortado, rodeando la torre por el oeste.
const AREA_CASTILLO: [number, number][] = [
  [-5.0149175, 42.4635723],
  [-5.0148384, 42.4636172],
  [-5.0148201, 42.4636890],
  [-5.0147349, 42.4637295],
  [-5.0145571, 42.4637690],
  [-5.0144000, 42.4638148],
  [-5.0142600, 42.4638462],
  [-5.0141261, 42.4639154],
  [-5.0140226, 42.4640196],
  [-5.0137730, 42.4637627],
  [-5.0138935, 42.4637034],
  [-5.0146082, 42.4632911],
  [-5.0149175, 42.4635723], // cierre
];

type Marcador = { lng: number; lat: number; titulo: string; color?: string };

type Props = {
  lng?: number;
  lat?: number;
  zoom?: number;
  pitch?: number;
  bearing?: number;
  alto?: number;
  marcadores?: Marcador[];
  mostrarCastillo?: boolean;
  /** Dibuja la reconstrucción 3D del castillo colocada sobre el mapa. */
  modelo3d?: boolean;
  /** Mapa base al empezar (con selector Mapa/Satélite). */
  base?: Base;
  /** Entrada animada: empieza lejos y vuela hasta el castillo cuando el modelo está listo. */
  vuelo?: boolean;
};

type Base = 'mapa' | 'satelite';
// Un solo estilo (topográfico) y el satélite como capa ráster dentro de él, bajo calles y nombres:
// cambiar de estilo con setStyle dejaba el mapa en blanco al llevar relieve 3D y el modelo.
const ESTILO = `https://api.maptiler.com/maps/outdoor-v2/style.json?key=${MAPTILER_KEY}`;
const SATELITE = `https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=${MAPTILER_KEY}`;

export default function MapaCea({
  lng = CEA[0],
  lat = CEA[1],
  zoom = 13.5,
  pitch = 55,
  bearing = -12,
  alto = 440,
  marcadores = [],
  mostrarCastillo = false,
  modelo3d = false,
  base: baseInicial = 'satelite',
  vuelo = false,
}: Props): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<import('maplibre-gl').Map>();
  const [estadoModelo, setEstadoModelo] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [verModelo, setVerModelo] = useState(true);
  const [base, setBase] = useState<Base>(baseInicial);
  const verModeloRef = useRef(true);
  const baseRef = useRef<Base>(baseInicial);
  const urlModelo = useBaseUrl('/modelo3d/castillo-cea-mapa.glb');
  const urlDraco = useBaseUrl('/modelo3d/draco/');

  useEffect(() => {
    let map: import('maplibre-gl').Map | undefined;
    let cancelado = false;

    import('maplibre-gl').then((maplibregl) => {
      if (cancelado || !ref.current) return;

      map = new maplibregl.Map({
        container: ref.current,
        style: ESTILO,
        // Con vuelo, empieza alejado (el pueblo y la vega) y luego se acerca al castillo
        center: vuelo ? [lng + 0.004, lat - 0.003] : [lng, lat],
        zoom: vuelo ? zoom - 2.6 : zoom,
        pitch: vuelo ? 35 : pitch,
        bearing: vuelo ? bearing - 40 : bearing,
        maxPitch: 80,
        attributionControl: { compact: true },
        // El modelo se dibuja con su propio antialias sobre el lienzo del mapa
        canvasContextAttributes: modelo3d ? { antialias: true } : undefined,
      });
      mapaRef.current = map;

      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
      map.scrollZoom.disable();
      map.on('click', () => map?.scrollZoom.enable());

      let volado = false;
      const volar = () => {
        if (!vuelo || volado || !map) return;
        volado = true;
        map.flyTo({ center: [lng, lat], zoom, pitch, bearing, duration: 5200, curve: 1.2, essential: true });
      };

      // Todo lo que va sobre el mapa base: se vuelve a poner cada vez que cambia el estilo
      // (setStyle quita fuentes, capas y relieve).
      map.on('style.load', () => {
        // Satélite bajo la primera capa de líneas o rótulos (queda como un «híbrido»)
        const antes = map!.getStyle().layers.find((l) => l.type === 'line' || l.type === 'symbol')?.id;
        map!.addSource('satelite', { type: 'raster', url: SATELITE, tileSize: 256 });
        map!.addLayer(
          { id: 'satelite', type: 'raster', source: 'satelite', layout: { visibility: baseRef.current === 'satelite' ? 'visible' : 'none' } },
          antes,
        );
        map!.addSource('terrain-dem', {
          type: 'raster-dem',
          url: `https://api.maptiler.com/tiles/terrain-rgb-v2/tiles.json?key=${MAPTILER_KEY}`,
          tileSize: 256,
        });
        // Con el modelo 3D el relieve va a escala real para que asiente en su cerro
        map!.setTerrain({ source: 'terrain-dem', exaggeration: modelo3d ? 1 : 1.8 });

        if (mostrarCastillo) {
          map!.addSource('castillo-area', {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [AREA_CASTILLO] }, properties: {} },
          });
          map!.addLayer({
            id: 'castillo-fill',
            type: 'fill',
            source: 'castillo-area',
            paint: { 'fill-color': '#9a3b3f', 'fill-opacity': modelo3d ? 0 : 0.2 },
          });
          map!.addLayer({
            id: 'castillo-border',
            type: 'line',
            source: 'castillo-area',
            paint: { 'line-color': '#9a3b3f', 'line-width': 2.5, 'line-dasharray': [4, 2] },
          });
        }

        if (modelo3d) {
          map!.addLayer(
            crearCapaModelo({
              maplibregl,
              url: urlModelo,
              draco: urlDraco,
              alCargar: () => {
                if (cancelado) return;
                setEstadoModelo('listo');
                if (!verModeloRef.current) map!.setLayoutProperty('castillo-3d', 'visibility', 'none');
                setTimeout(volar, 600);
              },
              alFallar: (e) => {
                console.error('Modelo 3D del mapa:', e);
                if (!cancelado) setEstadoModelo('error');
              },
            }),
          );
        }
      });

      // Marcador con icono PNG
      function crearIcono(lngLat: [number, number], popup: string) {
        const el = document.createElement('div');
        el.style.cssText = 'width:42px;height:42px;cursor:pointer;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.6))';
        const img = document.createElement('img');
        img.src = '/img/marker-castillo.png';
        img.style.cssText = 'width:100%;height:100%;object-fit:contain';
        el.appendChild(img);
        new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat(lngLat)
          .setPopup(new maplibregl.Popup({ offset: 24 }).setHTML(popup))
          .addTo(map!);
      }

      if (mostrarCastillo && !modelo3d) {
        crearIcono(
          CASTILLO,
          `<strong>Castillo de Cea</strong><br>
          <span style="font-size:0.82rem;color:#666">Torre artillera · siglo XV</span><br>
          <a href="https://www.google.com/maps?q=42.463532,-5.014586" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;margin-top:6px;font-size:0.8rem;color:#9a3b3f;font-weight:600">
            📍 Ver en Google Maps
          </a>`
        );
      } else if (!modelo3d) {
        crearIcono(
          CEA,
          `<strong>Cea</strong> · León<br>
          <a href="https://www.google.com/maps?q=42.4668,-5.0064" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;margin-top:6px;font-size:0.8rem;color:#9a3b3f;font-weight:600">
            📍 Ver en Google Maps
          </a>`
        );
      }

      for (const m of marcadores) {
        new maplibregl.Marker({ color: m.color ?? '#a9852f' })
          .setLngLat([m.lng, m.lat])
          .setPopup(new maplibregl.Popup({ offset: 24 }).setHTML(`<strong>${m.titulo}</strong>`))
          .addTo(map);
      }
    });

    return () => {
      cancelado = true;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cambiarBase(b: Base) {
    if (b === base) return;
    setBase(b);
    baseRef.current = b;
    const map = mapaRef.current;
    if (map?.getLayer('satelite')) map.setLayoutProperty('satelite', 'visibility', b === 'satelite' ? 'visible' : 'none');
  }

  function alternarModelo() {
    const map = mapaRef.current;
    const nuevo = !verModelo;
    setVerModelo(nuevo);
    verModeloRef.current = nuevo;
    if (map?.getLayer('castillo-3d')) {
      map.setLayoutProperty('castillo-3d', 'visibility', nuevo ? 'visible' : 'none');
    }
  }

  return (
    <div className={styles.marco} style={{ height: alto }}>
      <div ref={ref} className={styles.mapa} />
      <div className={styles.bases} role="tablist" aria-label="Mapa base">
        {(['mapa', 'satelite'] as Base[]).map((b) => (
          <button key={b} type="button" role="tab" aria-selected={base === b} className={base === b ? styles.baseActiva : ''} onClick={() => cambiarBase(b)}>
            {b === 'mapa' ? 'Mapa' : 'Satélite'}
          </button>
        ))}
      </div>
      {modelo3d && (
        <div className={styles.panelModelo}>
          {estadoModelo === 'cargando' && <span className={styles.aviso}>Cargando la reconstrucción…</span>}
          {estadoModelo === 'error' && <span className={styles.aviso}>No se pudo cargar el modelo 3D</span>}
          {estadoModelo === 'listo' && (
            <button type="button" className={styles.boton} onClick={alternarModelo} aria-pressed={verModelo}>
              {verModelo ? 'Ver solo el estado actual' : 'Ver la reconstrucción'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
