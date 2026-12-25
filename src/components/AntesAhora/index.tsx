import { useRef, useState } from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

/* Comparativa «Así pudo ser / Hoy»: la reconstrucción 3D superpuesta a una foto actual,
 * con un deslizador para pasar de una a otra. Las imágenes salen de modelo-3d/compara_v2.py
 * (misma cámara que la foto, por eso encajan). */

export type Comparativa = {
  id: string;
  etiqueta: string;
  hoy: string;
  reconstruccion: string;
  ancho: number;
  alto: number;
  pie: string;
  credito?: string;
  creditoUrl?: string;
  /** Ancho máximo en px (fotos de poca resolución). */
  maxAncho?: number;
  /** Posición inicial del deslizador (%), para que el castillo quede del lado reconstruido. */
  inicio?: number;
};

export const COMPARATIVAS: Comparativa[] = [
  {
    id: 'cara-este',
    etiqueta: 'Cara este',
    hoy: '/img/castillo/comparativa/cara-este-hoy.jpg',
    reconstruccion: '/img/castillo/comparativa/cara-este-reconstruccion.jpg',
    ancho: 1800,
    alto: 1200,
    pie: 'La cara este, la de la puerta baja. Los cantos de las dos torrecillas y la línea de almenas coinciden con la foto; el boquete es la ventana enrejada de la estancia principal y la esquina derrumbada de la derecha vuelve a su sitio.',
    credito: 'Foto: Rodelar (Wikimedia Commons, CC BY-SA 4.0)',
    creditoUrl: 'https://commons.wikimedia.org/wiki/Category:Castillo_de_Cea',
  },
  {
    id: 'cara-este-norte',
    etiqueta: 'En escorzo',
    hoy: '/img/castillo/comparativa/cara-este-norte-hoy.jpg',
    reconstruccion: '/img/castillo/comparativa/cara-este-norte-reconstruccion.jpg',
    ancho: 1800,
    alto: 1200,
    pie: 'La misma cara, muy de cerca y desde el norte. A la derecha, todo lo que se ha perdido: el tramo norte del muro y su esquina.',
    credito: 'Foto: Rodelar (Wikimedia Commons, CC BY-SA 4.0)',
    creditoUrl: 'https://commons.wikimedia.org/wiki/Category:Castillo_de_Cea',
  },
  {
    id: 'esquina',
    etiqueta: 'Esquina sureste',
    hoy: '/img/castillo/comparativa/esquina-hoy.jpg',
    reconstruccion: '/img/castillo/comparativa/esquina-reconstruccion.jpg',
    ancho: 1800,
    alto: 1200,
    pie: 'La esquina sureste: la torrecilla sureste y la cara sur, donde el boquete coincide con la puerta lateral del primer piso.',
    credito: 'Foto: Rodelar (Wikimedia Commons, CC BY-SA 4.0)',
    creditoUrl: 'https://commons.wikimedia.org/wiki/Category:Castillo_de_Cea',
  },
  {
    id: 'dron-este',
    etiqueta: 'Desde el aire',
    hoy: '/img/castillo/comparativa/dron-este-hoy.jpg',
    reconstruccion: '/img/castillo/comparativa/dron-este-reconstruccion.jpg',
    ancho: 1400,
    alto: 786,
    pie: 'El cerro desde el este, con el pueblo a la izquierda y el río Cea a la derecha. La muralla del modelo cae sobre el lienzo que aún queda en el borde del cortado; el resto de su trazado es aproximado.',
    credito: 'Foto: Isaías Prado Novoa',
  },
  {
    id: 'oeste-vega',
    etiqueta: 'Desde la vega',
    hoy: '/img/castillo/comparativa/oeste-vega-hoy.jpg',
    reconstruccion: '/img/castillo/comparativa/oeste-vega-reconstruccion.jpg',
    ancho: 1800,
    alto: 506,
    inicio: 70,
    pie: 'Desde la vega, al oeste. La cara oeste está derrumbada y hoy se ve el interior de la torre; a la izquierda, la torrecilla noreste, de la que solo queda la parte baja.',
    credito: 'Foto: Javier Fernández',
  },
];

type Props = { lista?: Comparativa[] };

export default function AntesAhora({ lista = COMPARATIVAS }: Props): JSX.Element {
  const [actual, setActual] = useState(0);
  const [pos, setPos] = useState(lista[0]?.inicio ?? 50);
  const marco = useRef<HTMLDivElement>(null);
  const arrastrando = useRef(false);
  const c = lista[actual];
  const hoy = useBaseUrl(c.hoy);
  const rec = useBaseUrl(c.reconstruccion);

  const mover = (clientX: number) => {
    const r = marco.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <div className={styles.comparativa}>
      {lista.length > 1 && (
        <div className={styles.pestanas} role="tablist" aria-label="Punto de vista">
          {lista.map((x, i) => (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={i === actual}
              className={i === actual ? styles.activa : ''}
              onClick={() => {
                setActual(i);
                setPos(x.inicio ?? 50);
              }}>
              {x.etiqueta}
            </button>
          ))}
        </div>
      )}

      <div
        ref={marco}
        className={styles.marco}
        style={{
          aspectRatio: `${c.ancho} / ${c.alto}`,
          // que quepa entera en pantalla, y sin ampliar más de la cuenta las fotos pequeñas
          maxWidth: `min(${c.maxAncho ?? 2000}px, calc(78vh * ${(c.ancho / c.alto).toFixed(3)}))`,
        }}
        onPointerDown={(e) => {
          arrastrando.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          mover(e.clientX);
        }}
        onPointerMove={(e) => arrastrando.current && mover(e.clientX)}
        onPointerUp={() => (arrastrando.current = false)}
        onPointerCancel={() => (arrastrando.current = false)}>
        <img src={hoy} alt={`${c.etiqueta}: estado actual del castillo de Cea`} width={c.ancho} height={c.alto} draggable={false} />
        <img
          src={rec}
          alt={`${c.etiqueta}: reconstrucción hipotética superpuesta a la foto`}
          className={styles.encima}
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          width={c.ancho}
          height={c.alto}
          draggable={false}
        />
        <span className={`${styles.rotulo} ${styles.izq}`} style={{ opacity: pos > 12 ? 1 : 0 }}>
          Así pudo ser
        </span>
        <span className={`${styles.rotulo} ${styles.der}`} style={{ opacity: pos < 88 ? 1 : 0 }}>
          Hoy
        </span>
        <div className={styles.linea} style={{ left: `${pos}%` }} aria-hidden="true">
          <span className={styles.asa}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(pos)}
          onChange={(e) => setPos(Number(e.target.value))}
          className={styles.rango}
          aria-label="Desliza para comparar la reconstrucción con el estado actual"
        />
      </div>
      <p className={styles.pie}>
        {c.pie}
        {c.credito && (
          <span className={styles.credito}>
            {' '}
            {c.creditoUrl ? (
              <a href={c.creditoUrl} target="_blank" rel="noopener noreferrer">
                {c.credito}
              </a>
            ) : (
              c.credito
            )}
            .
          </span>
        )}
      </p>
    </div>
  );
}
