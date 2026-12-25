import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Heading from '@theme/Heading';
import BannerJuego from '@site/src/components/BannerJuego';
import styles from './styles.module.css';

/* Entrada al castillo en 3D: el paseo libre (/explorar), en grande, y debajo el juego (/juego).
 * Las imágenes son capturas del propio paseo. */
export default function EntraCastillo(): JSX.Element {
  const puerta = useBaseUrl('/img/castillo/juego/explorar-puerta.jpg');
  const patio = useBaseUrl('/img/castillo/juego/explorar-patio.jpg');
  const estancia = useBaseUrl('/img/castillo/juego/explorar-estancia.jpg');
  return (
    <div className={styles.bloque}>
      <Link to="/explorar" className={styles.explorar}>
        <img src={puerta} alt="La puerta del castillo de Cea vista desde el puente, tal como se ve en el paseo en 3D" className={styles.fondo} width={1600} height={1000} loading="lazy" />
        <div className={styles.texto}>
          <Heading as="h2" className={styles.titulo}>Entra en el castillo</Heading>
          <p>
            Cruza el puente y recórrelo a pie, como si estuvieras allí: el patio, la torre por
            dentro, la mazmorra y la azotea. Sin instalar nada, en el móvil o en el ordenador.
          </p>
          <span className={styles.boton}>
            Explorar el castillo
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </div>
        <div className={styles.vistas} aria-hidden="true">
          <img src={patio} alt="" width={800} height={500} loading="lazy" />
          <img src={estancia} alt="" width={800} height={500} loading="lazy" />
        </div>
      </Link>
      <BannerJuego />
    </div>
  );
}
