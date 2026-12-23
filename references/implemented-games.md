# Juegos implementados

Juegos jugables con ranking global. Fuentes: tabla `games` de Supabase (`id`, título y puntuación máxima), `lib/games.ts` y `games/<id>/`.

Actualizado: 2026-12-23.

| Juego     | ID          | Categoría | Puntuación máxima | Vidas | Spec                                                          |
| --------- | ----------- | --------- | ----------------: | ----: | ------------------------------------------------------------- |
| Arkanoid  | `arkanoid`  | Acción    |         1.000.000 |     3 | [08-arkanoid-jugable](../specs/08-arkanoid-jugable.md)        |
| Asteroids | `asteroids` | Espacial  |         1.000.000 |     3 | [05-asteroids-jugable](../specs/05-asteroids-jugable.md)      |
| Snake     | `snake`     | Clásico   |            89.700 |     — | [09-snake-jugable](../specs/09-snake-jugable.md)              |
| Tetris    | `tetris`    | Puzzle    |        10.000.000 |     — | [07-tetris-jugable](../specs/07-tetris-jugable.md)            |

La puntuación máxima (`max_score`) es el tope que acepta la base de datos al guardar una marca.

En todos los juegos, `P` pausa y reanuda.

## Arkanoid

Mueve la paleta y evita que la pelota caiga. Destruye todos los ladrillos para pasar de nivel.

- `←` `→` o ratón: mover la paleta
- `ESPACIO` o clic: lanzar la pelota

## Asteroids

Gira, acelera y dispara a los asteroides. Cada roca grande se divide en fragmentos más rápidos.

- `←` `→`: girar
- `↑`: propulsar
- `ESPACIO`: disparar

## Snake

Guía a la serpiente devorando frutas. Cada una la alarga y cada cinco aumenta la velocidad. No choques con los bordes ni contigo mismo.

- `↑` `↓` `←` `→` o `W` `A` `S` `D`: girar

## Tetris

Gira y ubica las piezas que caen para completar filas. Cuanto más resistas, más rápido caen.

- `←` `→`: mover
- `↑` o `X`: girar
- `↓`: bajar rápido
- `ESPACIO`: caída instantánea
