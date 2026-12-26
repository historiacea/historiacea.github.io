import { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import type { EstadoUi, Juego } from './motor';
import { LUGARES, PARADAS, PUNTOS_PASEO } from './lugares';
import { EPILOGO, PROLOGO, SUBTITULO, TITULO } from './guion';
import styles from './styles.module.css';

/**
 * «El rey cautivo»: aventura corta en 3D dentro de la reconstrucción del castillo.
 *
 * - guion.ts       textos (historia, diálogos, epílogo)
 * - mundo.ts       escenario y colisiones
 * - personajes.ts  figuras y caballos
 * - motor.ts       reglas del juego
 * - sonido.ts      efectos y música
 * - lugares.ts     carteles y paradas del paseo
 *
 * Con `explorar`, el mismo castillo sin historia ni enemigos, visto con los ojos de quien pasea (/explorar).
 *
 * three.js y el modelo solo se descargan al entrar en la página del juego.
 */

const INICIAL: EstadoUi = {
  fase: 'cargando', progreso: 0, vida: 100, objetivo: '', accion: null, dialogo: null, voz: null,
  jefe: null, pausa: false, negro: false, descenso: false, cine: false,
  lugar: null, punto: null, vistos: 0, agachado: false, ojos: false,
};

const TECLAS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

const Icono = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ESPADA = 'M20 3.5 9.5 14M20 3.5l-.6 4L11 16M20 3.5l-4 .6L7.5 12.5M6 11.5l6.5 6.5M8.5 15.5 4 20';
const ESCUDO = 'M12 3c2.5 1.4 5 2 7.5 2 0 7-2 12.5-7.5 16C6.5 17.5 4.5 12 4.5 5 7 5 9.5 4.4 12 3zM12 3v18';
const SALTO = 'M12 20V5M5.5 11.5 12 5l6.5 6.5';

const AGACHA = 'M12 4v11M5.5 9 12 15.5 18.5 9M5 20h14';
const OJO = 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z';

export default function JuegoCastillo({ explorar = false }: { explorar?: boolean }): JSX.Element {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const marcador = useRef<HTMLDivElement>(null);
  const juego = useRef<Juego | null>(null);
  const palanca = useRef<HTMLDivElement>(null);
  const [e, setE] = useState<EstadoUi>(INICIAL);
  const [tactil, setTactil] = useState(false);
  const [mudo, setMudo] = useState(false);
  const [partida, setPartida] = useState(0);
  const [pagina, setPagina] = useState(-1); // −1: portada; 0…: prólogo
  const estado = useRef(e);
  estado.current = e;

  // Crea el motor (y otro nuevo al volver a jugar)
  useEffect(() => {
    let vivo = true;
    const movil = window.matchMedia('(pointer: coarse)').matches;
    setTactil(movil);
    setE(INICIAL);
    import('./motor')
      .then(async ({ Juego }) => {
        if (!vivo || !lienzo.current) return;
        const j = new Juego(
          lienzo.current,
          { set: (p) => vivo && setE((s) => ({ ...s, ...p })), marcador: () => marcador.current },
          movil,
          explorar,
        );
        juego.current = j;
        if (window.location.hash === '#prueba') (window as any).__juego = j; // para las pruebas automáticas
        await j.cargar();
      })
      .catch((err) => {
        console.error(err);
        if (vivo) setE((s) => ({ ...s, fase: 'error' }));
      });
    const medir = () => juego.current?.ajustar();
    window.addEventListener('resize', medir);
    return () => {
      vivo = false;
      window.removeEventListener('resize', medir);
      juego.current?.destruir();
      juego.current = null;
    };
  }, [partida, explorar]);

  const pausar = useCallback((si: boolean) => {
    if (estado.current.fase !== 'jugando') return;
    juego.current?.pausar(si);
    if (si) document.exitPointerLock?.();
  }, []);

  // Teclado y ratón
  useEffect(() => {
    const pulsadas = new Set<string>();
    const mover = () => {
      const j = juego.current;
      if (!j) return;
      let x = 0;
      let y = 0;
      let gira = 0;
      for (const k of pulsadas) {
        // En el paseo, las flechas laterales giran: así basta con el teclado
        if (explorar && (k === 'ArrowLeft' || k === 'ArrowRight')) gira += k === 'ArrowLeft' ? -1 : 1;
        else if (TECLAS[k]) { x += TECLAS[k][0]; y += TECLAS[k][1]; }
      }
      j.entrada.gira = gira;
      j.entrada.corre = pulsadas.has('ShiftLeft') || pulsadas.has('ShiftRight');
      j.entrada.x = Math.sign(x);
      j.entrada.y = Math.sign(y);
      j.entrada.escudo = !explorar && (pulsadas.has('KeyK') || pulsadas.has('ShiftLeft') || pulsadas.has('raton2'));
    };
    const baja = (ev: KeyboardEvent) => {
      const j = juego.current;
      if (!j || estado.current.fase !== 'jugando') return;
      if (ev.code === 'Escape' || ev.code === 'KeyP') return pausar(!j.enPausa);
      if (j.enPausa || (ev.target as HTMLElement).closest?.('a')) return;
      if (TECLAS[ev.code] || ev.code === 'Space') ev.preventDefault();
      if (!ev.repeat) {
        if (ev.code === 'Space') j.saltar();
        if (ev.code === 'KeyJ') j.atacar();
        if (ev.code === 'KeyC') j.agacharse();
        if (ev.code === 'KeyV' && explorar) j.verOjos();
        if (ev.code === 'KeyE' || ev.code === 'Enter') { ev.preventDefault(); j.accion(); }
      }
      pulsadas.add(ev.code);
      mover();
    };
    const sube = (ev: KeyboardEvent) => { pulsadas.delete(ev.code); mover(); };
    const suelta = () => { pulsadas.clear(); mover(); };
    const cv = lienzo.current!;
    const pulsa = (ev: MouseEvent) => {
      const j = juego.current;
      if (!j || estado.current.fase !== 'jugando' || (ev as any).sourceCapabilities?.firesTouchEvents) return;
      if (ev.button === 2) { pulsadas.add('raton2'); return mover(); }
      if (document.pointerLockElement !== cv) (cv.requestPointerLock?.() as any)?.catch?.(() => {});
      if (ev.button === 0) j.atacar();
    };
    const levanta = (ev: MouseEvent) => { if (ev.button === 2) { pulsadas.delete('raton2'); mover(); } };
    const mueve = (ev: MouseEvent) => {
      if (document.pointerLockElement === cv) juego.current?.girar(ev.movementX * 0.0024, ev.movementY * 0.0019);
    };
    const oculta = () => { if (document.hidden) pausar(true); };
    const menu = (ev: Event) => ev.preventDefault();
    const toque = () => setTactil(true);
    // Esc suelta el ratón antes de llegar como tecla: también es pausa
    const cerrojo = () => { if (!document.pointerLockElement && !document.hidden && estado.current.fase === 'jugando' && !juego.current?.enPausa) pausar(true); };
    window.addEventListener('keydown', baja);
    window.addEventListener('keyup', sube);
    window.addEventListener('blur', suelta);
    window.addEventListener('mouseup', levanta);
    window.addEventListener('mousemove', mueve);
    window.addEventListener('touchstart', toque, { once: true, passive: true });
    document.addEventListener('visibilitychange', oculta);
    document.addEventListener('pointerlockchange', cerrojo);
    cv.addEventListener('mousedown', pulsa);
    cv.addEventListener('contextmenu', menu);
    return () => {
      window.removeEventListener('keydown', baja);
      window.removeEventListener('keyup', sube);
      window.removeEventListener('blur', suelta);
      window.removeEventListener('mouseup', levanta);
      window.removeEventListener('mousemove', mueve);
      window.removeEventListener('touchstart', toque);
      document.removeEventListener('visibilitychange', oculta);
      document.removeEventListener('pointerlockchange', cerrojo);
      cv.removeEventListener('mousedown', pulsa);
      cv.removeEventListener('contextmenu', menu);
    };
  }, [pausar, explorar]);

  // Al terminar o caer, se devuelve el puntero para poder pulsar los botones
  useEffect(() => {
    if (e.fase === 'fin' || e.fase === 'caido') document.exitPointerLock?.();
  }, [e.fase]);

  // Pantalla táctil: palanca en la mitad izquierda, mirar en la derecha
  const dedo = useRef({ mover: -1, mirar: -1, x0: 0, y0: 0, x: 0, y: 0 });
  const alTocar = (ev: React.PointerEvent) => {
    if (ev.pointerType === 'mouse') return;
    const d = dedo.current;
    const caja = ev.currentTarget.getBoundingClientRect();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    if (ev.clientX - caja.left < caja.width * 0.45 && d.mover < 0) {
      d.mover = ev.pointerId;
      d.x0 = ev.clientX;
      d.y0 = ev.clientY;
      const p = palanca.current!;
      p.style.left = `${ev.clientX - caja.left}px`;
      p.style.top = `${ev.clientY - caja.top}px`;
      p.dataset.activa = '1';
    } else if (d.mirar < 0) {
      d.mirar = ev.pointerId;
      d.x = ev.clientX;
      d.y = ev.clientY;
    }
  };
  const alArrastrar = (ev: React.PointerEvent) => {
    const d = dedo.current;
    const j = juego.current;
    if (!j) return;
    if (ev.pointerId === d.mover) {
      let x = (ev.clientX - d.x0) / 52;
      let y = (ev.clientY - d.y0) / 52;
      const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      j.entrada.x = x;
      j.entrada.y = -y;
      (palanca.current!.firstElementChild as HTMLElement).style.transform = `translate(${x * 38}px, ${y * 38}px)`;
    } else if (ev.pointerId === d.mirar) {
      j.girar((ev.clientX - d.x) * 0.0062, (ev.clientY - d.y) * 0.0045);
      d.x = ev.clientX;
      d.y = ev.clientY;
    }
  };
  const soltar = useCallback(() => {
    dedo.current.mover = -1;
    const p = palanca.current;
    if (p) {
      delete p.dataset.activa;
      p.style.left = p.style.top = '';
      (p.firstElementChild as HTMLElement).style.transform = '';
    }
    if (juego.current) juego.current.entrada.x = juego.current.entrada.y = 0;
  }, []);
  const alSoltar = (ev: React.PointerEvent) => {
    const d = dedo.current;
    if (ev.pointerId === d.mover) soltar();
    if (ev.pointerId === d.mirar) d.mirar = -1;
  };

  const pulsar = (f: (j: Juego) => void) => ({
    onPointerDown: (ev: React.PointerEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (juego.current) f(juego.current);
    },
    onContextMenu: (ev: React.MouseEvent) => ev.preventDefault(),
  });

  const empezar = () => {
    juego.current?.empezar();
    if (!tactil) (lienzo.current?.requestPointerLock?.() as any)?.catch?.(() => {});
    lienzo.current?.focus();
  };
  const reanudar = () => {
    pausar(false);
    if (!tactil) (lienzo.current?.requestPointerLock?.() as any)?.catch?.(() => {});
  };
  const otraVez = () => {
    setPagina(-1);
    setPartida((n) => n + 1);
  };
  const alternarSonido = () => {
    juego.current?.sonido.silenciar(!mudo);
    setMudo(!mudo);
  };

  const jugando = e.fase === 'jugando' && !e.cine;
  const mandos = jugando && !e.dialogo && !e.pausa;

  return (
    <div className={styles.juego}>
      <canvas ref={lienzo} key={partida} className={styles.lienzo} tabIndex={-1} aria-label={explorar ? 'Paseo en 3D por el castillo de Cea' : 'Juego en 3D dentro del castillo de Cea'} />

      {/* Mandos táctiles */}
      <div
        className={styles.tacto}
        style={{ display: tactil && mandos ? undefined : 'none' }}
        onPointerDown={alTocar}
        onPointerMove={alArrastrar}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onLostPointerCapture={alSoltar}>
        <div ref={palanca} className={styles.palanca}><span /></div>
        <div className={styles.botones}>
          {!e.descenso && (
            <button type="button" className={styles.btnAgachar} aria-label="Agacharse" aria-pressed={e.agachado} {...pulsar((j) => j.agacharse())}><Icono d={AGACHA} /></button>
          )}
          {explorar && (
            <button type="button" className={styles.btnEscudo} aria-label={e.ojos ? 'Ver al personaje desde fuera' : 'Ver con sus ojos'} {...pulsar((j) => j.verOjos())}><Icono d={OJO} /></button>
          )}
          {!e.descenso && !explorar && (
            <>
              <button type="button" className={styles.btnAtacar} aria-label="Atacar" {...pulsar((j) => j.atacar())}><Icono d={ESPADA} /></button>
              <button
                type="button"
                className={styles.btnEscudo}
                aria-label="Escudo (mantener)"
                {...pulsar((j) => { j.entrada.escudo = true; })}
                onPointerUp={() => juego.current && (juego.current.entrada.escudo = false)}
                onPointerCancel={() => juego.current && (juego.current.entrada.escudo = false)}
                onPointerLeave={() => juego.current && (juego.current.entrada.escudo = false)}>
                <Icono d={ESCUDO} />
              </button>
            </>
          )}
          <button type="button" className={e.descenso ? styles.btnAtacar : explorar ? styles.btnSaltarSolo : styles.btnSaltar} aria-label="Saltar" {...pulsar((j) => j.saltar())}><Icono d={SALTO} /></button>
        </div>
      </div>

      <div ref={marcador} className={styles.marcador} aria-hidden="true"><i /><span /></div>

      {jugando && (
        <>
          <div className={styles.arriba}>
            {!explorar && <div className={styles.vida} role="meter" aria-label="Vida" aria-valuenow={Math.round(e.vida)} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${e.vida}%` }} />
            </div>}
            {e.objetivo && <p className={styles.objetivo} aria-live="polite">{e.objetivo}</p>}
          </div>
          {explorar ? (
            <button type="button" className={`${styles.btnPausa} ${styles.btnIr}`} onClick={() => pausar(true)}>{!tactil && <kbd>Esc</kbd>}Ir a…</button>
          ) : (
            <button type="button" className={styles.btnPausa} aria-label="Pausa" onClick={() => pausar(true)}><Icono d="M8.5 5v14M15.5 5v14" /></button>
          )}
          {e.lugar && !e.pausa && !e.punto && (
            <p key={e.lugar.n} className={styles.cartel} aria-live="polite">{e.lugar.texto}</p>
          )}
          {e.punto && !e.pausa && (
            <div key={e.punto.id} className={`${styles.ficha} ${e.punto.n === '!' ? styles.fichaAviso : ''}`} role="status" aria-live="polite">
              <span className={styles.fichaNum} aria-hidden="true">{e.punto.n}</span>
              <div>
                <p className={styles.fichaTitulo}>
                  {e.punto.n !== '!' && <span className={styles.fichaDe}>Punto {e.punto.n} de 10 · </span>}
                  {e.punto.titulo}
                </p>
                <p className={styles.fichaTexto}>{e.punto.texto}</p>
              </div>
              <button type="button" className={styles.fichaCerrar} aria-label="Cerrar" onClick={() => juego.current?.cerrarPunto()}>×</button>
            </div>
          )}
          {e.jefe !== null && !e.dialogo && (
            <div className={styles.jefe}><span>El alcaide de Cea</span><div><i style={{ width: `${e.jefe * 100}%` }} /></div></div>
          )}
          {e.voz && !e.dialogo && (
            <p key={e.voz.n} className={styles.voz} aria-live="polite">{e.voz.quien && <b>{e.voz.quien}: </b>}{e.voz.texto}</p>
          )}
          {mandos && e.descenso && (
            <p className={styles.pista}>{tactil ? 'Pulsa la flecha para impulsarte en el muro y muévete a los lados' : 'Espacio para impulsarte en el muro · A y D para moverte a los lados'}</p>
          )}
          {mandos && e.accion && (
            <button type="button" className={styles.accion} {...pulsar((j) => j.accion())}>
              {!tactil && <kbd>E</kbd>}{e.accion}
            </button>
          )}
          {e.dialogo && !e.pausa && (
            <button type="button" className={styles.dialogo} onClick={() => juego.current?.siguiente()} aria-live="polite">
              <strong>{e.dialogo.quien}</strong>
              <span>{e.dialogo.texto}</span>
              <em>{tactil ? 'Toca para seguir' : 'Clic o E para seguir'}</em>
            </button>
          )}
        </>
      )}

      <div className={`${styles.negro} ${e.negro ? styles.negroSi : ''}`} />
      {e.fase === 'jugando' && e.vida < 35 && <div className={styles.peligro} />}

      {/* Portada, prólogo y carga */}
      {(e.fase === 'cargando' || e.fase === 'portada') && (
        <div className={`${styles.portada} ${e.fase === 'cargando' ? styles.portadaCarga : pagina >= 0 || explorar ? styles.portadaTexto : ''}`}>
          {pagina < 0 ? (
            <div className={styles.titular}>
              <h1>{explorar ? 'Entra en el castillo' : TITULO}</h1>
              <p>{explorar ? 'Recorre la torre, el patio y la mazmorra a tu aire, sin enemigos ni misiones' : SUBTITULO}</p>
              {explorar && e.fase === 'portada' && <Controles tactil={tactil} explorar />}
              {e.fase === 'cargando' ? (
                <div className={styles.carga} role="progressbar" aria-label="Cargando el castillo" aria-valuenow={Math.round(e.progreso * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${e.progreso * 100}%` }} />
                </div>
              ) : (
                <button type="button" className={styles.principal} onClick={explorar ? empezar : () => setPagina(0)}>{explorar ? 'Entrar' : 'Empezar'}</button>
              )}
              <div className={styles.salidas}>
                <Link to={explorar ? '/juego' : '/explorar'} className={styles.salir}>{explorar ? 'Jugar a «El rey cautivo»' : 'Explorar sin jugar'}</Link>
                <Link to="/castillo" className={styles.salir}>Volver al castillo</Link>
              </div>
            </div>
          ) : (
            <div className={styles.prologo}>
              <p key={pagina}>{PROLOGO[pagina]}</p>
              {pagina === PROLOGO.length - 1 && <Controles tactil={tactil} />}
              <div className={styles.fila}>
                {pagina < PROLOGO.length - 1 ? (
                  <>
                    <button type="button" className={styles.principal} onClick={() => setPagina(pagina + 1)}>Seguir</button>
                    <button type="button" className={styles.secundario} onClick={() => setPagina(PROLOGO.length - 1)}>Saltar</button>
                  </>
                ) : (
                  <button type="button" className={styles.principal} onClick={empezar}>Entrar en el castillo</button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {e.pausa && (
        <div className={styles.panel} role="dialog" aria-label="Pausa">
          <div>
            <h2>{explorar ? '¿Adónde vamos?' : 'Pausa'}</h2>
            {explorar && (
              <>
                <p className={styles.vistos}>Has visto {e.vistos} de 10 puntos. Los números flotan en cada sitio; el rombo dorado lleva al siguiente.</p>
                <div className={styles.paradas}>
                  {PUNTOS_PASEO.map((q) => (
                    <button key={q.id} type="button" onClick={() => { reanudar(); juego.current?.irA(q.id); }}>
                      <span className={`${styles.paradaNum} ${q.n === '!' ? styles.paradaAviso : ''}`}>{q.n}</span>
                      {q.n === '!' ? 'Bajo la saetera' : q.titulo}
                    </button>
                  ))}
                  {PARADAS.filter((q) => q.id === 'camino' || q.id === 'patio').map((q) => (
                    <button key={q.id} type="button" onClick={() => { reanudar(); juego.current?.irA(q.id); }}>
                      <span className={styles.paradaNum} aria-hidden="true">·</span>
                      {LUGARES.find((l) => l.id === q.id)!.titulo}
                    </button>
                  ))}
                </div>
              </>
            )}
            <Controles tactil={tactil} explorar={explorar} />
            <div className={styles.fila}>
              <button type="button" className={styles.principal} onClick={reanudar}>{explorar ? 'Seguir paseando' : 'Seguir jugando'}</button>
              <button type="button" className={styles.secundario} onClick={alternarSonido}>{mudo ? 'Activar sonido' : 'Quitar sonido'}</button>
              {!explorar && <button type="button" className={styles.secundario} onClick={() => { juego.current?.pausar(false); juego.current?.reintentar(); }}>Volver al último punto</button>}
              <Link to="/castillo" className={styles.secundario}>Salir</Link>
            </div>
          </div>
        </div>
      )}

      {e.fase === 'caido' && (
        <div className={styles.panel} role="dialog" aria-label="Has caído">
          <div>
            <h2>Has caído</h2>
            <p>El rey sigue esperando. Vuelves al último punto seguro.</p>
            <div className={styles.fila}>
              <button type="button" className={styles.principal} onClick={() => { soltar(); juego.current?.reintentar(); }}>Volver a intentarlo</button>
            </div>
          </div>
        </div>
      )}

      {e.fase === 'error' && (
        <div className={styles.panel} role="alert">
          <div>
            <h2>No se ha podido cargar el castillo</h2>
            <p>Este navegador no puede mostrar gráficos 3D o se ha cortado la conexión.</p>
            <div className={styles.fila}>
              <button type="button" className={styles.principal} onClick={otraVez}>Volver a cargar</button>
              <Link to="/castillo" className={styles.secundario}>Volver al castillo</Link>
            </div>
          </div>
        </div>
      )}

      {e.fase === 'fin' && (
        <div className={`${styles.panel} ${styles.fin}`} role="dialog" aria-label="Final">
          <div>
            <h2>{EPILOGO.titulo}</h2>
            <p>{EPILOGO.texto}</p>
            <div className={styles.columnas}>
              <section><h3>Lo que cuenta la crónica</h3><ul>{EPILOGO.cierto.map((t) => <li key={t}>{t}</li>)}</ul></section>
              <section><h3>Lo que pone el juego</h3><ul>{EPILOGO.juego.map((t) => <li key={t}>{t}</li>)}</ul></section>
            </div>
            <div className={styles.fila}>
              <Link to="/docs/castillo/leyendas" className={styles.principal}>Leer la historia</Link>
              <button type="button" className={styles.secundario} onClick={otraVez}>Jugar otra vez</button>
              <Link to="/castillo" className={styles.secundario}>Volver al castillo</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Controles({ tactil, explorar = false }: { tactil: boolean; explorar?: boolean }) {
  const filas = explorar
    ? tactil
      ? [['Moverte', 'arrastra a la izquierda'], ['Mirar', 'arrastra a la derecha'], ['Agacharte', 'flecha hacia abajo'], ['Cambiar la vista', 'botón del ojo']]
      : [['Moverte', 'W A S D o flechas'], ['Mirar', 'ratón'], ['Correr', 'mayúsculas'], ['Saltar', 'espacio'], ['Agacharte', 'C'], ['Cambiar la vista', 'V']]
    : tactil
    ? [['Moverte', 'arrastra a la izquierda'], ['Mirar', 'arrastra a la derecha'], ['Atacar', 'botón de la espada'], ['Cubrirte', 'mantén el escudo'], ['Agacharte', 'flecha hacia abajo']]
    : [['Moverte', 'W A S D o flechas'], ['Mirar', 'ratón'], ['Atacar', 'clic o J'], ['Cubrirte', 'botón derecho o K'], ['Saltar', 'espacio'], ['Agacharte', 'C'], ['Hablar y usar', 'E']];
  return (
    <dl className={styles.controles}>
      {filas.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
    </dl>
  );
}
