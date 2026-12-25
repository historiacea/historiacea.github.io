import { useEffect, useState } from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

/* «Verlo en tu móvil»: la realidad aumentada es lo mejor del modelo 3D.
 * - En el móvil: lleva al visor y deja listo el botón grande que abre la RA (un toque).
 * - En el ordenador: enseña un QR que abre la página en el móvil directamente en la RA (#ra). */

function esMovil(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;
}

const Icono = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <rect x="6.5" y="2" width="11" height="20" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 7.2l3.3 1.9v3.8L12 14.8l-3.3-1.9V9.1L12 7.2z" fill="currentColor" />
    <circle cx="12" cy="18.6" r="0.9" fill="currentColor" />
  </svg>
);

type Props = { variante?: 'boton' | 'franja' };

export default function VerEnMovil({ variante = 'boton' }: Props): JSX.Element {
  const [movil, setMovil] = useState(false);
  const [qr, setQr] = useState(false);
  const qrSrc = useBaseUrl('/img/castillo/qr-castillo-ra.svg');

  useEffect(() => setMovil(esMovil()), []);
  useEffect(() => {
    if (!qr) return;
    const cerrar = (e: KeyboardEvent) => e.key === 'Escape' && setQr(false);
    window.addEventListener('keydown', cerrar);
    return () => window.removeEventListener('keydown', cerrar);
  }, [qr]);

  const pulsar = () => {
    if (movil) window.dispatchEvent(new Event('castillo3d:ra'));
    else setQr(true);
  };

  const ventanaQR = qr && (
    <div className={styles.fondo} role="dialog" aria-modal="true" aria-label="Ver el castillo en tu móvil" onClick={() => setQr(false)}>
      <div className={styles.ventana} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={styles.cerrar} onClick={() => setQr(false)} aria-label="Cerrar">
          ×
        </button>
        <img src={qrSrc} alt="Código QR para abrir el castillo en realidad aumentada en el móvil" width={220} height={220} />
        <div>
          <strong>Escanéalo con la cámara del móvil</strong>
          <p>
            Se abre esta página directamente en el modelo 3D. Toca <em>«Verlo en tu espacio»</em>,
            apunta al suelo y la torre aparece delante de ti, a escala: puedes rodearla, acercarte a la
            puerta o mirar desde abajo las almenas.
          </p>
          <p className={styles.nota}>Funciona en Android (Chrome) y en iPhone o iPad (Safari).</p>
        </div>
      </div>
    </div>
  );

  if (variante === 'franja') {
    return (
      <div className={styles.franja}>
        <span className={styles.franjaIcono}>
          <Icono />
        </span>
        <div className={styles.franjaTexto}>
          <strong>Lo mejor, en el móvil: el castillo en tu salón o en la calle</strong>
          <span>
            {movil
              ? 'Pulsa «Verlo en tu espacio» en el visor y apunta al suelo: la torre aparece a escala, con sus 10 puntos explicados, y puedes rodearla.'
              : 'Con realidad aumentada, la torre aparece delante de ti a escala, con sus 10 puntos explicados, y puedes rodearla. Escanea el código con el móvil.'}
          </span>
        </div>
        <button type="button" className={styles.franjaBoton} onClick={pulsar}>
          {movil ? 'Verlo en mi espacio' : 'Ver el código QR'}
        </button>
        {ventanaQR}
      </div>
    );
  }

  return (
    <>
      <button type="button" className={styles.boton} onClick={pulsar} title="Realidad aumentada: la torre en tu salón o en la calle">
        <Icono />
        Verlo en tu móvil (RA)
      </button>
      {ventanaQR}
    </>
  );
}
