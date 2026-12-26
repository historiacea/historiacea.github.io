import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Heading from '@theme/Heading';
import styles from './styles.module.css';

/* Entrada al castillo en 3D, en una sola tarjeta: el paseo libre (/explorar) y el juego (/juego).
 * Las imágenes son capturas del propio paseo y del juego. */
export default function EntraCastillo(): JSX.Element {
  const puerta = useBaseUrl('/img/castillo/juego/explorar-puerta.jpg');
  const patio = useBaseUrl('/img/castillo/juego/explorar-estancia.jpg');
  const juego = useBaseUrl('/img/castillo/juego/rey-cautivo.jpg');
  return (
    <div className={styles.explorar}>
      <img src={puerta} alt="La puerta del castillo de Cea vista desde el puente, tal como se ve en el paseo en 3D" className={styles.fondo} width={1600} height={1000} loading="lazy" />
      <div className={styles.texto}>
        <span className={styles.kicker}>En 3D · gratis, en el navegador</span>
        <Heading as="h2" className={styles.titulo}>Entra en el castillo</Heading>
        <p>
          Cruza el puente y recórrelo a pie, como si estuvieras allí: el patio, la torre por dentro,
          la mazmorra y la azotea, con lo que se sabe de cada sitio.
        </p>
        <p className={styles.juego}>
          O juega a <strong>El rey cautivo</strong>: hacia 1053, Fernando I encadena en Cea a su
          hermano García de Navarra. Entra, sube por la torre y libéralo. Unos cinco minutos.
        </p>
        <div className={styles.botones}>
          <Link to="/explorar" className={styles.boton}>
            Explorar el castillo
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </Link>
          <Link to="/juego" className={styles.botonJuego}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            Jugar: El rey cautivo
          </Link>
        </div>
        <span className={styles.nota}>Sin instalar nada, en el móvil o en el ordenador.</span>
      </div>
      <div className={styles.vistas} aria-hidden="true">
        <Link to="/explorar" tabIndex={-1} className={styles.vista}>
          <img src={patio} alt="" width={800} height={500} loading="lazy" />
          <span>El paseo</span>
        </Link>
        <Link to="/juego" tabIndex={-1} className={styles.vista}>
          <img src={juego} alt="" width={800} height={500} loading="lazy" />
          <span>El juego</span>
        </Link>
      </div>
    </div>
  );
}
