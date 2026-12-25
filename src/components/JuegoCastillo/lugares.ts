/* Lugares del paseo por el castillo (/explorar): qué cartel sale en cada sitio y adónde se puede ir.
 * Los textos salen de los puntos del visor 3D (Castillo3D) y de docs/castillo/plantas-3d.md. */
import * as THREE from 'three';
import { T, aPlano, rumbo } from './mundo';

export type Lugar = { id: string; titulo: string; texto: string };

export const LUGARES: Lugar[] = [
  { id: 'camino', titulo: 'El camino', texto: 'Por el este la ladera es más suave y por aquí se subía al castillo. Un foso cortaba el paso delante de la muralla.' },
  { id: 'puerta', titulo: 'La puerta del recinto', texto: 'Puente levadizo, rastrillo y dos torres. De la muralla solo quedan restos: su trazado es aproximado.' },
  { id: 'patio', titulo: 'El patio de armas', texto: 'El gran espacio entre la muralla y la torre. En la reconstrucción, la guardia acampa aquí, alrededor de la hoguera.' },
  { id: 'torre', titulo: 'Al pie de la torre', texto: 'Muros de más de dos metros de grueso y cuatro torrecillas que giran como un molinete. Sus troneras cubren el pie de la torre desde el flanco.' },
  { id: 'puerta-alta', titulo: 'La puerta en alto', texto: 'Se entraba por el primer piso, a 3,2 m del suelo, con una escalera de madera que se podía retirar. Sin ella, la torre quedaba cerrada.' },
  { id: 'estancia', titulo: 'La estancia principal', texto: 'La sala grande, de doble altura: la bóveda cierra a casi 11 m. Aquí están la mesa de la guardia y la escalera que sube por dentro del muro.' },
  { id: 'sotano', titulo: 'El sótano', texto: 'Una sala abovedada de 12 × 6 m, casi a oscuras. Guardaba el grano, el vino y la munición.' },
  { id: 'mazmorra', titulo: 'La mazmorra', texto: 'No tiene puerta: solo se bajaba por la trampilla. El preso recuerda a García de Navarra, encadenado en Cea por su hermano Fernando I hacia 1053, en el castillo anterior a esta torre.' },
  { id: 'escalera', titulo: 'La escalera del muro', texto: 'Un tramo recto y muy empinado, metido en el grueso del muro. Se subía de uno en uno, sin asomarse a la sala.' },
  { id: 'torrecilla', titulo: 'Una torrecilla', texto: 'Cámaras de tiro. Por sus saeteras y troneras se disparaba a quien se acercara al muro vecino.' },
  { id: 'alto', titulo: 'El piso alto', texto: 'La estancia superior, más baja que la principal. Sus ventanas son pequeñas por fuera y se abren en cuña por dentro.' },
  { id: 'azotea', titulo: 'La azotea', texto: 'Una terraza almenada a 15,5 m. Desde aquí se vigilaban la vega del Cea y el camino.' },
];

type Parada = { id: string; p: () => THREE.Vector3; giro: number };
const hacia = (x0: number, z0: number, x1: number, z1: number) => Math.atan2(x1 - x0, z1 - z0);

export const PARADAS: Parada[] = [
  { id: 'camino', p: () => new THREE.Vector3(68.6, 0, -4.2), giro: hacia(68.6, -4.2, 58.4, -19.4) },
  { id: 'patio', p: () => new THREE.Vector3(40, 0, -13), giro: hacia(40, -13, 0, 0) },
  { id: 'puerta-alta', p: () => T(9.6, -7.6), giro: rumbo(-1, 0.25) },
  { id: 'sotano', p: () => T(-3.6, 0, 0), giro: rumbo(1, 0) },
  { id: 'estancia', p: () => T(-4.6, 0.6, 3.2), giro: rumbo(1, -0.1) },
  { id: 'mazmorra', p: () => T(-11.2, 3.6, 0), giro: rumbo(1, -0.7) },
  { id: 'alto', p: () => T(-2.3, -1.4, 11.4), giro: rumbo(1, 0.3) },
  { id: 'azotea', p: () => T(-1, 1.5, 15.5), giro: rumbo(1, -0.4) },
];

export function lugarEn(p: THREE.Vector3, enTorre: boolean): string {
  const q = aPlano(p);
  if (enTorre) {
    if (p.y > 15) return 'azotea';
    if (q.x < -8.6 && p.y < 2.4) return 'mazmorra';
    if (Math.abs(q.x) > 8.6 || Math.abs(q.y) > 5.2) return 'torrecilla';
    if (q.y < -3.5 && p.y > 3.7 && p.y < 11) return 'escalera';
    return p.y < 2.4 ? 'sotano' : p.y < 10.6 ? 'estancia' : 'alto';
  }
  if (q.y < -5 && q.y > -9 && q.x > 0 && q.x < 10.5) return 'puerta-alta';
  if (Math.hypot(p.x, p.z) < 17) return 'torre';
  if (Math.hypot(p.x - 60, p.z + 17) < 7) return 'puerta';
  // La muralla del este corre de (44,5, −46,8) a (65, −18,2) y de ahí a (55,1, −11,6) y (−3,6, 34,3)
  const fuera = (p.x - 65) * 28.6 - (p.z + 18.2) * 20.5 > 0 || (p.x - 55.1) * 45.9 + (p.z + 11.6) * 58.7 > 0;
  return fuera ? 'camino' : 'patio';
}
