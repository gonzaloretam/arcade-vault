# Guía de portado

Qué buscar en un juego de referencia y qué debe decir la spec. Cada fila que aplique termina en el plan, en un criterio de aceptación o en "Decisiones".

## Estructura

| La referencia tiene…                                     | La spec dice…                                                                                                                                              |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Variables globales                                       | Todo el estado vive dentro de `create`; ningún módulo guarda estado global mutable.                                                                        |
| Marcador, vidas, nivel o GAME OVER en canvas o DOM       | Se eliminan. Van en el HUD y el modal de la plataforma por `onHud` y `onGameOver`.                                                                         |
| Pausa, reinicio o menú propios                           | Se eliminan. El reproductor aporta inicio, pausa (botón, `P`, pérdida de foco) y JUGAR DE NUEVO.                                                           |
| Datos secundarios (próxima pieza, líneas, power-ups)     | Se dibujan dentro del canvas; no se agregan al HUD.                                                                                                        |
| Tema claro, `localStorage` o estilos propios             | Se descartan.                                                                                                                                              |
| Colores leídos con `getComputedStyle`                    | Constantes en `games/<id>/constants.ts`: el canvas no resuelve variables CSS.                                                                              |

## Medidas

El monitor `.crt-screen` es 4:3 y estira el canvas al 100 %. Un canvas con otra proporción se deforma.

- Área lógica 800×600 por defecto.
- Tablero vertical o cuadrado: escalarlo a 600 px de alto o menos, centrarlo y usar los laterales para datos secundarios. Indicar el tamaño de celda y el origen del tablero.

## Tiempo

| La referencia tiene…           | La spec dice…                                                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `dt` sin tope                  | `dt` limitado a 50 ms.                                                                               |
| Movimiento o fricción por cuadro | Se convierte a tiempo, equivalente a 60 Hz. Si no, la velocidad depende del monitor y es injusto.  |
| Objetos rápidos y choques simples | Comprobar que `velocidad × 0,05` no supere el objeto más fino; si lo supera, dividir en subpasos. |
| Lógica por pasos (caída de piezas, cuadrícula) | Acumulador de tiempo que conserva el resto, en vez de volver a 0.                    |

## Entrada

| La referencia tiene…                        | La spec dice…                                                                                                                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Listeners en `document` siempre activos     | Teclado en `window`, solo durante la partida. `preventDefault` en las teclas del juego.                                                                                                     |
| Repetición nativa al mantener una tecla     | El motor ignora `e.repeat`. Repetición propia por tiempo, con espera e intervalo concretos (p. ej. 170 ms y 50 ms). Sin esto, mantener la tecla mueve una sola vez.                        |
| Tecla `P` o `Escape`                        | `P` es de la plataforma; el motor no la escucha.                                                                                                                                            |
| Ratón                                       | `pointermove` en el canvas solo en partida, con coordenadas escaladas por `getBoundingClientRect`. El cursor no salta al reanudar: la paleta se mueve recién con el próximo movimiento.     |
| Clics en botones dibujados                  | Se eliminan junto con el menú propio.                                                                                                                                                       |

Siempre: ignorar combinaciones con Ctrl, Alt o Meta, ignorar ESPACIO con el foco en un botón o enlace y vaciar las teclas al pausar.

Contrastar los controles con `long` en `lib/games.ts`. Si el texto promete algo que no existe (táctil, ratón), corregirlo es un paso del plan.

## Reglas

| La referencia tiene…                                | La spec dice…                                                                                                                                        |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trucos (elegir nivel, vidas extra por tecla)        | Se eliminan: invalidan el ranking.                                                                                                                   |
| Pantalla de victoria                                | Decidir: termina con `onGameOver` (el modal dice "FIN DEL JUEGO") o repite los niveles más rápido. `onGameOver` se llama una sola vez.               |
| Máximo alcanzable (niveles contados)                 | Avisar: quienes completen el juego empatan en el mismo puntaje y el ranking deja de distinguirlos. Recomendar repetir los niveles más rápido.        |
| Rebotes de ángulo fijo o trayectorias cíclicas      | La partida puede quedar en un bucle sin terminar. Recomendar que el ángulo dependa del punto de impacto, con velocidad constante.                    |
| Fin inmediato                                       | Breve animación o espera antes de `onGameOver`, para no activar botones del modal con teclas tardías.                                                |
| Rarezas, piezas no estándar o bugs                  | Preguntar uno por uno: conservar o corregir.                                                                                                         |
| Partida que puede no terminar nunca                 | Preguntar cómo escala la dificultad: sin final no hay puntuación que guardar.                                                                        |

### Juegos sin vidas

`GameHud.lives` es obligatorio y `Player.tsx` arranca con `INITIAL_HUD`, que tiene 3 vidas. Si el contrato sigue así, recomendar:

- `lives` opcional en `GameHud`; `HudBar` omite VIDAS cuando no está definido.
- `initialHud: GameHud` en `GameModule`, que reemplaza a `INITIAL_HUD` cuando el módulo ya cargó. Mientras carga, el HUD no muestra VIDAS.
- Asteroids declara su `initialHud` y conserva sus 3 vidas.

No inventar un valor fijo de vidas. Si `games/types.ts` ya cambió, usar lo que haya.

## Assets y sonido

- Recomendado: dibujar en canvas con la paleta neón, sin archivos. Usar trazo ancho translúcido para el brillo, sin `shadowBlur`.
- Con archivos originales: copiarlos a `public/assets/<id>/`. `create` es síncrono, así que la precarga va en la función que resuelve el loader de `games/registry.ts`; si falla, el reproductor muestra la fase `error`.
- Confirmar el origen y la licencia de los archivos como riesgo de la spec.
- Sonido, si se pide: crear los `Audio` dentro de `create`, detenerlos en `pause` y `destroy`, y atrapar el rechazo de `play()`.

## `max_score`

La base rechaza puntuaciones mayores que `games.max_score` o menores que 1; el tipo es `integer`.

- **Juego finito:** calcular el máximo exacto sumando todos los niveles y mostrar la cuenta. Usar ese valor.
- **Juego sin fin:** estimar una partida excepcional a partir de la tabla de puntos y proponer un tope holgado, redondeado. Asteroids usa 1000000.
- Un tope bajo hace perder marcas legítimas; subirlo después exige otra migración. Ante la duda, más alto.
- `top_players` suma la mejor marca de cada juego. Comparar la escala con los juegos existentes y, si difiere mucho, señalarlo como riesgo. No cambiar los puntos sin preguntar.
