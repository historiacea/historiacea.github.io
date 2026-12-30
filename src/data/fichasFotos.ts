/**
 * Fichas de las fotos de las galerías (castillo, recuerdos, plantas).
 * Se muestran junto a la imagen al ampliarla en el lightbox.
 *
 * - La clave es el nombre de archivo SIN extensión (p. ej. "castillo-48").
 * - Todo es opcional: lo que no se sepa, no se muestra.
 * - Rellenar/corregir aquí a medida que se identifiquen fotos.
 */

export type FichaFoto = {
  titulo?: string;
  /** Año o época aproximada ("1933", "años 70", "2012"...). */
  anio?: string;
  lugar?: string;
  /** De dónde procede la imagen. */
  fuente?: string;
  /** Autor/a, si se conoce. */
  credito?: string;
  /** Enlace a la fuente original. */
  enlace?: string;
  desc?: string;
};

// ---- Fuentes habituales (editar URLs aquí) -------------------------------
export const FUENTES = {
  fbCastillo: {
    nombre: 'Por la defensa del Castillo de Cea (página de Facebook)',
    url: 'https://www.facebook.com/PorLaDefensaDelCastilloDeCea',
  },
  listaRoja: {
    nombre: 'Lista Roja del Patrimonio · Hispania Nostra',
    url: 'https://listarojapatrimonio.org/ficha/castillo-de-cea/',
  },
  ileon: {
    nombre: 'iLeón.com',
    url: 'https://ileon.eldiario.es/',
  },
  sahagunDigital: {
    nombre: 'Sahagún Digital',
    url: 'https://sahagundigital.com/',
  },
};

// ---- Ficha por defecto de cada colección ---------------------------------
export const FICHAS_DEFECTO: Record<string, FichaFoto> = {
  castillo: {
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
    desc: 'Imagen recopilada sin ánimo de lucro para preservar la memoria del castillo. Si es tuya y quieres crédito o retirada, escríbenos.',
  },
  recuerdos: {
    fuente: 'Álbum colectivo vecinal de Cea',
    desc: 'Foto del archivo familiar de algún vecino. Si sabes el año, el lugar o quiénes aparecen, escríbenos: cada dato suma.',
  },
  plantas: {
    fuente: 'Estudio «Castillo Actual de Cea» (PDF disponible en Reconstrucción 3D y planos)',
    desc: 'Plano de una de las plantas de la torre del castillo de Cea.',
  },
  ia: {
    fuente: 'Ilustración generada con IA para este proyecto · recreación sin valor documental, puede contener errores',
  },
};

// ---- Fichas individuales ---------------------------------------------------
export const FICHAS: Record<string, FichaFoto> = {
  // ---- Fotos cedidas por «Por la defensa del Castillo de Cea» --------------
  'castillo-35': {
    titulo: 'Excavación arqueológica al pie del castillo',
    desc: 'Trabajos de excavación en la ladera, con la torre del castillo y la iglesia de Cea al fondo.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },
  'castillo-63': {
    titulo: 'Vista aérea antigua del cerro',
    desc: 'Fotografía aérea en blanco y negro del cerro del castillo y el caserío de Cea, con el trazado del recinto aún visible.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },
  'castillo-64': {
    titulo: 'La torre sobre el cortado del río',
    desc: 'La torre en ruinas asomada al cortado de arcillas, vista desde la ribera del Cea.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },
  'castillo-65': {
    titulo: 'La torre almenada sobre las cárcavas',
    desc: 'Vista en blanco y negro del lienzo almenado del castillo dominando las cárcavas del cerro.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },
  'castillo-66': {
    titulo: 'El avance del derrumbe (2012-2014)',
    anio: '2012-2014',
    desc: 'Comparativa del mismo lienzo en 2012 y 2014: en solo dos años el desprendimiento se agrava visiblemente.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },
  'castillo-67': {
    titulo: 'La ruina recortada en el cielo',
    desc: 'El lienzo almenado y el muñón de la torre recortados sobre un cielo de nubes, vistos desde la ladera.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },
  'castillo-68': {
    titulo: 'Consolidación de la torre',
    desc: 'La torre andamiada y una grúa al atardecer durante los trabajos de consolidación de la estructura.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },
  'castillo-69': {
    titulo: 'El derrumbe junto al río',
    desc: 'Los materiales desprendidos del cortado acumulados en la ribera del Cea, junto a la arboleda.',
    credito: 'Por la defensa del Castillo de Cea',
    fuente: FUENTES.fbCastillo.nombre,
    enlace: FUENTES.fbCastillo.url,
  },

  // ---- Fotos cedidas por Guillermo Herrero Fernández -----------------------
  'castillo-70': {
    titulo: 'Blanca del rombo de Enrique IV',
    anio: '1471-1474',
    desc:
      'Moneda medieval encontrada en el castillo de Cea. Muy deteriorada y cubierta de óxido según se ve en la imagen de arriba; en la parte de abajo, tal y como quedó después de limpiarla. Acuñada en Burgos por Enrique IV entre 1471 y 1474, presenta un castillo en un rombo en la cara y un león rampante en la cruz. Esta moneda fue frecuente en su época y se llama «Blanca del rombo de Enrique IV»; supongo que de ahí viene lo de «estar sin blanca».',
    credito: 'Guillermo Herrero Fernández',
    fuente: 'Guillermo Herrero Fernández',
    enlace: 'https://www.facebook.com/guillermo.herrerofernandez',
  },

  // ---- Fotos cedidas por Isaías Prado Novoa --------------------------------
  'castillo-25': { credito: 'Isaías Prado Novoa', fuente: 'Isaías Prado Novoa' },
  'castillo-26': { credito: 'Isaías Prado Novoa', fuente: 'Isaías Prado Novoa' },
  'castillo-27': { credito: 'Isaías Prado Novoa', fuente: 'Isaías Prado Novoa' },
  'castillo-28': { credito: 'Isaías Prado Novoa', fuente: 'Isaías Prado Novoa' },
  'castillo-29': { credito: 'Isaías Prado Novoa', fuente: 'Isaías Prado Novoa' },
  'castillo-30': { credito: 'Isaías Prado Novoa', fuente: 'Isaías Prado Novoa' },

  // ---- Otras autorías ------------------------------------------------------
  'castillo-18': { credito: 'Brezmes Photo', fuente: 'Brezmes Photo' },

  'castillo-46': {
    titulo: 'El castillo en 1933',
    anio: '1933',
    desc: 'Una de las imágenes más antiguas que se conservan de la torre, cuando aún mantenía mayor altura en sus lienzos.',
    fuente: 'Archivo histórico, recopilada de fuentes públicas',
  },
  'castillo-48': {
    titulo: 'El derrumbe de 2012',
    anio: '2012',
    desc: 'Desprendimiento parcial de uno de los lienzos. El castillo está en la Lista Roja del Patrimonio desde 2008.',
    fuente: FUENTES.listaRoja.nombre,
    enlace: FUENTES.listaRoja.url,
  },
  'castillo-55': {
    titulo: 'Aviso de peligro (2012)',
    anio: '2012',
    desc: 'El deterioro progresivo de la estructura obligó a señalizar el riesgo de desprendimientos.',
  },
  'castillo-47': {
    titulo: 'El castillo en la prensa',
    fuente: FUENTES.ileon.nombre,
    enlace: FUENTES.ileon.url,
    desc: 'Imagen difundida por el diario digital iLeón en su cobertura sobre el estado del castillo.',
  },
  'castillo-53': {
    credito: 'Javier Fernández',
    desc: 'Vista del castillo sobre el cerro y la vega del Cea.',
  },
  'castillo-43': {
    fuente: 'Panoramio (archivo, servicio cerrado)',
    desc: 'Imagen del desaparecido servicio de fotos geolocalizadas Panoramio.',
  },
  'castillo-54': {
    fuente: 'Fotograma de vídeo (YouTube)',
    desc: 'Vista aérea de la torre y su entorno.',
  },
  'castillo-56': {
    titulo: 'El castillo en la bibliografía',
    fuente: 'Recorte bibliográfico compartido por vecinos (2017)',
    desc: 'Página de una publicación sobre el castillo leonés de Cea y sus «donjones», con una vista aérea antigua de la torre.',
  },
  'castillo-57': {
    titulo: 'El castillo en la bibliografía',
    fuente: 'Recorte bibliográfico compartido por vecinos (2017)',
  },
  'castillo-58': {
    titulo: 'El castillo en la bibliografía',
    fuente: 'Recorte bibliográfico compartido por vecinos (2017)',
  },
  'castillo-59': {
    titulo: 'La torre nueva en su esplendor (recreación)',
    anio: 'c. 1480',
    fuente: 'Recreación digital creada para este proyecto',
    desc: 'Así pudo verse la torre de los Sandoval recién terminada: artillería en el patio, carros de suministro y la vega del Cea al fondo.',
  },
  'castillo-60': {
    titulo: 'La torre y su recinto (recreación)',
    anio: 'c. 1480',
    fuente: 'Recreación digital creada para este proyecto',
    desc: 'Vista aérea de la fortaleza con la muralla del recinto y la vida cotidiana de la guarnición.',
  },
  'castillo-61': {
    titulo: 'La fortaleza en activo (recreación)',
    anio: 'c. 1480',
    fuente: 'Recreación digital creada para este proyecto',
    desc: 'La torre artillera en pleno funcionamiento, con sus banderas y el trajín de soldados y carros.',
  },
  'castillo-62': {
    titulo: 'La torre sobre el cerro (recreación)',
    anio: 'c. 1480',
    fuente: 'Recreación digital creada para este proyecto',
    desc: 'El conjunto fortificado dominando el valle, tal y como pudo lucir a finales del siglo XV.',
  },

  // ---- Recuerdos con autoría concreta --------------------------------------
  'recuerdo-02': { credito: 'Rodrigo Rodríguez' },
  'recuerdo-07': {
    credito: 'Guillermo Herrero Fernández',
    fuente: 'Guillermo Herrero Fernández',
    enlace: 'https://www.facebook.com/guillermo.herrerofernandez',
  },
  'recuerdo-08': {
    titulo: 'La vega del Cea desde el castillo',
    desc: 'Vista panorámica antigua en blanco y negro de la vega y los campos de Cea, tomada desde lo alto del cerro del castillo.',
    credito: 'Guillermo Herrero Fernández',
    fuente: 'Guillermo Herrero Fernández',
    enlace: 'https://www.facebook.com/guillermo.herrerofernandez',
  },

  // ---- Aportación vecinal de diciembre de 2026 -----------------------------
  'recuerdo-09': {
    titulo: "El puente y el castillo",
    lugar: "Cea (León)",
    fuente: "Foto tomada de una web pública; autor sin identificar",
    desc: "Troncos cortados junto al río, con el puente y la torre al fondo. Si es tuya, escríbenos y la acreditamos o la retiramos.",
  },
  'recuerdo-10': {
    titulo: "El castillo sobre el cortado",
    lugar: "Cea (León)",
    fuente: "Foto tomada de una web pública; autor sin identificar",
    desc: "La torre y el lienzo almenado sobre el cerro, en otoño. Si es tuya, escríbenos y la acreditamos o la retiramos.",
  },
  'recuerdo-11': {
    titulo: "El puente con el río crecido",
    lugar: "Cea (León)",
    fuente: "Foto tomada de una web pública; autor sin identificar",
    desc: "El Cea bajando con mucha agua bajo los arcos. Si es tuya, escríbenos y la acreditamos o la retiramos.",
  },
  'recuerdo-12': {
    titulo: "Cea nevada",
    lugar: "Cea (León)",
    fuente: "Foto tomada de una web pública; autor sin identificar",
    desc: "La torre de la iglesia y los tejados desde la ladera del castillo. Si es tuya, escríbenos y la acreditamos o la retiramos.",
  },
  'recuerdo-13': {
    titulo: "Cea desde el aire",
    lugar: "Cea (León)",
    fuente: "Foto tomada de una web pública; autor sin identificar",
    desc: "El río, el puente, el cerro del castillo y todo el caserío. Si es tuya, escríbenos y la acreditamos o la retiramos.",
  },
  'recuerdo-14': {
    titulo: "Puente, castillo e iglesia",
    lugar: "Cea (León)",
    fuente: "Foto tomada de una web pública; autor sin identificar",
    desc: "Fotografía virada a sepia. Si es tuya, escríbenos y la acreditamos o la retiramos.",
  },
  'recuerdo-15': {
    titulo: "El pueblo desde el castillo",
    anio: "2009",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Los tejados y la vega del Cea desde lo alto del cerro.",
  },
  'recuerdo-16': {
    titulo: "Vista de Cea",
    anio: "2006",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "El castillo, el silo y la torre de la iglesia.",
  },
  'recuerdo-17': {
    titulo: "La carretera de entrada",
    anio: "2006",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "El pueblo entre la chopera y las tierras de labor.",
  },
  'recuerdo-18': {
    titulo: "El cerro y la montaña",
    anio: "2006",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "El castillo y la iglesia, con la cordillera al fondo.",
  },
  'recuerdo-19': {
    titulo: "Representación al pie del castillo",
    anio: "2007",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Público en la campa durante la representación del 28 de julio de 2007.",
  },
  'recuerdo-20': {
    titulo: "El arco de la escuela",
    anio: "2006",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Arco de piedra conservado en la fachada de la escuela.",
  },
  'recuerdo-21': {
    titulo: "Portada junto a la iglesia",
    anio: "2006",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Edificio al lado de la iglesia. La inscripción nombra al rector Pedro García y al mayordomo Martín Francisco de Medina; el año no se lee bien.",
  },
  'recuerdo-22': {
    titulo: "Libro de cuentas de la Villa Vieja",
    anio: "1616",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "«Libro de quentas de la higlesia de nuestra Señora de la Villa Viexa».",
  },
  'recuerdo-23': {
    titulo: "Cuentas de 1793",
    anio: "1793",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Libro en papel sellado, con las anotaciones firmadas.",
  },
  'recuerdo-24': {
    titulo: "Cuentas de 1798",
    anio: "1798",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Hoja en papel del sello cuarto.",
  },
  'recuerdo-25': {
    titulo: "Libro de aniversarios de Santa María",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Registro de las misas de aniversario por los difuntos.",
  },
  'recuerdo-26': {
    titulo: "Aniversarios de marzo",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Página del libro de aniversarios, con el mes en una cartela dibujada a pluma.",
  },
  'recuerdo-27': {
    titulo: "Pergamino con canto gregoriano",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Hoja de un cantoral, con notación cuadrada.",
  },
  'recuerdo-28': {
    titulo: "Cubierta hecha con un cantoral",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Pergamino con notación reaprovechado para encuadernar.",
  },
  'recuerdo-29': {
    titulo: "Tabla pintada",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Escena del entierro de Cristo.",
  },
  'recuerdo-30': {
    titulo: "Cordobán con flores",
    lugar: "Iglesia de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Cuero decorado con flores y frutos. Otra foto del álbum, con el mismo dibujo, lo fecha en el siglo XVII.",
  },
  'recuerdo-31': {
    titulo: "Lápida de 1595",
    anio: "1595",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "La inscripción recorre el borde: «Esta sepultura es de Bartolomé Conde, cura que fue…». Lectura provisional.",
  },
  'recuerdo-32': {
    titulo: "Lápida de Cristóbal de la Puerta",
    anio: "1653",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Cura de Renedo y Castrillo, muerto en febrero de 1653. Lectura provisional.",
  },
  'recuerdo-33': {
    titulo: "Lápida con escudo",
    anio: "1666",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Sepultura de un cura «para sí y para sus hermanos y sucesores», con flores de lis, castillo y león.",
  },
  'recuerdo-34': {
    titulo: "Lápida de 1679",
    anio: "1679",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Losa colocada en el suelo, ante una puerta.",
  },
  'recuerdo-35': {
    titulo: "Losa sepulcral",
    lugar: "Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Muy gastada, con restos de inscripción en el borde.",
  },
  'castillo-71': {
    titulo: "El aljibe del castillo",
    anio: "2006",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Interior abovedado del aljibe.",
  },
  'castillo-72': {
    titulo: "El aljibe, con pintadas",
    anio: "2006",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "La bóveda del aljibe. Las pintadas son modernas.",
  },
  'castillo-73': {
    titulo: "La torre desde el cerro",
    anio: "2011",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Las torrecillas y el cuerpo de la torre.",
  },
  'castillo-74': {
    titulo: "La torre y sus huecos",
    anio: "2011",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Hueco roto en el muro y almenas.",
  },
  'castillo-75': {
    titulo: "Tronera por dentro",
    anio: "2011",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Una tronera con su cámara, vista desde el interior.",
  },
  'castillo-76': {
    titulo: "Ventana y fábrica de ladrillo",
    anio: "2011",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Hueco con arco de ladrillo y una hilera de mechinales.",
  },
  'castillo-77': {
    titulo: "Muro interior",
    anio: "2011",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Bandas de piedra y ladrillo con huecos para vigas.",
  },
  'castillo-78': {
    titulo: "Arranque de una bóveda",
    anio: "2011",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Restos de bóveda en el interior de la torre.",
  },
  'castillo-79': {
    titulo: "El interior desde arriba",
    anio: "2009",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Muros de una de las torrecillas.",
  },
  'castillo-80': {
    titulo: "Hueco interior de la torre",
    anio: "2009",
    lugar: "Castillo de Cea (León)",
    fuente: "Álbum colectivo vecinal de Cea",
    desc: "Espacio interior con fábrica de ladrillo y enlucido.",
  },

  // ---- Ilustraciones de IA de los capítulos -------------------------------
  // El título resume la escena; la descripción es el pie usado en el capítulo.
  'vacceos-anibal': {
    titulo: 'Los vacceos y Aníbal',
    desc: 'El ejército cartaginés cruza tierras de la meseta norte camino de los Alpes.',
  },
  'paganismo-cristianismo': {
    titulo: 'Paganismo y cristianismo en el valle del Cea',
    desc: 'La transición religiosa entre los siglos II y V.',
  },
  'visigodoscea': {
    titulo: 'La caída de Roma y la llegada visigoda',
    desc: 'Los visigodos se asientan en el valle del Cea tras el fin del poder romano.',
  },
  'nodicia-kesos-monje': {
    titulo: 'La Nodicia de Kesos',
    desc: 'El monje que escribió la Nodicia de Kesos hacia el año 974 en un scriptorium del valle del Cea.',
  },
  'historia-castillo': {
    titulo: 'El primer castillo de Cea',
    desc: 'Reconstrucción del primer castillo de Alfonso III sobre el cerro del río Cea en el siglo IX.',
  },
  'castillo-historia': {
    titulo: 'Leyendas del castillo',
    desc: 'El rey García Sánchez III de Navarra, preso en el castillo de Cea por orden de su hermano Fernando I, hacia 1050-1053.',
  },
  'condes-de-cea': {
    titulo: 'Los condes de Cea',
    desc: 'Un conde leonés a caballo contempla el territorio desde el cerro sobre el río Cea, en el siglo X.',
  },
  'cronicas-medievales': {
    titulo: 'Cea en las crónicas',
    desc: 'Un monje benedictino en el scriptorium de Sahagún anota los nombres de tierras y quesos del alfoz de Cea en el siglo X.',
  },
  'entre-dos-coronas': {
    titulo: 'Entre dos coronas',
    desc: 'Cea entre León y Castilla en el siglo XI: dos ejércitos se enfrentan a orillas del río con el castillo al fondo.',
  },
  'urraca-i': {
    titulo: 'Urraca I de León',
    desc: 'Primera reina de León y Castilla, en los adarves del castillo de Cea hacia 1115.',
  },
  'urraca-i-reina': {
    titulo: 'Urraca I, primera reina de Europa',
    desc: 'Recreación de Urraca I de León, primera reina por derecho propio de Europa, sobre los adarves de un castillo medieval con el valle del Cea al fondo.',
  },
  'auge-medieval-xii-xiii': {
    titulo: 'El auge medieval (siglos XII-XIII)',
    desc: 'Una iglesia románica en construcción sobre las cenizas de las guerras medievales.',
  },
  'monasterio-sahagun-medieval': {
    titulo: 'El Monasterio de Sahagún',
    desc: 'Vista aérea del gran centro cluniacense del valle del Cea en su esplendor medieval, en el siglo XII.',
  },
  'aljama-judia-cea': {
    titulo: 'La aljama judía de Cea',
    desc: 'El barrio judío medieval en el cerro de la Parba: calles estrechas y la sinagoga.',
  },
  'ducado-de-cea': {
    titulo: 'El Ducado de Cea y los Sandoval',
    desc: 'Fernando de Sandoval revisa los planos de la nueva torre artillera hacia 1480.',
  },
  'diseno-artillero-castillo': {
    titulo: 'El diseño artillero del castillo',
    desc: 'Sección de la planta con las cuatro torrecillas de flanqueo y las bóvedas para cañones del siglo XV.',
  },
  'reconstruccion-cuarta-torre': {
    titulo: 'La cuarta torrecilla (recreación)',
    desc: 'Reconstrucción especulativa de la cuarta torrecilla en pie, disparando el cañón desde la tronera.',
  },
  'guerras-dinasticas': {
    titulo: 'Las guerras dinásticas',
    desc: 'La guerra civil castellana de 1356: el incendio de Cea por las tropas de Enrique de Trastámara.',
  },
  'peste-negra-cea': {
    titulo: 'La Peste Negra en Cea',
    desc: 'La peste llega a Cea en 1349: calles vacías y supervivientes en una villa castellana devastada.',
  },
  'religion-vida-cotidiana': {
    titulo: 'Religión y vida cotidiana',
    desc: 'Procesión religiosa por las calles de piedra de la villa castellana en el siglo XVII.',
  },
  'feijoo-ilustracion': {
    titulo: 'La Ilustración llega a Cea',
    desc: 'Un cura ilustrado enseña a leer a niños en una escuela rural leonesa del siglo XVIII.',
  },
  'madoz-en-cea': {
    titulo: 'Cea según Madoz (1847)',
    desc: 'Recreación de la villa leonesa con sus molinos, hornos de pan y el puente medieval.',
  },
  'madoz-llega-cea': {
    titulo: 'Pascual Madoz llega a Cea',
    desc: 'El geógrafo a caballo ante el puente de ocho arcos y la torre en ruinas al fondo, en 1847.',
  },
  'guerras-carlistas': {
    titulo: 'Las guerras carlistas',
    desc: 'Soldados carlistas marchando por la meseta castellana en el siglo XIX.',
  },
  'desamortizacion-eslonza': {
    titulo: 'La desamortización de Eslonza',
    desc: 'Las ruinas del Monasterio de Eslonza tras la desamortización de Mendizábal en 1836: piedras vendidas y retablos dispersos.',
  },
  'iglesia-santa-maria': {
    titulo: 'La iglesia de Santa María',
    desc: 'En construcción en 1909, levantada con piedras del castillo medieval.',
  },
  'guerra-civil-cea': {
    titulo: 'La Guerra Civil en Cea',
    desc: 'Verano de 1936: soldados franquistas en la plaza del pueblo ante vecinos atemorizados.',
  },
  'reforestacion-riocamba': {
    titulo: 'La reforestación de Riocamba',
    desc: 'Trabajadores plantando pinos en la ladera junto a Cea hacia 1950.',
  },
  'exodo-rural': {
    titulo: 'El éxodo rural',
    desc: 'Años 60: una familia leonesa carga sus pertenencias para marcharse al norte de España.',
  },
  'candelas-cea': {
    titulo: 'La fiesta de Las Candelas',
    desc: 'La procesión con mantones y capas recorre las calles de la villa el 2 de febrero.',
  },
  'sahagun-trianos-eslonza': {
    titulo: 'Cea hoy',
    desc: 'Vista aérea de la villa leonesa al atardecer con la torre del castillo, el puente medieval y los campos de cereal.',
  },
  'castillo-estado-actual': {
    titulo: 'El estado actual del castillo',
    desc: 'La torre en ruina progresiva con los zunchos metálicos de la consolidación de 2015.',
  },
};

/** Obtiene la ficha de una imagen a partir de su URL y colección. */
export function fichaDe(src: string, coleccion: string): FichaFoto {
  const nombre = src.split('/').pop()?.replace(/\.[a-z]+$/i, '') ?? '';
  // Docusaurus añade hash al nombre (castillo-48-a1b2c3.jpg): probamos ambos.
  const sinHash = nombre.replace(/-[0-9a-f]{8,}$/i, '');
  const propia = FICHAS[nombre] ?? FICHAS[sinHash];
  const defecto = FICHAS_DEFECTO[coleccion] ?? {};
  return { ...defecto, ...propia };
}
