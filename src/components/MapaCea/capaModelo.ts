/* Capa personalizada de MapLibre que dibuja la reconstrucción 3D del castillo
 * (glTF georreferenciado) con three.js, colocada sobre el terreno del mapa.
 *
 * El .glb sale de modelo-3d/web_v2.py con el origen de georef_v2.json:
 * +X = este, +Y = arriba, -Z = norte, en metros, cota 0 = suelo junto a la torre.
 *
 * El modelo se descarga una sola vez: al cambiar de mapa base (setStyle) MapLibre quita las capas
 * personalizadas y hay que volver a añadirlas; la escena ya cargada se reutiliza.
 */
import type { CustomLayerInterface, LngLatLike, Map as MapaML } from 'maplibre-gl';

export const ORIGEN_MODELO: [number, number] = [-5.0145644, 42.4635992];
const MESETA: [number, number] = [-5.0145644 + 12 / 82130, 42.4635992 + 3 / 111320];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let escenaCache: Promise<{ THREE: any; modelo: any }> | null = null;

function cargarEscena(url: string, draco: string) {
  if (!escenaCache) {
    escenaCache = Promise.all([
      import('three'),
      // @ts-ignore — módulos de ejemplo de three sin tipos
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      // @ts-ignore
      import('three/examples/jsm/loaders/DRACOLoader.js'),
    ]).then(
      ([THREE, { GLTFLoader }, { DRACOLoader }]) =>
        new Promise((resolve, reject) => {
          const dracoLoader = new DRACOLoader();
          dracoLoader.setDecoderPath(draco);
          const loader = new GLTFLoader();
          loader.setDRACOLoader(dracoLoader);
          loader.load(
            url,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (gltf: any) => {
              dracoLoader.dispose();
              resolve({ THREE, modelo: gltf.scene });
            },
            undefined,
            reject,
          );
        }),
    );
    escenaCache.catch(() => (escenaCache = null));
  }
  return escenaCache;
}

// Un único renderer de three por mapa: crear otro sobre el mismo contexto WebGL (al volver a añadir
// la capa tras cambiar de mapa base) dejaba el mapa en blanco.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const porMapa = new WeakMap<MapaML, { renderer: any; scene: any; camera: any }>();

type Opciones = {
  maplibregl: typeof import('maplibre-gl');
  url: string;
  draco: string;
  alCargar?: () => void;
  alFallar?: (e: unknown) => void;
};

export function crearCapaModelo({ maplibregl, url, draco, alCargar, alFallar }: Opciones): CustomLayerInterface {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let THREE: any, renderer: any, scene: any, camera: any, rotX: any, matriz: any, local: any, escalaV: any;
  let mapa: MapaML | undefined;
  const origen: LngLatLike = ORIGEN_MODELO;

  return {
    id: 'castillo-3d',
    type: 'custom',
    renderingMode: '3d',

    onAdd(map, gl) {
      mapa = map;
      cargarEscena(url, draco)
        .then(({ THREE: T, modelo }) => {
          THREE = T;
          rotX = new THREE.Matrix4().makeRotationX(Math.PI / 2);
          matriz = new THREE.Matrix4();
          local = new THREE.Matrix4();
          escalaV = new THREE.Vector3();
          let st = porMapa.get(map);
          if (!st) {
            const sc = new THREE.Scene();
            // Luz clara de mediodía desde el sur más un cielo suave: la piedra se lee bien de lejos
            sc.add(new THREE.HemisphereLight(0xfff8ee, 0x8a7458, 2.6));
            const sol = new THREE.DirectionalLight(0xffffff, 2.6);
            sol.position.set(-40, 120, 90);
            sc.add(sol);
            const r = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
            r.autoClear = false;
            r.outputColorSpace = THREE.SRGBColorSpace;
            // Filtrado anisótropo: la fábrica vista en escorzo no hace muaré
            const aniso = r.capabilities.getMaxAnisotropy();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            modelo.traverse((o: any) => {
              const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
              for (const m of mats) for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = aniso;
            });
            sc.add(modelo);
            st = { renderer: r, scene: sc, camera: new THREE.Camera() };
            porMapa.set(map, st);
          }
          ({ renderer, scene, camera } = st);
          map.triggerRepaint();
          alCargar?.();
        })
        .catch((e) => alFallar?.(e));
    },

    render(_gl, args) {
      if (!renderer || !mapa) return;
      // La cota del modelo (su 0 es el suelo junto a la torre) se toma en la meseta, a unos 12 m al
      // este: justo en la torre el relieve del mapa (celdas de ~10 m) mezcla la cota con la del
      // cortado y el castillo quedaba hundido, con los lienzos del este enterrados.
      const elev = Math.max(mapa.queryTerrainElevation(origen) ?? 0, mapa.queryTerrainElevation(MESETA) ?? 0);
      const mc = maplibregl.MercatorCoordinate.fromLngLat(origen, elev);
      const s = mc.meterInMercatorCoordinateUnits();
      local
        .makeTranslation(mc.x, mc.y, mc.z)
        .scale(escalaV.set(s, -s, s))
        .multiply(rotX);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const a: any = args;
      matriz.fromArray(a.defaultProjectionData?.mainMatrix ?? a.modelViewProjectionMatrix ?? a);
      camera.projectionMatrix = matriz.multiply(local);
      renderer.resetState();
      renderer.render(scene, camera);
    },

    onRemove() {
      // Se conserva todo (renderer, escena y modelo) para cuando se vuelva a añadir la capa.
      renderer = undefined;
    },
  };
}
