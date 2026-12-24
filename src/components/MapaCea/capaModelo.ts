/* Capa personalizada de MapLibre que dibuja la reconstrucción 3D del castillo
 * (glTF georreferenciado) con three.js, colocada sobre el terreno del mapa.
 *
 * El .glb sale de modelo-3d/web_v2.py con el origen de georef_v2.json:
 * +X = este, +Y = arriba, -Z = norte, en metros, cota 0 = suelo junto a la torre.
 */
import type { Map as MapaML, CustomLayerInterface, LngLatLike } from 'maplibre-gl';

export const ORIGEN_MODELO: [number, number] = [-5.0145644, 42.4635992];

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
      Promise.all([
        import('three'),
        // @ts-ignore — módulos de ejemplo de three sin tipos
        import('three/examples/jsm/loaders/GLTFLoader.js'),
        // @ts-ignore
        import('three/examples/jsm/loaders/DRACOLoader.js'),
      ])
        .then(([T, { GLTFLoader }, { DRACOLoader }]) => {
          THREE = T;
          camera = new THREE.Camera();
          scene = new THREE.Scene();
          rotX = new THREE.Matrix4().makeRotationX(Math.PI / 2);
          matriz = new THREE.Matrix4();
          local = new THREE.Matrix4();
          escalaV = new THREE.Vector3();

          // Luz de tarde, desde el suroeste, más un cielo suave
          scene.add(new THREE.HemisphereLight(0xfff6e8, 0x6b5a44, 1.7));
          const sol = new THREE.DirectionalLight(0xffffff, 2.2);
          sol.position.set(-60, 90, 70);
          scene.add(sol);

          renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
          renderer.autoClear = false;
          renderer.outputColorSpace = THREE.SRGBColorSpace;

          const dracoLoader = new DRACOLoader();
          dracoLoader.setDecoderPath(draco);
          const loader = new GLTFLoader();
          loader.setDRACOLoader(dracoLoader);
          loader.load(
            url,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (gltf: any) => {
              // Filtrado anisótropo: la fábrica vista en escorzo no hace muaré
              const aniso = renderer.capabilities.getMaxAnisotropy();
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              gltf.scene.traverse((o: any) => {
                const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
                for (const m of mats) for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = aniso;
              });
              scene.add(gltf.scene);
              dracoLoader.dispose();
              map.triggerRepaint();
              alCargar?.();
            },
            undefined,
            (e: unknown) => alFallar?.(e),
          );
        })
        .catch((e) => alFallar?.(e));
    },

    render(_gl, args) {
      if (!renderer || !mapa) return;
      // La elevación del terreno llega (y se afina) según cargan las teselas DEM.
      const elev = mapa.queryTerrainElevation(origen) ?? 0;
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
      renderer?.dispose();
    },
  };
}
