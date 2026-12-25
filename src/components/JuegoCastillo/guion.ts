/* Guion de «El rey cautivo», el juego del castillo de Cea.
 *
 * Todo el texto del juego está aquí: se puede corregir sin tocar el motor.
 *
 * Base histórica: la Historia Silense cuenta que Fernando I, enfermo, recibió la visita de su
 * hermano García Sánchez III de Navarra y «llevado por la ira» mandó «ponerlo en cadenas en Cea»;
 * a los pocos días García escapó con unos caballeros preparados en secreto. Ver
 * docs/castillo/leyendas.md. El protagonista, Munia, el monje, el mozo y el alcaide son inventados.
 */

export type Linea = { quien: string; texto: string };

export const TITULO = 'El rey cautivo';
export const SUBTITULO = 'Una aventura en el castillo de Cea';

export const PROLOGO: string[] = [
  'Hacia el año 1053. Dos hermanos se reparten los reinos: Fernando reina en León; García, en Navarra.',
  'Fernando cae enfermo y García acude a visitarlo. Al verlo, «llevado por la ira», Fernando manda encadenarlo en el castillo de Cea.',
  'Eres Fortún, caballero navarro. Unos pocos fieles esperan escondidos con caballos. Solo falta que alguien entre a por el rey.',
];

export const OBJETIVOS = {
  aldeana: 'Habla con la mujer del camino',
  puerta: 'Vence a los guardias de la puerta',
  monje: 'Busca al monje en el patio de armas',
  carcelero: 'Entra en la torre y quítale la llave al carcelero',
  trampilla: 'Baja a la mazmorra por la trampilla',
  rey: 'Libera al rey García',
  subir: 'Sube por la soga con el rey',
  azotea: 'Huye con el rey hasta la azotea',
  alcaide: 'Vence al alcaide',
  soga: 'Salta desde las almenas con la soga',
  caballos: 'Corre hacia los caballos',
} as const;

export const DIALOGOS: Record<string, Linea[]> = {
  aldeana: [
    { quien: 'Munia', texto: '¡Chist! Tú no eres de Cea. Vienes por el rey navarro, ¿verdad?' },
    { quien: 'Fortún', texto: 'Soy Fortún. ¿Sigue vivo mi señor?' },
    { quien: 'Munia', texto: 'Vivo y encadenado. Lo trajo su propio hermano, el rey Fernando. Lo tienen en lo más hondo de la torre.' },
    { quien: 'Munia', texto: 'Dos guardias cierran la puerta. Si pasas, busca al monje de Sahagún junto a la hoguera. Es de fiar.' },
  ],
  aldeana2: [{ quien: 'Munia', texto: 'Cruza el puente, y que San Facundo te guarde.' }],
  monje: [
    { quien: 'Fray Vela', texto: 'La paz sea contigo, hijo. Le llevo el pan al preso cada mañana. Sabía que alguien vendría.' },
    { quien: 'Fray Vela', texto: 'A su celda solo se baja por una trampilla, y no tiene escala. Toma esta soga: la vas a necesitar dos veces.' },
    { quien: 'Fortún', texto: '¿Dos veces?' },
    { quien: 'Fray Vela', texto: 'Para bajar a por él… y para salir. La puerta alta de la torre está al otro lado, subiendo la escalera de madera. La llave la guarda el carcelero.' },
    { quien: 'Fray Vela', texto: 'Come un poco de pan antes. Y ten cuidado: Fernando está hoy en el castillo.' },
  ],
  monje2: [{ quien: 'Fray Vela', texto: 'La puerta alta está en la otra cara de la torre. Rodéala por el camino.' }],
  mozo: [
    { quien: 'Mozo', texto: 'Yo no he visto nada, señor. Yo solo cuido la paja.' },
    { quien: 'Mozo', texto: 'Pero dicen que en Nájera fue García quien quiso prender a Fernando. Entre hermanos, vaya usted a saber quién empezó.' },
  ],
  rey: [
    { quien: 'Rey García', texto: '¿Quién anda ahí? Si te manda mi hermano, dile que no pienso suplicar.' },
    { quien: 'Fortún', texto: 'Soy Fortún, señor. Vengo a llevaros a casa.' },
    { quien: 'Rey García', texto: '¡Fortún! Vine a verlo enfermo, como hermano, y me recibió con cadenas.' },
    { quien: 'Rey García', texto: 'Rompe estos hierros. ¿Tienes un plan para salir?' },
    { quien: 'Fortún', texto: 'Una soga, señor. Y unos caballos esperando al pie de la torre.' },
  ],
  alarma: [
    { quien: 'Un guardia', texto: '¡El preso! ¡Se escapa el navarro! ¡Atrancad las puertas!' },
    { quien: 'Rey García', texto: 'Nos cierran la salida. Solo queda subir: la escalera del muro lleva hasta arriba.' },
  ],
  fernando: [
    { quien: 'Rey Fernando', texto: 'Hermano. Te vas sin despedirte.' },
    { quien: 'Rey García', texto: 'Vine a tu lecho de enfermo, Fernando, y me echaste a un pozo.' },
    { quien: 'Rey Fernando', texto: 'En Nájera quisiste hacer lo mismo conmigo. ¿Creías que lo había olvidado?' },
    { quien: 'Rey Fernando', texto: 'Alcaide, devuélvelo a su celda. Al otro, no hace falta que lo guardes.' },
  ],
  vencido: [
    { quien: 'Rey Fernando', texto: 'Corre, García. Corre a Navarra. Esto no termina en Cea.' },
    { quien: 'Rey García', texto: 'Entonces nos veremos en el campo, hermano.' },
    { quien: 'Fortún', texto: '¡Suben más guardias! Señor, a las almenas. Agarraos fuerte a la soga.' },
  ],
  caballos: [
    { quien: 'Caballero navarro', texto: '¡Señor! ¡Aquí! Los caballos están listos.' },
    { quien: 'Rey García', texto: 'Hoy os debo la vida. ¡A Navarra!' },
  ],
};

export const VOCES = {
  alto: ['Guardia', '¡Alto! ¿Quién va?'],
  intruso: ['Guardia', '¡Un intruso en la torre!'],
  llave: ['', 'Has conseguido la llave de la mazmorra'],
  soga: ['', 'Has conseguido la soga'],
  sinSoga: ['Fortún', 'Está muy hondo. Necesito una soga.'],
  sinLlave: ['Fortún', 'La reja está cerrada. La llave la tendrá el carcelero.'],
  atrancada: ['Rey García', 'Está atrancada. ¡Hay que subir!'],
  piedra: ['Rey García', '¡Nos tiran piedras! ¡Apártate!'],
} as const;

export const EPILOGO = {
  titulo: 'El rey García es libre',
  texto:
    'García volvió a Navarra con sus caballeros. En septiembre de 1054 los dos hermanos se enfrentaron en Atapuerca. García murió en la batalla, y se cuenta que Fernando recogió su cuerpo y mandó enterrarlo con honores en Nájera.',
  cierto: [
    'García Sánchez III estuvo preso en Cea por orden de su hermano Fernando I. Lo cuenta la Historia Silense, que no da fecha: suele situarse hacia 1050-1053.',
    'Escapó a los pocos días, con unos caballeros preparados en secreto.',
    'La Silense es una crónica leonesa, favorable a Fernando. Según ella, García había intentado antes apresarlo en Nájera.',
  ],
  juego: [
    'Fortún, Munia, fray Vela, el mozo, el carcelero y el alcaide son inventados. La crónica no cuenta cómo fue la fuga.',
    'La torre es la del siglo XV, en una reconstrucción hipotética. La del siglo XI era otra, que Pedro I mandó derribar en 1354.',
  ],
};
