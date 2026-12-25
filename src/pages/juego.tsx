import BrowserOnly from '@docusaurus/BrowserOnly';
import Head from '@docusaurus/Head';
import { PageMetadata } from '@docusaurus/theme-common';

/* Juego del castillo, a pantalla completa y sin la barra ni el pie de la web: /juego */
export default function PaginaJuego(): JSX.Element {
  return (
    <>
      <PageMetadata
        title="El rey cautivo: el juego del castillo de Cea"
        description="Aventura corta en 3D, gratis y en el navegador: entra en el castillo de Cea y libera al rey García de Navarra, encadenado por su hermano Fernando I."
        image="/img/castillo/reconstruccion/esquina-suroeste.jpg"
      />
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#17120f" />
        <html {...({ style: 'background:#17120f;overflow:hidden' } as object)} />
      </Head>
      <BrowserOnly fallback={<div style={{ position: 'fixed', inset: 0, background: '#17120f' }} />}>
        {() => {
          const JuegoCastillo = require('@site/src/components/JuegoCastillo').default;
          return <JuegoCastillo />;
        }}
      </BrowserOnly>
    </>
  );
}
