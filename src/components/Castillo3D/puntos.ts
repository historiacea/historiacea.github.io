/* Los 10 puntos del recorrido por la torre: los usan el visor 3D (Castillo3D) y el paseo a pie
 * (JuegoCastillo, /explorar), para que en los dos se cuente lo mismo con los mismos números.
 * Coordenadas: metros, glTF Y-arriba, +X = este, −Z = norte, origen en el centro de la torre. */

export type Modelo = 'torre' | 'planta-0' | 'planta-1' | 'planta-2' | 'planta-3' | 'conjunto';
export type Camara = { orbit: string; target: string; fov?: string };

export type Punto = {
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
