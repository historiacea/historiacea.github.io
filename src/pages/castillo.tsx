import Link from '@docusaurus/Link';
import Head from '@docusaurus/Head';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import Castillo3D from '@site/src/components/Castillo3D';
import AntesAhora from '@site/src/components/AntesAhora';
import VerEnMovil from '@site/src/components/VerEnMovil';
import VideoSlider from '@site/src/components/VideoSlider';
import MapaCea from '@site/src/components/MapaCea';
import { useLightbox, type LightboxImage } from '@site/src/components/Lightbox/context';
import { fichaDe } from '@site/src/data/fichasFotos';
import styles from './castillo.module.css';

/* ===================================================================
   Portada del castillo de Cea: /castillo
   Es la página de entrada para las búsquedas de «castillo de Cea».
   Todo lo que afirma sale de las páginas de /docs/castillo.
   =================================================================== */

const SITE = 'https://historiacea.github.io';
const URL_PAGINA = `${SITE}/castillo`;
const TITULO = 'Castillo de Cea (León): historia, fotos y reconstrucción 3D';
const DESCRIPCION =
  'El castillo de Cea (León), torre artillera del siglo XV con cuatro torrecillas en esvástica. Recórrelo en 3D y conoce su historia, sus fotos y su estado actual.';
const OG = `${SITE}/img/castillo/portada/castillo-de-cea-og.jpg`;

const DATOS = [
  { cifra: '1451–1500', texto: 'se levanta la torre actual' },
  { cifra: '17,3 × 10,4 m', texto: 'el cuerpo, con muros de 2,2 m' },
  { cifra: '16,4 m', texto: 'hasta las almenas de la terraza' },
  { cifra: '4', texto: 'torrecillas en esvástica' },
  { cifra: '19', texto: 'bóvedas de ladrillo' },
  { cifra: 'BIC', texto: 'desde 1949 · Lista Roja desde 2008' },
];

const RENDERS: { src: string; alt: string; cls?: string }[] = [
  { src: '/img/castillo/reconstruccion/esquina-suroeste.jpg', alt: 'La torre desde el suroeste, con la escalera de madera de la puerta elevada, el recinto amurallado y el río', cls: 'grande' },
  { src: '/img/castillo/reconstruccion/cenital.jpg', alt: 'El cerro del castillo visto desde arriba, con el recinto y los caminos' },
  { src: '/img/castillo/reconstruccion/puerta-exterior.jpg', alt: 'La puerta del recinto con el puente levadizo' },
  { src: '/img/castillo/reconstruccion/seccion3d-transversal.jpg', alt: 'Sección transversal: el almacén, la estancia principal de doble altura y la estancia superior, abovedados' },
  { src: '/img/castillo/reconstruccion/lado-este.jpg', alt: 'La cara este: la puerta baja, el ventanal enrejado encima y el pozo' },
  { src: '/img/castillo/reconstruccion/seccion3d-longitudinal.jpg', alt: 'Sección longitudinal de la torre', cls: 'ancha' },
  { src: '/img/castillo/reconstruccion/azotea.jpg', alt: 'La terraza almenada, con el vigía y un falconete en una torrecilla' },
  { src: '/img/castillo/reconstruccion/patio.jpg', alt: 'El patio de armas con la guardia acampada: mesa, hoguera, barriles y armero' },
];

const FOTOS: { src: string; min?: string; alt: string; cls?: string }[] = [
  { src: '/img/castillo/galeria/castillo-24.jpg', min: '/img/castillo/portada/min/foto-24.jpg', alt: 'La torre del castillo de Cea sobre el cortado del cerro, entre chopos', cls: 'alta' },
  { src: '/img/castillo/galeria/castillo-01.jpg', alt: 'El castillo de Cea y los cortados del cerro nevados' },
  { src: '/img/castillo/galeria/castillo-17.jpg', alt: 'La torre del castillo de Cea bajo un cielo azul' },
  { src: '/img/castillo/galeria/castillo-34.jpg', alt: 'Un almendro en flor al pie del cerro del castillo' },
  { src: '/img/castillo/galeria/castillo-44.jpg', alt: 'La torre del castillo con cielo de tormenta' },
  { src: '/img/castillo/galeria/castillo-43.png', min: '/img/castillo/portada/min/foto-43.jpg', alt: 'Cea nevado con el castillo sobre el cerro' },
  { src: '/img/castillo/galeria/castillo-68.jpg', alt: 'La torre andamiada al atardecer durante los trabajos de consolidación' },
];

const CRONOLOGIA = [
  { fecha: 'Prehistoria', texto: 'El cerro, ceñido por un meandro del río, ya está ocupado: espada de bronce y cerámica de la Primera Edad del Hierro.' },
  { fecha: 'Siglos IX–XIV', texto: 'El Castillo Viejo, fortaleza de la repoblación. Hacia 1050 estuvo preso en él García Sánchez III de Navarra; en 1111-1116 lo habitó la reina Urraca.' },
  { fecha: '1354', texto: 'Pedro I toma el castillo, que era de Juan Alfonso de Alburquerque, y manda derribarlo.' },
  { fecha: '1419', texto: 'Los Sandoval compran la villa de Cea.' },
  { fecha: '1451–1500', texto: 'Se levanta la torre actual, pensada ya para la artillería.' },
  { fecha: '1949', texto: 'Bien de Interés Cultural por el decreto genérico de castillos.' },
  { fecha: 'Antes de 1968 · años 70', texto: 'Caen la torrecilla noroeste y, después, la noreste.' },
  { fecha: '2008', texto: 'Entra en la Lista Roja del Patrimonio de Hispania Nostra.' },
  { fecha: '2015', texto: 'Se desgarra la esquina noroeste. Obra de emergencia, provisional, de 146.273 €.' },
];

const SECCIONES = [
  { to: '/docs/castillo/historia', img: '/img/castillo/portada/min/historia.jpg', titulo: 'Historia', texto: 'Del castro prehistórico a la torre de los Sandoval.' },
  { to: '/docs/castillo/plantas-3d', img: '/img/castillo/portada/min/plantas.jpg', titulo: 'La torre, planta a planta', texto: 'Niveles, terraza y secciones de la reconstrucción.' },
  { to: '/docs/castillo/utilidad-artillera-del-castillo', img: '/img/castillo/portada/min/artillera.jpg', titulo: 'Una fortaleza para la pólvora', texto: 'Tiro de flanqueo, troneras de palo y orbe y bóvedas.' },
  { to: '/docs/castillo/estado-actual', img: '/img/castillo/portada/min/estado.jpg', titulo: 'Estado actual', texto: 'Ruina, propiedad en disputa y la obra de 2015.' },
  { to: '/docs/castillo/leyendas', img: '/img/castillo/portada/min/leyendas.jpg', titulo: 'Leyendas', texto: 'Reyes presos, batallas y lo que añadió la tradición.' },
  { to: '/docs/castillo/fotos', img: '/img/castillo/galeria/castillo-17.jpg', titulo: 'Setenta fotografías', texto: 'Más de un siglo de imágenes, cada una con su ficha.' },
  { to: '/docs/castillo/reconstruccion-3d-y-planos', img: '/img/castillo/reconstruccion/seccion3d-transversal.jpg', titulo: 'Fotogrametría y planos', texto: 'El modelo de Aer3D (2015) y los planos del castillo.' },
  { to: '/docs/castillo/prensa', img: '/img/castillo/portada/min/foto-62.jpg', titulo: 'En la prensa', texto: 'Derrumbes, avisos y debate sobre su futuro.' },
  { to: '/docs/castillo/ficha', img: '/img/castillo/galeria/castillo-44.jpg', titulo: 'Ficha técnica', texto: 'Medidas, protección, propiedad y cronología básica.' },
];

const FAQ = [
  {
    p: '¿Dónde está el castillo de Cea?',
    r: 'En Cea, en el sureste de la provincia de León (Castilla y León), cerca de Sahagún. Ocupa el cerro que domina la villa, ceñido al norte y al oeste por un meandro del río Cea.',
  },
  {
    p: '¿De qué época es?',
    r: 'La torre que se conserva es de la segunda mitad del siglo XV: el catálogo de fortificaciones de la Junta de Castilla y León la fecha en 1451-1500. Se levantó sobre un cerro ocupado desde la prehistoria y sobre el castillo medieval que Pedro I mandó derribar en 1354.',
  },
  {
    p: '¿Quién lo construyó?',
    r: 'Los Sandoval y Rojas, señores de Cea desde 1419. Se ha atribuido a Fernando de Sandoval y Rojas, pero el arquitecto Fernando Cobos propone a su hijo Diego de Rojas y Sandoval, I marqués de Denia.',
  },
  {
    p: '¿Por qué se dice que su planta es en esvástica?',
    r: 'Porque de las cuatro esquinas del cuerpo rectangular salen cuatro torrecillas de unos 4 × 4 m, giradas como las aspas de un molinete. Así cada una flanquea con su fuego la cara vecina. El catálogo de la Junta la define como una «torre artillera en esvástica excepcional en su época».',
  },
  {
    p: '¿En qué estado se encuentra?',
    r: 'En ruina progresiva. Es Bien de Interés Cultural desde 1949 y figura en la Lista Roja del Patrimonio de Hispania Nostra desde 2008. En 2015 se desgarró la esquina noroeste y la Junta hizo una obra de emergencia de 146.273 €, que fue una consolidación provisional.',
  },
  {
    p: '¿De quién es el castillo?',
    r: 'La propiedad no está aclarada. No es del Ayuntamiento; la reclamación mejor documentada es la de la Junta Vecinal de Cea. Esa falta de un titular claro complica pedir ayudas para restaurarlo.',
  },
  {
    p: '¿Qué muestra la reconstrucción en 3D?',
    r: 'La torre completa, con sus cuatro torrecillas, el recinto y el cerro, tal como pudo ser. Las medidas salen del levantamiento de Alba Reig (Universitat Politècnica de Catalunya, 2021) y del diagnóstico de Fernando Cobos (2015). Lo que ya no existe, como la torrecilla noroeste, la escalera de madera o el trazado de la muralla, es una hipótesis.',
  },
];

const VIDEOS = [
  { src: '/video/castillo-cea-dron-1.mp4', titulo: 'Vuelo de dron sobre el castillo de Cea' },
  { src: '/video/castillo-cea-dron-2.mp4', titulo: 'La torre del castillo de Cea, en detalle' },
  { src: 'https://www.youtube-nocookie.com/embed/H_DPeG9dQqk', titulo: 'El castillo de Cea desde el aire', embed: true, credito: false },
];

function jsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['LandmarksOrHistoricalBuildings', 'TouristAttraction'],
        '@id': `${URL_PAGINA}#castillo`,
        name: 'Castillo de Cea',
        alternateName: ['Castillo de Cea (León)', 'Torre de Cea'],
        description:
          'Torre artillera de la segunda mitad del siglo XV, con un cuerpo rectangular y cuatro torrecillas dispuestas en esvástica, atribuida a los Sandoval y Rojas. Bien de Interés Cultural desde 1949 y en la Lista Roja del Patrimonio desde 2008.',
        url: URL_PAGINA,
        image: [
          OG,
          `${SITE}/img/castillo/portada/cerro-castillo-cea-3200.jpg`,
          `${SITE}/img/castillo/reconstruccion/esquina-sureste.jpg`,
        ],
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Cea',
          addressRegion: 'León, Castilla y León',
          addressCountry: 'ES',
        },
        geo: { '@type': 'GeoCoordinates', latitude: 42.4636, longitude: -5.0146 },
        hasMap: 'https://www.openstreetmap.org/?mlat=42.4636&mlon=-5.0146#map=17/42.4636/-5.0146',
        touristType: ['Patrimonio histórico', 'Castillos', 'Turismo cultural'],
        sameAs: ['https://listaroja.hispanianostra.org/ficha/castillo-de-cea/'],
        subjectOf: [
          {
            '@type': '3DModel',
            name: 'Reconstrucción hipotética en 3D del castillo de Cea',
            description:
              'Modelo de la torre completa con sus cuatro torrecillas, el recinto y el cerro, basado en el levantamiento de A. Reig (UPC, 2021).',
            encoding: [
              {
                '@type': 'MediaObject',
                contentUrl: `${SITE}/modelo3d/castillo-cea-torre.glb`,
                encodingFormat: 'model/gltf-binary',
              },
            ],
            isFamilyFriendly: true,
          },
        ],
      },
      {
        '@type': 'WebPage',
        '@id': `${URL_PAGINA}#pagina`,
        url: URL_PAGINA,
        name: TITULO,
        description: DESCRIPCION,
        inLanguage: 'es',
        isPartOf: { '@id': `${SITE}/#website` },
        about: { '@id': `${URL_PAGINA}#castillo` },
        primaryImageOfPage: { '@type': 'ImageObject', url: OG, width: 1200, height: 630 },
        breadcrumb: { '@id': `${URL_PAGINA}#migas` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${URL_PAGINA}#migas`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Historia de Cea', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Castillo de Cea', item: URL_PAGINA },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${URL_PAGINA}#faq`,
        mainEntity: FAQ.map((f) => ({
          '@type': 'Question',
          name: f.p,
          acceptedAnswer: { '@type': 'Answer', text: f.r },
        })),
      },
    ],
  };
}

function Cabecera(): JSX.Element {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out', duration: 0.9 } })
        .from(`.${styles.heroFoto}`, { scale: 1.08, duration: 2.4, ease: 'power2.out' }, 0)
        .from(`.${styles.heroKicker}`, { y: 14, opacity: 0 }, 0.2)
        .from(`.${styles.heroTitulo}`, { y: 26, opacity: 0 }, 0.3)
        .from(`.${styles.heroLead}`, { y: 18, opacity: 0 }, 0.45)
        .from(`.${styles.heroBotones} > *`, { y: 12, opacity: 0, stagger: 0.1 }, 0.6);
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <header className={styles.hero} ref={ref}>
      <img
        className={styles.heroFoto}
        src="/img/castillo/portada/cerro-castillo-cea-3200.jpg"
        srcSet="/img/castillo/portada/cerro-castillo-cea-1600.jpg 1600w, /img/castillo/portada/cerro-castillo-cea-3200.jpg 3200w"
        sizes="(max-width: 900px) 320vw, 100vw"
        alt="El castillo de Cea sobre el cerro de arcilla y la chopera del río Cea, en León"
        fetchPriority="high"
        decoding="async"
      />
      <div className={styles.heroVelo} aria-hidden="true" />
      <div className={`container ${styles.heroContenido}`}>
        <nav className={styles.migas} aria-label="Migas de pan">
          <Link to="/">Historia de Cea</Link>
          <span aria-hidden="true">/</span>
          <span>Castillo</span>
        </nav>
        <span className={styles.heroKicker}>Cea · León · Siglo XV</span>
        <Heading as="h1" className={styles.heroTitulo}>
          El castillo de Cea
        </Heading>
        <p className={styles.heroLead}>
          Una torre artillera con cuatro torrecillas en esvástica, «excepcional en su época», sobre
          el cerro que vigila el río Cea. Hoy está en la Lista Roja del Patrimonio. Aquí puedes
          recorrerla en 3D tal como pudo ser.
        </p>
        <div className={styles.heroBotones}>
          <a className={styles.botonPrimario} href="#modelo-3d">
            Explorar en 3D
          </a>
          <VerEnMovil />
          <Link className={styles.botonFantasma} to="/docs/castillo/historia">
            Su historia
          </Link>
        </div>
      </div>
      <span className={styles.heroCredito}>Foto: Javier Fernández</span>
      <a href="#el-castillo" className={styles.heroScroll} aria-label="Bajar al contenido">
        <span />
      </a>
    </header>
  );
}

function useRevelar(ref: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const els = ref.current?.querySelectorAll<HTMLElement>('[data-revelar]');
    if (!els?.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            gsap.to(e.target, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' });
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    els.forEach((el) => {
      gsap.set(el, { opacity: 0, y: 24 });
      io.observe(el);
    });
    return () => io.disconnect();
  }, [ref]);
}

export default function Castillo(): JSX.Element {
  const { open } = useLightbox();
  // Anclas propias de la página (para el comprobador de enlaces del build).
  const brokenLinks = useBrokenLinks();
  brokenLinks.collectAnchor('modelo-3d');
  brokenLinks.collectAnchor('el-castillo');
  const mainRef = useRef<HTMLElement>(null);
  useRevelar(mainRef);

  const listaRenders: LightboxImage[] = RENDERS.map((r) => ({
    src: r.src,
    alt: r.alt,
    ficha: {
      titulo: r.alt,
      fuente: 'Reconstrucción hipotética en 3D creada para este proyecto',
      desc: 'Basada en el levantamiento de A. Reig (UPC, 2021) y el diagnóstico de F. Cobos (2015). Lo desaparecido es hipótesis.',
    },
  }));
  const listaFotos: LightboxImage[] = FOTOS.map((f) => ({ src: f.src, alt: f.alt, ficha: fichaDe(f.src, 'castillo') }));

  return (
    <Layout title={TITULO} description={DESCRIPCION}>
      <Head>
        <title>{TITULO}</title>
        <meta property="og:title" content={TITULO} />
        <meta property="og:type" content="article" />
        <meta property="og:image" content={OG} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="El castillo de Cea sobre su cerro, junto al río Cea (León)" />
        <meta name="twitter:image" content={OG} />
        <meta name="twitter:title" content={TITULO} />
        <link rel="preload" as="image" href="/img/castillo/portada/cerro-castillo-cea-3200.jpg" />
        <script type="application/ld+json">{JSON.stringify(jsonLd())}</script>
      </Head>

      <Cabecera />

      <main ref={mainRef} className={styles.pagina}>
        {/* ---------- Datos ---------- */}
        <section className={styles.datos} aria-label="El castillo en cifras">
          <div className="container">
            <ul className={styles.datosLista}>
              {DATOS.map((d) => (
                <li key={d.cifra}>
                  <strong>{d.cifra}</strong>
                  <span>{d.texto}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Presentación ---------- */}
        <section id="el-castillo" className={styles.intro}>
          <div className={`container ${styles.introRejilla}`}>
            <div data-revelar>
              <span className={styles.kicker}>La fortaleza</span>
              <Heading as="h2" className={styles.h2}>
                Una torre pensada para la pólvora
              </Heading>
              <p className={styles.textoGrande}>
                El castillo de Cea se alza en el cerro de arcilla que domina la villa y el río Cea, en
                el sureste de la provincia de León. Lo que queda en pie es una torre artillera de la
                segunda mitad del siglo XV que levantaron los Sandoval y Rojas, señores de Cea, sobre
                un cerro habitado desde la prehistoria y sobre el castillo medieval que Pedro I mandó
                derribar en 1354.
              </p>
              <p>
                Su cuerpo rectangular, de 17,3 × 10,4 m y muros de unos 2,2 m, guarda tres niveles
                con bóvedas de ladrillo y una terraza almenada. De sus esquinas salen cuatro
                torrecillas giradas como un molinete: es la planta en esvástica que el catálogo de
                fortificaciones de la Junta de Castilla y León considera «excepcional en su época».
                Tenía troneras de palo y orbe para las armas de fuego y una puerta en alto, en la
                cara este.
              </p>
              <p>
                Hoy está en ruina progresiva. Han caído dos torrecillas, las bóvedas se han hundido y
                en 2015 se desgarró la esquina noroeste. Por eso figura desde 2008 en la Lista Roja del
                Patrimonio.
              </p>
              <Link className={styles.enlaceFlecha} to="/docs/castillo/historia">
                Leer la historia del castillo
              </Link>
            </div>
            <figure className={styles.introFoto} data-revelar>
              <img
                src="/img/castillo/portada/min/foto-24.jpg"
                alt="La torre del castillo de Cea sobre el cortado de arcilla del cerro, con chopos al pie"
                loading="lazy"
                width={839}
                height={900}
              />
              <img
                className={styles.introFotoMini}
                src="/img/castillo/reconstruccion/exterior-este.jpg"
                alt="Reconstrucción en 3D de la torre completa vista desde el este"
                loading="lazy"
              />
              <figcaption>Hoy, y como pudo ser hacia 1480 (reconstrucción hipotética).</figcaption>
            </figure>
          </div>
        </section>

        {/* ---------- Visor 3D ---------- */}
        <section id="modelo-3d" className={styles.tresde}>
          <div className="container">
            <div className={styles.cabeceraOscura} data-revelar>
              <span className={styles.kickerClaro}>Reconstrucción 3D</span>
              <Heading as="h2" className={styles.h2Claro}>
                Recorre el castillo completo, en 3D
              </Heading>
              <p>
                Así pudo ser la torre con sus cuatro torrecillas en pie, el recinto amurallado y el
                cerro sobre el río. Gírala, acércate y pulsa los números para descubrir cómo
                funcionaba.
              </p>
            </div>
            <VerEnMovil variante="franja" />
            <Castillo3D />
            <p className={styles.notaModelo}>
              Reconstrucción hipotética. Las medidas salen del levantamiento de Alba Reig Llamas
              (Universitat Politècnica de Catalunya, 2021) y del diagnóstico de Fernando Cobos (2015).
              Lo que ya no existe es hipótesis: la torrecilla noroeste, el remate de la noreste, la
              escalera de madera de la puerta y el trazado de la muralla.{' '}
              <Link to="/docs/castillo/plantas-3d">Ver la torre planta a planta →</Link>
            </p>

            <div className={styles.renders}>
              {RENDERS.map((r, i) => (
                <button
                  key={r.src}
                  type="button"
                  className={`${styles.render} ${r.cls === 'grande' ? styles.renderGrande : ''} ${r.cls === 'ancha' ? styles.renderAncha : ''}`}
                  onClick={() => open(listaRenders[i], listaRenders, i)}
                  data-revelar>
                  <img src={r.src} alt={r.alt} loading="lazy" />
                  <span>{r.alt}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Hoy y ayer ---------- */}
        <section id="hoy-y-ayer" className={styles.antesAhora}>
          <div className="container">
            <div className={styles.cabecera} data-revelar>
              <span className={styles.kicker}>Hoy y ayer</span>
              <Heading as="h2" className={styles.h2}>
                La reconstrucción, sobre las fotos de hoy
              </Heading>
              <p className={styles.subtitulo}>
                El modelo 3D colocado con la misma cámara que cada foto. Desliza para ver qué queda en
                pie y qué se ha perdido.
              </p>
            </div>
            <AntesAhora />
          </div>
        </section>

        {/* ---------- En su sitio (mapa con el modelo) ---------- */}
        <section id="en-el-mapa" className={styles.mapa}>
          <div className="container">
            <div className={styles.cabecera} data-revelar>
              <span className={styles.kicker}>En su sitio</span>
              <Heading as="h2" className={styles.h2}>
                El castillo, otra vez sobre su cerro
              </Heading>
              <p className={styles.subtitulo}>
                La reconstrucción colocada en el mapa, sobre el relieve real del meandro del río Cea, al
                norte de la villa. Gira el mapa con el botón derecho o dos dedos, cambia a satélite y quita
                el modelo para ver lo que queda hoy.
              </p>
            </div>
            <MapaCea mostrarCastillo modelo3d base="mapa" vuelo lng={-5.0144} lat={42.4637} zoom={17.7} pitch={62} bearing={-25} alto={580} />
          </div>
        </section>

        {/* ---------- Cronología ---------- */}
        <section className={styles.crono}>
          <div className="container">
            <div className={styles.cabecera} data-revelar>
              <span className={styles.kicker}>Mil años en un cerro</span>
              <Heading as="h2" className={styles.h2}>
                Del castro a la Lista Roja
              </Heading>
            </div>
            <ol className={styles.cronoLista}>
              {CRONOLOGIA.map((c) => (
                <li key={c.fecha} data-revelar>
                  <span className={styles.cronoFecha}>{c.fecha}</span>
                  <p>{c.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Desde el aire ---------- */}
        <section className={styles.aire}>
          <div className="container">
            <div className={styles.cabecera} data-revelar>
              <span className={styles.kicker}>Desde el aire</span>
              <Heading as="h2" className={styles.h2}>
                La torre, vista por un dron
              </Heading>
              <p className={styles.subtitulo}>
                Arrastra hacia un lado para pasar de un vídeo a otro. Vuelos de{' '}
                <a href="https://www.instagram.com/followfolley/" target="_blank" rel="noopener noreferrer">
                  Nicolás Herrero Folley
                </a>
                .
              </p>
            </div>
          </div>
          <VideoSlider videos={VIDEOS} asomo />
        </section>

        {/* ---------- Fotos ---------- */}
        <section className={styles.fotos}>
          <div className="container">
            <div className={styles.cabeceraFila} data-revelar>
              <div>
                <span className={styles.kicker}>El castillo hoy</span>
                <Heading as="h2" className={styles.h2}>
                  Nieve, almendros y tormentas
                </Heading>
              </div>
              <Link className={styles.enlaceFlecha} to="/docs/castillo/fotos">
                Ver las 70 fotos
              </Link>
            </div>
            <div className={styles.mosaico}>
              {FOTOS.map((f, i) => (
                <button
                  key={f.src}
                  type="button"
                  className={`${styles.foto} ${f.cls === 'alta' ? styles.fotoAlta : ''}`}
                  onClick={() => open(listaFotos[i], listaFotos, i)}
                  data-revelar>
                  <img src={f.min ?? f.src} alt={f.alt} loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- En peligro ---------- */}
        <section className={styles.peligro}>
          <div className={`container ${styles.peligroInner}`} data-revelar>
            <div>
              <span className={styles.kickerClaro}>Lista Roja del Patrimonio</span>
              <Heading as="h2" className={styles.h2Claro}>
                Un castillo que se puede perder
              </Heading>
              <p>
                El cerro se mueve, el río socava su base y la obra de 2015 fue solo provisional. La
                propiedad sigue sin aclararse, y eso complica pedir ayudas. Contar su historia y
                compartirla también ayuda a salvarlo.
              </p>
            </div>
            <div className={styles.peligroBotones}>
              <Link className={styles.botonPrimario} to="/docs/castillo/estado-actual">
                Cómo está hoy
              </Link>
              <Link className={styles.botonFantasma} to="/colabora">
                Aporta fotos o documentos
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- Secciones ---------- */}
        <section className={styles.secciones}>
          <div className="container">
            <div className={styles.cabecera} data-revelar>
              <span className={styles.kicker}>A fondo</span>
              <Heading as="h2" className={styles.h2}>
                Todo sobre el castillo de Cea
              </Heading>
            </div>
            <div className={styles.tarjetas}>
              {SECCIONES.map((s) => (
                <Link key={s.to} to={s.to} className={styles.tarjeta} data-revelar>
                  <span className={styles.tarjetaImg}>
                    <img src={s.img} alt="" loading="lazy" />
                  </span>
                  <span className={styles.tarjetaTexto}>
                    <strong>{s.titulo}</strong>
                    <span>{s.texto}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Preguntas ---------- */}
        <section className={styles.faq}>
          <div className={`container ${styles.faqInner}`}>
            <div className={styles.cabecera} data-revelar>
              <span className={styles.kicker}>Preguntas frecuentes</span>
              <Heading as="h2" className={styles.h2}>
                El castillo de Cea, en siete preguntas
              </Heading>
            </div>
            <div className={styles.faqLista}>
              {FAQ.map((f, i) => (
                <details key={f.p} open={i === 0}>
                  <summary>
                    <Heading as="h3">{f.p}</Heading>
                  </summary>
                  <p>{f.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- El libro ---------- */}
        <section className={styles.libro}>
          <div className={`container ${styles.libroInner}`} data-revelar>
            <img
              src="/img/libro/portada-libro-historia-de-cea.jpg"
              alt="Portada del libro «La historia de Cea. Mil años de un pueblo de León y de su castillo»"
              loading="lazy"
              width={909}
              height={1287}
            />
            <div>
              <span className={styles.kicker}>Nuevo libro</span>
              <Heading as="h2" className={styles.h2}>
                El castillo, también en papel
              </Heading>
              <p>
                <em>La historia de Cea. Mil años de un pueblo de León y de su castillo</em> dedica su
                novena parte a la torre: su historia, el diseño artillero, las vistas en sección de
                la reconstrucción y su estado actual.
              </p>
              <Link className={styles.enlaceFlecha} to="/#libro">
                Conocer el libro
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
