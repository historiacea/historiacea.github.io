import BrowserOnly from '@docusaurus/BrowserOnly';
import Head from '@docusaurus/Head';
import { PageMetadata } from '@docusaurus/theme-common';

/* Paseo a pie por el castillo, a pantalla completa y sin la barra ni el pie de la web: /explorar */
export default function PaginaExplorar(): JSX.Element {
  return (
    <>
      <PageMetadata
        title="Entra en el castillo de Cea: paseo en 3D"
        description="Recorre a pie el castillo de Cea reconstruido en 3D: el patio, la torre, la mazmorra y la azotea, en el móvil o en el ordenador, sin instalar nada."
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
          return <JuegoCastillo explorar />;
        }}
      </BrowserOnly>
    </>
  );
}
