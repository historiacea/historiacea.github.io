# El rey cautivo

Aventura corta en 3D dentro de la reconstrucción del castillo de Cea. Se juega en `/juego`, en el móvil o en el ordenador, sin instalar nada. Dura unos cinco minutos.

## La historia

Hacia 1053, Fernando I de León está enfermo. Su hermano, el rey García de Navarra, va a visitarlo y Fernando, «llevado por la ira», manda encadenarlo en el castillo de Cea. El jugador es Fortún, un caballero navarro que entra a rescatarlo.

| Escena | Dónde | Qué pasa |
| --- | --- | --- |
| 1. El camino | Delante del puente | Munia, una vecina de Cea, cuenta dónde está el rey. |
| 2. La puerta | Puente y rastrillo | Dos guardias cierran el paso. |
| 3. El patio | Junto a la hoguera | Fray Vela, monje de Sahagún, entrega una soga y pan. El mozo da la otra versión del pleito entre hermanos. |
| 4. La torre | Escalera de madera y estancia principal | Un guardia al pie, otro dentro y el carcelero, que lleva la llave. |
| 5. La mazmorra | Bajo la trampilla de la torrecilla noreste | Fortún baja con la soga y rompe las cadenas del rey. |
| 6. La alarma | Escalera del muro y estancia superior | Atrancan las puertas y solo queda subir. Un guardia más. |
| 7. La azotea | Terraza | Fernando se enfrenta a su hermano. Combate con el alcaide. |
| 8. El salto | Cara oeste de la torre | Descenso con la soga, esquivando piedras. |
| 9. La huida | Al sur de la torre, junto a la muralla | Los caballeros esperan con los caballos. |

## Qué es historia y qué es juego

La base es la *Historia Silense*: el encierro de García en Cea por orden de Fernando y su fuga a los pocos días, con unos caballeros preparados en secreto. La crónica no da fecha (suele situarse hacia 1050-1053) y es favorable a Fernando: según ella, García había intentado antes apresarlo en Nájera. Por eso Fernando se defiende en su diálogo y el mozo duda de quién empezó. Más en `docs/castillo/leyendas.md`.

Son inventados Fortún, Munia, fray Vela, el mozo, el carcelero, el alcaide y todos los detalles de la fuga. La torre del juego es la del siglo XV, no la que conoció García. La pantalla final lo explica al jugador.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `guion.ts` | Todos los textos: prólogo, diálogos, objetivos y epílogo. Se corrigen aquí. |
| `mundo.ts` | Escenario, colisiones, mobiliario y luz. Usa `static/modelo3d/castillo-cea-juego.glb`, una copia fija de `castillo-cea-conjunto.glb`. |
| `personajes.ts` | Figuras y caballos, dibujados por código. |
| `lugares.ts` | Carteles y paradas del paseo libre. |
| `motor.ts` | Reglas: movimiento, combate, misiones, descenso y final. |
| `sonido.ts` | Efectos y música, generados en el navegador. |
| `index.tsx` | Pantallas, botones táctiles y teclado. |

El juego no sigue los cambios del modelo del visor. Para ponerlo al día, copia el `.glb` nuevo encima de `castillo-cea-juego.glb` y prueba la partida entera. Desde la muralla nueva (por el borde del cortado) el recinto se asienta en el relieve real del MDT05 del IGN, pero explanado: el patio queda casi llano, entre 0,5 y 2 m por debajo del pie de la torre (−1,5 m en la puerta). Por eso las posiciones al aire libre van a y = 0 y `apoyar()` busca el suelo de verdad (no el adarve ni el tejado de la puerta). Si han cambiado la muralla, el terreno o la torre, hay que revisar las coordenadas de `mundo.ts` y las rutas de `mision()` en `motor.ts`. Están en el marco «plano» de `modelo-3d/castillo_cea_v2.py`.

La dificultad se cambia en `cargar()` de `motor.ts`: los dos últimos números de cada `enemigo(...)` son su vida y el daño que hace.

## El paseo libre

`/explorar` usa el mismo castillo sin historia ni enemigos (`<JuegoCastillo explorar />`). Se ve en primera persona, con un botón para verse desde fuera, carteles al entrar en cada sitio y un menú «Ir a…». Los carteles y las paradas están en `lugares.ts`.

- **Los 10 puntos del visor.** Los mismos números y textos que el visor 3D que gira (`src/components/Castillo3D/puntos.ts`, compartido). Cada número flota en su sitio (`PUNTOS_PASEO` en `lugares.ts`: dónde flota, cuándo se considera que has llegado y adónde lleva «Ir a…»). Al llegar sale su ficha; el rombo dorado lleva al siguiente sin ver.
- **«!» Bajo la saetera.** Al subir la escalera de madera de la puerta, alguien dispara desde la torrecilla de la izquierda (troneras de los pisos 0 y 1, saetera del 2: la que tenga tiro limpio). Las flechas pasan rozando y se clavan detrás; nunca dan.

**La guarnición del paseo.** Solo en el modo explorar, `ponerGente()` pone gente quieta en su puesto (figuras de `personajes.ts` con `arma` y la postura `manos`): tres arcabuceros asomados a huecos de las almenas de la muralla (sureste y noreste), otro en la azotea mirando a la vega, el artillero del falconete con su atacador, un verso (cañón pequeño giratorio sobre horquilla, hecho en el código) con su artillero en la terraza de la puerta, y dos mozos tirando de las varas del carro de la culebrina mientras otro empuja. Las posiciones de los arcabuceros caen en el centro de un hueco según `crenellate()` del modelo; si cambia la muralla hay que recalcularlas. Solo se animan a menos de 60 m.
- **Luz en las puertas.** Dentro de la torre la luz general baja; en el umbral de la puerta principal (piso 1) y del portillo (piso 0), mirando hacia fuera, vuelve la del exterior.
- **Escalera del sótano.** Canto claro en cada peldaño y dos antorchas, para que desde la estancia se vea que baja.

## Movimiento

- Nadie pasa por encima de los muros ni se cae por un borde: lo limitan `SALTO` y `CAIDA` en `mundo.ts`.
- `RADIO` es la anchura del cuerpo. Bajo un techo bajo el personaje se agacha solo; también hay botón (tecla C).
- Si el personaje queda encajado sin salida, a los pocos segundos vuelve unos pasos atrás.

## Dónde se enlaza

`src/components/EntraCastillo` reúne la entrada al paseo y al juego. Está en la portada y en `/castillo`. Sus fotos son capturas del juego, en `static/img/castillo/juego`.
