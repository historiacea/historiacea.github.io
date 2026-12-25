import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

/* Acceso al juego del castillo («El rey cautivo», /juego). */
export default function BannerJuego(): JSX.Element {
  const img = useBaseUrl('/img/castillo/juego/rey-cautivo.jpg');
  return (
    <div className={styles.banner}>
      <img src={img} alt="Fortún, con la espada en alto, defiende al rey García en el patio del castillo" className={styles.fondo} loading="lazy" />
      <div className={styles.texto}>
        <span className={styles.kicker}>Juego · gratis, en el navegador</span>
        <h2 className={styles.titulo}>El rey cautivo</h2>
        <p>
          Hacia 1053, Fernando I manda encadenar en Cea a su hermano García de Navarra. Entra en el
          castillo, sube por la torre y libéralo. Unos cinco minutos, en el móvil o en el ordenador.
        </p>
        <Link className={styles.boton} to="/juego">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
          Jugar ahora
        </Link>
      </div>
    </div>
  );
}
