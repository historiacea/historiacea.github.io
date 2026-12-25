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
| 9. La huida | Al pie de la torre | Los caballeros esperan con los caballos. |

## Qué es historia y qué es juego

La base es la *Historia Silense*: el encierro de García en Cea por orden de Fernando y su fuga a los pocos días, con unos caballeros preparados en secreto. La crónica no da fecha (suele situarse hacia 1050-1053) y es favorable a Fernando: según ella, García había intentado antes apresarlo en Nájera. Por eso Fernando se defiende en su diálogo y el mozo duda de quién empezó. Más en `docs/castillo/leyendas.md`.

Son inventados Fortún, Munia, fray Vela, el mozo, el carcelero, el alcaide y todos los detalles de la fuga. La torre del juego es la del siglo XV, no la que conoció García. La pantalla final lo explica al jugador.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `guion.ts` | Todos los textos: prólogo, diálogos, objetivos y epílogo. Se corrigen aquí. |
| `mundo.ts` | Escenario, colisiones, mobiliario y luz. Usa `static/modelo3d/castillo-cea-conjunto.glb`. |
| `personajes.ts` | Figuras y caballos, dibujados por código. |
| `motor.ts` | Reglas: movimiento, combate, misiones, descenso y final. |
| `sonido.ts` | Efectos y música, generados en el navegador. |
| `index.tsx` | Pantallas, botones táctiles y teclado. |

Si se regenera el modelo con otras medidas, hay que revisar las coordenadas de `mundo.ts` y las rutas de `mision()` en `motor.ts`. Están en el marco «plano» de `modelo-3d/castillo_cea_v2.py`.

La dificultad se cambia en `cargar()` de `motor.ts`: los dos últimos números de cada `enemigo(...)` son su vida y el daño que hace.

## Enlazar el juego

La página existe, pero ninguna otra la enlaza todavía:

```tsx
<Link to="/juego" className="button button--primary">Jugar a «El rey cautivo»</Link>
```
