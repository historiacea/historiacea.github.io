import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import MapaCea from '@site/src/components/MapaCea';
import Colaborar from '@site/src/components/Colaborar';
import GaleriaCinta from '@site/src/components/GaleriaCinta';
import EntraCastillo from '@site/src/components/EntraCastillo';
import Heading from '@theme/Heading';
import Head from '@docusaurus/Head';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

import styles from './index.module.css';

const LIBRO_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'Book',
  '@id': 'https://historiacea.github.io/#libro',
  name: 'La historia de Cea',
  alternativeHeadline: 'Mil años de un pueblo de León y de su castillo',
  numberOfPages: 201,
  inLanguage: 'es',
  datePublished: '2026-12',
  image: 'https://historiacea.github.io/img/libro/portada-libro-historia-de-cea.jpg',
  url: 'https://historiacea.github.io/#libro',
  author: { '@id': 'https://historiacea.github.io/#organizacion' },
  publisher: { '@id': 'https://historiacea.github.io/#organizacion' },
  about: [
    { '@type': 'Place', name: 'Cea (León)' },
    { '@type': 'LandmarksOrHistoricalBuildings', name: 'Castillo de Cea', url: 'https://historiacea.github.io/castillo' },
  ],
};

// Collage de fotos históricas del libro. `depth` controla la intensidad del
// parallax con el ratón (mayor = se mueve más).
const COLLAGE = [
  { src: '/img/libro/img-003.png',              alt: 'Paisaje prehistórico del valle del Cea',      cls: styles.p1, depth: 22, float: 3.4 },
  { src: '/img/libro/img-012.png',              alt: 'La vía romana por Cea',                       cls: styles.p2, depth: 38, float: 4.2 },
  { src: '/img/libro/img-031.png',              alt: 'La civitas mirifica en la Alta Edad Media',   cls: styles.p3, depth: 14, float: 3.8 },
  { src: '/img/libro/img-043.png',              alt: 'El castillo de Cea en la Baja Edad Media',    cls: styles.p4, depth: 30, float: 4.6 },
  { src: '/img/ia/auge-medieval-xii-xiii.jpg',  alt: 'Auge medieval en los siglos XII y XIII',      cls: styles.p5, depth: 18, float: 3.2 },
  { src: '/img/ia/monasterio-sahagun-medieval.jpg', alt: 'Monasterio de Sahagún en la Edad Media', cls: styles.p6, depth: 25, float: 3.9 },
  { src: '/img/libro/img-053.png',              alt: 'El éxodo rural y la memoria de Cea',          cls: styles.p7, depth: 20, float: 4.1 },
];

function HomepageHeader() {
  const { siteConfig } = useDocusaurusContext();
  const rootRef = useRef<HTMLElement>(null);
  const collageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Entrada del texto
      gsap
        .timeline({ defaults: { ease: 'power3.out', duration: 0.8 } })
        .from(`.${styles.kicker}`, { y: 14, opacity: 0 })
        .from(`.${styles.title}`, { y: 22, opacity: 0 }, '-=0.5')
        .from(`.${styles.lead}`, { y: 16, opacity: 0 }, '-=0.55')
        .from(`.${styles.buttons} > *`, { y: 12, opacity: 0, stagger: 0.12 }, '-=0.5');

      // Entrada + flotación continua de cada foto del collage
      const cards = gsap.utils.toArray<HTMLElement>(`.${styles.photo}`);
      cards.forEach((card, i) => {
        gsap.from(card, {
          opacity: 0,
          scale: 0.9,
          y: 30,
          duration: 1,
          ease: 'power3.out',
          delay: 0.3 + i * 0.12,
        });
        const dur = parseFloat(card.dataset.float || '4');
        gsap.to(card, {
          y: '+=14',
          duration: dur,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: i * 0.4,
        });
      });
    }, rootRef);

    // Parallax con el ratón (desactivado si el usuario prefiere menos movimiento)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let onMove: ((e: MouseEvent) => void) | undefined;
    if (!reduce && collageRef.current) {
      const cards = Array.from(
        collageRef.current.querySelectorAll<HTMLElement>(`.${styles.photo}`),
      );
      onMove = (e: MouseEvent) => {
        if (!collageRef.current) return;
        const r = collageRef.current.getBoundingClientRect();
        const cx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const cy = (e.clientY - (r.top + r.height / 2)) / r.height;
        cards.forEach((card) => {
          const d = parseFloat(card.dataset.depth || '20');
          gsap.to(card, {
            x: -cx * d,
            rotateY: -cx * 4,
            rotateX: cy * 4,
            duration: 0.6,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        });
      };
      window.addEventListener('mousemove', onMove);
    }

    return () => {
      if (onMove) window.removeEventListener('mousemove', onMove);
      ctx.revert();
    };
  }, []);

  return (
    <header className={styles.hero} ref={rootRef}>
      <div className={styles.mapBg} aria-hidden="true" />
      <div className={styles.escudoBg} aria-hidden="true" />
      <div className={styles.blob1} aria-hidden="true" />
      <div className={styles.blob2} aria-hidden="true" />

      <div className={`container ${styles.heroInner}`}>
        <div className={styles.heroText}>
          <span className={styles.kicker}>León · Tierra de Campos</span>
          <Heading as="h1" className={styles.title}>
            {siteConfig.title}
          </Heading>
          <p className={styles.lead}>
            Más de mil años entre el río y la piedra. Un viaje a través de los siglos por la
            historia del pueblo de Cea, desde sus orígenes geológicos hasta nuestros días.
          </p>
          <div className={styles.buttons}>
            <Link className="button button--lg" style={{backgroundColor:'var(--cea-accent)',borderColor:'var(--cea-accent)',color:'#fff'}} to="/docs/historia/intro">
              Comenzar el recorrido
            </Link>
            <Link className="button button--lg" style={{borderColor:'var(--cea-accent)',color:'var(--cea-accent)'}} to="/cronologia">
              Ver la cronología
            </Link>
          </div>
        </div>

        <div className={styles.collage} ref={collageRef}>
          {COLLAGE.map((p) => (
            <figure
              key={p.src}
              className={`${styles.photo} ${p.cls}`}
              data-depth={p.depth}
              data-float={p.float}>
              <img src={p.src} alt={p.alt} loading="eager" />
            </figure>
          ))}
        </div>
      </div>
    </header>
  );
}

/**
 * El libro «La historia de Cea» (edición no venal, diciembre de 2026).
 * El PDF (comprimido para la web) sale de ../libro-maquetado/libro.pdf. Con LIBRO_PDF = null, el botón pide un ejemplar por correo.
 */
const LIBRO_PDF: string | null = '/pdf/la-historia-de-cea.pdf';

function SeccionLibro() {
  const { siteConfig } = useDocusaurusContext();
  useBrokenLinks().collectAnchor('libro');
  const email = (siteConfig.customFields?.contactEmail as string) ?? '';
  const asunto = encodeURIComponent('Libro «La historia de Cea»');
  return (
    <section id="libro" className={styles.libro}>
      <div className={styles.libroEscudo} aria-hidden="true" />
      <div className={`container ${styles.libroInner}`}>
        <div className={styles.libroPortada}>
          <div className={styles.libroTomo}>
            <img
              src="/img/libro/portada-libro-historia-de-cea.jpg"
              alt="Portada del libro «La historia de Cea. Mil años de un pueblo de León y de su castillo», con un dibujo del castillo"
              width={909}
              height={1287}
              loading="lazy"
            />
            <span className={styles.libroLomo} aria-hidden="true" />
          </div>
          <span className={styles.libroSombra} aria-hidden="true" />
        </div>

        <div className={styles.libroTexto}>
          <span className={styles.libroKicker}>Nuevo · Edición de 2026</span>
          <Heading as="h2" className={styles.libroTitulo}>
            La historia de Cea, ahora en un libro
          </Heading>
          <p className={styles.libroSubtitulo}>Mil años de un pueblo de León y de su castillo</p>
          <p className={styles.libroParrafo}>
            Todo lo que cuenta esta web, reunido y maquetado para leerlo despacio: del castro
            vacceo al éxodo rural, de la reina Urraca a Las Candelas, y una parte entera dedicada al
            castillo, con las vistas en sección de su reconstrucción en 3D.
          </p>
          <ul className={styles.libroDatos}>
            <li><strong>+200</strong><span>páginas</span></li>
            <li><strong>9</strong><span>partes</span></li>
            <li><strong>42</strong><span>capítulos</span></li>
            <li><strong>2026</strong><span>edición no venal</span></li>
          </ul>
          <div className={styles.libroBotones}>
            {LIBRO_PDF ? (
              <a className={styles.libroBotonPrimario} href={LIBRO_PDF} target="_blank" rel="noopener noreferrer">
                Quiero un ejemplar
              </a>
            ) : (
              <a className={styles.libroBotonPrimario} href={`mailto:${email}?subject=${asunto}`}>
                Quiero un ejemplar
              </a>
            )}
            <Link className={styles.libroBotonSecundario} to="/docs/historia/intro">
              Leerlo en la web
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** El castillo: anticipo de su portada, con la reconstrucción en 3D. */
function SeccionCastillo() {
  return (
    <section className={styles.castillo}>
      <div className={`container ${styles.castilloInner}`}>
        <div className={styles.castilloTexto}>
          <span className={styles.castilloKicker}>El símbolo de Cea</span>
          <Heading as="h2" className={styles.castilloTitulo}>
            El castillo de Cea, reconstruido en 3D
          </Heading>
          <p>
            Una torre artillera del siglo XV con cuatro torrecillas en esvástica, «excepcional en
            su época», que hoy se desmorona sobre el cerro del río Cea. Hemos reconstruido cómo
            pudo ser: gírala, acércate y descubre cómo se defendía.
          </p>
          <ul className={styles.castilloDatos}>
            <li><strong>1451–1500</strong> se levanta la torre</li>
            <li><strong>16,4 m</strong> hasta las almenas</li>
            <li><strong>2008</strong> entra en la Lista Roja</li>
          </ul>
          <div className={styles.castilloBotones}>
            <Link className={styles.castilloBotonPrimario} to="/castillo#modelo-3d">
              Girar el modelo en 3D
            </Link>
            <Link className={styles.castilloBotonSecundario} to="/explorar">
              Recorrerlo a pie
            </Link>
            <Link className={styles.castilloBotonSecundario} to="/castillo">
              Todo sobre el castillo de Cea
            </Link>
            <Link className={styles.castilloBotonSecundario} to="/juego">
              Jugar: El rey cautivo
            </Link>
          </div>
        </div>

        <Link to="/castillo#modelo-3d" className={styles.castilloVisual} aria-label="Abrir la reconstrucción en 3D del castillo de Cea">
          <img
            className={styles.castilloRender}
            src="/img/castillo/reconstruccion/esquina-sureste.jpg"
            alt="Reconstrucción en 3D del castillo de Cea completo, con sus torrecillas, la garrucha de la puerta lateral y el recinto"
            loading="lazy"
          />
          <img
            className={styles.castilloFoto}
            src="/img/castillo/portada/min/foto-24.jpg"
            alt="La torre del castillo de Cea hoy, sobre el cortado del cerro"
            loading="lazy"
          />
          <span className={styles.castilloSello}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" /><path d="m3 7 9 5 9-5M12 12v10" />
            </svg>
            Modelo 3D interactivo
          </span>
          <span className={styles.castilloEtiquetas} aria-hidden="true">
            <span>Así pudo ser</span>
            <span>Así está hoy</span>
          </span>
        </Link>
      </div>
    </section>
  );
}

/** Cinta con todas las fotos: castillo + recuerdos del pueblo. */
function SeccionCinta() {
  return (
    <section className={styles.cintaSeccion}>
      <div className="container">
        <div className={styles.mapaCabecera}>
          <span className={styles.mapaKicker}>El archivo</span>
          <Heading as="h2" className={styles.mapaTitulo}>
            La memoria, en imágenes
          </Heading>
          <p className={styles.mapaTexto}>
            Más de 60 fotografías del castillo y del pueblo de otro tiempo. Pulsa cualquiera para
            verla en grande con su ficha de archivo.
          </p>
        </div>
      </div>
      <GaleriaCinta duracion={90} />
      <p className={styles.cintaCtas}>
        <Link className="button button--secondary" to="/docs/castillo/fotos">
          Galería del castillo
        </Link>{' '}
        <Link className="button button--secondary" to="/recuerdos">
          Recuerdos del pueblo
        </Link>
      </p>
    </section>
  );
}

/** El territorio: mapa interactivo centrado en Cea. */
function SeccionMapa() {
  return (
    <section className={styles.mapaSeccion}>
      <div className="container">
        <div className={styles.mapaCabecera}>
          <span className={styles.mapaKicker}>El territorio</span>
          <Heading as="h2" className={styles.mapaTitulo}>
            Donde ocurre esta historia
          </Heading>
          <p className={styles.mapaTexto}>
            En la vega del río Cea, entre Sahagún y las primeras lomas hacia la montaña leonesa.
            Explora el mapa: aquí iremos marcando los escenarios de cada capítulo.
          </p>
        </div>
        <MapaCea alto={480} zoom={13} />
      </div>
    </section>
  );
}

export default function Home(): JSX.Element {
  return (
    <Layout
      title="Mil años de historia de Cea (León)"
      description="La historia del pueblo de Cea (León), de los vacceos al siglo XXI: su castillo del siglo XV reconstruido en 3D, el puente, la Nodicia de Kesos, la memoria de sus gentes y el nuevo libro.">
      <Head>
        <script type="application/ld+json">{JSON.stringify(LIBRO_JSONLD)}</script>
      </Head>
      {/* La malla de escudos cubre solo el hero: la sección "Explora la memoria
          de Cea" lleva su propio vídeo de fondo y debe quedar limpia. */}
      <div className={styles.heroBlock}>
        <div className={styles.escudoMalla} aria-hidden="true" />
        <HomepageHeader />
      </div>
      <section className={styles.entra} aria-label="El castillo en 3D: explorar y jugar">
        <div className="container">
          <EntraCastillo />
        </div>
      </section>
      <HomepageFeatures />
      <main>
        <SeccionLibro />
        <SeccionCastillo />
        <SeccionCinta />
        <SeccionMapa />
        <section className={styles.colaboraSeccion}>
          <div className="container">
            <Colaborar />
          </div>
        </section>
      </main>
    </Layout>
  );
}
