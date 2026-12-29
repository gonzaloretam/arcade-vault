# SPEC 13 — Ajustes móviles de la ficha y el reproductor

> **Estado:** Draft
> **Depende de:** SPEC 06, SPEC 11, SPEC turno-nocturno/01
> **Fecha:** 2026-12-29
> **Objetivo:** Corregir los problemas de uso en móvil y tablet encontrados en `/juegos/turno-nocturno` y `/juegos/turno-nocturno/jugar`, sin cambiar la vista de escritorio.

## Por qué existe esta spec

La revisión de Turno Nocturno con emulación táctil mostró que la partida funciona: canvas completo en 4:3, cruceta usable, pausa al girar y fin de partida correctos en los 5 tamaños táctiles. Los problemas están alrededor: el menú se corta en horizontal, hay botones de menos de 44 px, textos de 8 a 11 px, un desborde en el ranking y contenido bajo la muesca del teléfono.

Ninguna causa está en `games/turno-nocturno/`. Todas están en estilos compartidos, así que la corrección alcanza a la ficha y al reproductor de todos los juegos, y a la barra de navegación de todo el sitio.

## Alcance

**Dentro:**

- Menú de navegación con scroll en pantallas bajas.
- Ranking de la ficha sin desborde a 320 px.
- Márgenes seguros en la barra de navegación, el menú y `.page`.
- Áreas táctiles de 44×44 px en la barra, la ficha, el reproductor y el modal.
- Textos de 12 px o más en esos mismos lugares, con puntero táctil.
- Dos detalles de alineación y espacio en botones y modal.

**Fuera de alcance (para futuras specs):**

- `/`, `/games`, `/salon-de-la-fama`, `/about` y `/auth`: no se revisaron. Solo les llegan los cambios de la barra y de los márgenes de `.page`.
- Selector de skins (`.crt-skins`): Turno Nocturno no lo muestra hasta la SPEC 12. Se revisa después de implementarla.
- Motores, reglas, velocidades, puntos, ranking y skins.
- Tamaño del monitor en la pantalla de inicio en horizontal.
- Alto de la cruceta, distribución de la vista compacta y todo lo que la SPEC 11 dejó fuera.
- Tests automatizados.

## Modelo de datos

### Base de datos

Sin cambios.

### Archivos

```
app/
  globals.css                  todos los cambios de estilo
components/
  GameOverModal.tsx            un estilo en línea pasa a la clase `modal-label`
```

### Contrato

Sin cambios en `games/types.ts` ni en los juegos.

### Problemas

Los números de línea son los de `app/globals.css` antes de esta spec, salvo que se indique otro archivo. "Ficha" es `/juegos/turno-nocturno` y "partida" es `/juegos/turno-nocturno/jugar`.

| #   | Gravedad | Ruta           | Tamaño                         | Medido                                                                                                 | Esperado                      | Causa                                                                                                                      | Solución |
| --- | -------- | -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Alta     | Ficha          | 568×250                        | Con el menú abierto, Iniciar Sesión va de 247,6 a 286 px en una ventana de 250; el menú no se desplaza | Se llega a las 5 opciones     | `.nav-links` es `fixed`, con 70 px de relleno superior y sin `overflow` (1122–1136)                                        | A        |
| 2   | Media    | Ficha          | 320×480                        | Con nombres de 12 caracteres y 100.000 puntos, la página mide 323 px de ancho                          | 320 px                        | La tabla no puede encogerse: celdas de 14 px con 6 px de relleno lateral (480–486)                                         | B        |
| 3   | Media    | Ficha          | 390×844, margen superior 47    | Con la página desplazada, la barra queda en 0 px y el logo entre 27,6 y 42 px, bajo la zona reservada  | Logo y ☰ por debajo de 47 px | El margen superior está en `body` (132), pero `.nav` es `sticky` con `top: 0` (209–210)                                    | C        |
| 4   | Media    | Ficha          | 844×390, márgenes laterales 47 | Logo, título y JUGAR AHORA empiezan en 20 px; el panel y la barra terminan en 824 px                   | Entre 47 y 797 px             | `.nav` (215) y `.page` (318) usan 20 px fijos                                                                              | C        |
| 5   | Media    | Ambas          | 5 táctiles                     | Botones y enlaces de 14,4 a 38,4 px de alto; ver "Áreas táctiles"                                      | 44×44 px o más                | `.btn` y `.nav-link` tienen 10 px de texto y 12 px de relleno (234–265), con menos relleno en 779–781, 868–871 y 1018–1020 | D y E    |
| 6   | Media    | Ambas          | 5 táctiles                     | Textos de 8 a 11 px; ver "Textos"                                                                      | 12 px o más                   | Tamaños fijos en los selectores de "Textos"                                                                                | D y E    |
| 7   | Baja     | Partida, modal | 5 táctiles                     | 0 px entre los botones y "Como invitado, tu marca solo se guarda en este navegador."                   | 12 px                         | El párrafo no tiene margen (`components/GameOverModal.tsx:167`)                                                            | D        |
| 8   | Baja     | Ficha          | 568×250 y 844×390              | VOLVER AL VAULT se estira a 53,6 px, como JUGAR AHORA, y su texto queda arriba                         | Texto centrado en vertical    | `.btn-row` estira los botones y `.btn` es `inline-block` (253, 528–533)                                                    | D        |

El problema 1 se midió en la ficha; la partida usa la misma barra. El problema 2 se midió con respuestas simuladas del ranking, porque Turno Nocturno aún no tiene marcas. Los nombres tienen 12 caracteres como máximo en la base. Los problemas 3 y 4 se midieron simulando los márgenes seguros en Chromium.

#### Áreas táctiles

| Elemento                                 | Medido (alto)               | Con la solución      |
| ---------------------------------------- | --------------------------- | -------------------- |
| Logo de la barra                         | 14,4 px; 28,8 en dos líneas | 44 px                |
| Enlaces del menú e Iniciar Sesión        | 38,4 px                     | 44 px                |
| VOLVER AL VAULT en la ficha              | 37,6 px                     | 44 px                |
| PAUSA y SALIR fuera de la vista compacta | 37,6 px                     | 44 px                |
| JUGAR                                    | 29,6 px; 37,6 desde 601 px  | 44 px                |
| PAUSA y REANUDAR del HUD, vista compacta | 33,2 px; 27,2 en horizontal | Zona táctil de 44 px |
| REANUDAR y SALIR en la pausa             | 37,6 px                     | 44 px                |
| Botones del modal                        | 37,6 px                     | 44 px                |

La cruceta ya cumple: 44 px o más en todos los tamaños.

#### Textos

| Selector                      | Hoy   | Con la solución                                       |
| ----------------------------- | ----- | ----------------------------------------------------- |
| `.nav-link` y `.btn`          | 10 px | 12 px                                                 |
| `.hud`                        | 9 px  | 12 px; las etiquetas pasan a `--font-mono` en negrita |
| `.hud` en vista compacta      | 8 px  | 12 px; las etiquetas pasan a `--font-mono` en negrita |
| `.hud b` en vista compacta    | 10 px | 12 px, en `--font-pixel`                              |
| `.hud .btn` en vista compacta | 8 px  | 12 px, en `--font-mono` y negrita                     |
| `.tag` y `.pnl h2`            | 11 px | 12 px                                                 |
| `.scores-notice`              | 9 px  | 12 px                                                 |
| `.lb th`                      | 8 px  | 12 px, en `--font-mono` y negrita                     |
| "PUNTUACIÓN FINAL" del modal  | 9 px  | 12 px                                                 |
| `.typewriter`                 | 11 px | 12 px                                                 |

### Soluciones

Estos valores se probaron inyectando el CSS en el navegador, en los 6 tamaños y solo con Turno Nocturno. Quedaron sin probar la clase `modal-label`, que en la prueba se simuló con otro selector, y el grosor 400 de `.hud .btn`.

#### A. Menú con scroll

En el bloque `@media (max-width: 760px)`, `.nav-links` cambia `width` y `padding`, y agrega `overflow-y` y `overscroll-behavior`. Lo demás queda igual:

```css
.nav-links {
  width: calc(240px + env(safe-area-inset-right, 0px));
  padding: calc(70px + env(safe-area-inset-top, 0px))
    calc(16px + env(safe-area-inset-right, 0px))
    calc(16px + env(safe-area-inset-bottom, 0px)) 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
/* Las opciones pasan por debajo del botón al desplazar el menú */
.burger[aria-expanded="true"]:not(:hover) {
  background: #0c0c14;
}
```

#### B. Ranking a 320 px

Dentro del bloque `@media (max-width: 600px)` que ya existe en la primera capa `components` (774):

```css
.detail .lb td,
.detail .lb th {
  padding-inline: 4px;
  font-size: 13px;
}
.detail .lb td:nth-child(2) {
  overflow-wrap: anywhere;
}
```

Con 13 px, un nombre de 12 caracteres y 100.000 puntos caben en una línea. En juegos con puntuaciones más largas, el nombre se parte en dos líneas en vez de ensanchar la página.

#### C. Márgenes seguros

- En `body`, se quita `padding-top: env(safe-area-inset-top, 0px)`. `padding-bottom` se conserva, igual que `scroll-padding-top` en `html`.
- `.nav` y `.page` cambian su `padding`:

```css
.nav {
  padding: calc(12px + env(safe-area-inset-top, 0px))
    max(20px, env(safe-area-inset-right, 0px)) 12px
    max(20px, env(safe-area-inset-left, 0px));
}
.page {
  padding: 28px max(20px, env(safe-area-inset-right, 0px)) 60px
    max(20px, env(safe-area-inset-left, 0px));
}
```

Con márgenes de 0, los valores son los actuales.

#### D. Controles y textos con puntero táctil

Dos bloques nuevos al final de la primera `@layer components`, después de `@media (max-width: 760px)` y antes de su llave de cierre (1148). El orden importa: sobrescriben reglas anteriores con la misma especificidad.

```css
/* --- Puntero táctil: controles de 44px y textos de 12px o más --- */
@media (pointer: coarse) {
  .nav .logo {
    display: flex;
    align-items: center;
    min-height: 44px;
  }
  .nav-link,
  .nav-links .btn,
  .detail .btn,
  .player:not([data-compact]) .hud .btn,
  .crt-placeholder .btn,
  .modal .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    font-size: 12px;
  }
  .nav-link {
    justify-content: flex-start;
  }
  .nav-link,
  .nav-links .btn {
    padding-inline: 10px;
  }
  .detail .btn-pulse {
    font-size: 14px;
  }
  .detail .tag,
  .detail .pnl h2,
  .detail .scores-notice,
  .modal .typewriter,
  .modal .modal-label {
    font-size: 12px;
  }
  .detail .lb th {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 700;
  }
  .player:not([data-compact]) .hud > span {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 700;
  }
  .player:not([data-compact]) .hud b {
    font-family: var(--font-pixel);
    vertical-align: -2px;
  }
  .player:not([data-compact]) .hud .btn {
    font-weight: 400;
  }
  .modal .pnl {
    max-width: 460px;
  }
  .modal .btn {
    padding-inline: 8px;
  }
  .modal .pnl > p {
    margin-top: 12px;
  }
}
/* "Salón de la Fama" en una línea */
@media (pointer: coarse) and (max-width: 760px) {
  .nav-links {
    width: calc(256px + env(safe-area-inset-right, 0px));
  }
}
```

- `.burger` no se incluye: ya mide 45,2×45,6 px, y un `display` aquí lo mostraría por encima de 760 px.
- El modal pasa de 420 a 460 px de ancho máximo para que JUGAR DE NUEVO y VOLVER AL VAULT sigan en la misma fila. Así entra en 390 px de alto sin scroll.

En `components/GameOverModal.tsx`, el `<div>` de "PUNTUACIÓN FINAL" cambia su `style` por `className="modal-label"`. En `app/globals.css`, junto a `.score-big`, se agrega la clase con los mismos valores:

```css
.modal-label {
  font-family: var(--font-pixel);
  font-size: 9px;
  color: var(--cy);
}
```

#### E. HUD de la vista compacta

La vista compacta solo existe con puntero táctil, así que se editan sus reglas, sin media query. Solo se listan las declaraciones nuevas o cambiadas:

```css
.player[data-compact] .hud {
  position: relative;
  z-index: 2;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
}
.player[data-compact] .hud b {
  font-family: var(--font-pixel);
  font-size: 12px;
  vertical-align: -2px;
}
.player[data-compact] .hud .btn {
  position: relative;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
}
/* Zona táctil de 44px desde el borde superior del HUD, sin agrandar el botón */
.player[data-compact] .hud .btn::after {
  content: "";
  position: absolute;
  inset: 50% -2px auto;
  height: 44px;
  transform: translateY(calc(var(--hud-h) / -2));
}
```

El HUD conserva su alto: 44 px en vertical y 36 px en horizontal. En horizontal, la zona táctil baja 8 px sobre la columna derecha; `z-index: 2` la deja por encima de la botonera y de la zona de arrastre.

Con estas medidas, a 320 px entran 10.000.000 puntos, 3 vidas, nivel 64 y REANUDAR en una fila.

### Convenciones

- El ancho decide la distribución y el puntero decide el tamaño de los controles, como en la SPEC 11.
- Sin `overflow-x: hidden` nuevos, sin detección por `userAgent` y sin componentes duplicados.
- El canvas no cambia de lugar en el árbol de React.

## Plan de implementación

1. Leer la SPEC 11 completa y repasar `app/globals.css` (1–1148), `components/GameOverModal.tsx`, `components/Navbar.tsx` y `components/Player.tsx`. Antes de cambiar nada, guardar fuera del repo capturas a 1280×800, sin táctil, de la ficha, el inicio, la partida, la pausa y el fin de Turno Nocturno.
2. Solución A: menú con scroll. Comprobar 568×250.
3. Solución B: ranking. Comprobar 320×480 con nombres de 12 caracteres; si no hay marcas, simular la respuesta de `leaderboard` en el navegador, sin escribir en Supabase.
4. Solución C: márgenes seguros. Comprobar con `Emulation.setSafeAreaInsetsOverride` de CDP: 47 px arriba en 390×844, y 47 px a los lados en 568×250 y 844×390.
5. Solución D: clase `modal-label` y bloques con puntero táctil.
6. Solución E: HUD de la vista compacta.
7. Comparar escritorio con las capturas del paso 1.
8. `npm run lint`, `npm run build` y prueba de los criterios en 320×480, 390×844, 568×250, 844×390 y 768×1024 con emulación táctil, y en 1280×800 sin ella. Repetir la partida en Asteroids, Tetris, Arkanoid y Snake, porque comparten estos estilos.
9. Prueba del usuario en un teléfono real, con `npm run build` y `npm start` en la red local. Pedirla y esperar el resultado: la emulación no reproduce Safari, los gestos del sistema ni la barra del navegador. Si no hay un iPhone o un Android disponible, informar qué quedó sin probar.

No hace falta `/frontend-design`: no se rediseña ningún componente y los valores están definidos.

## Criterios de aceptación

**Barra y menú**

- [ ] En 568×250, con el menú abierto, se puede desplazar hasta Iniciar Sesión y tocarlo.
- [ ] En 320×480 y 390×844 las 5 opciones del menú se ven sin desplazarlo, cada una en una línea.
- [ ] El botón ☰ abre y cierra el menú, también después de desplazarlo.
- [ ] Por encima de 760 px, con puntero táctil, se ven los enlaces y no aparece el botón ☰.

**Ficha**

- [ ] A 320 px, con nombres de 12 caracteres y 100.000 puntos, la página mide 320 px de ancho.
- [ ] En 568×250 y 844×390, el texto de VOLVER AL VAULT está centrado en vertical en su botón.

**Márgenes seguros**

- [ ] Con 47 px arriba en 390×844, el logo y el botón ☰ quedan por debajo de 47 px, también con la página desplazada.
- [ ] Con 47 px a cada lado en 568×250 y 844×390, la barra, el título, los botones y el panel quedan dentro de los márgenes.

**Áreas táctiles y textos**

- [ ] En los 5 tamaños táctiles, los enlaces y botones de la ficha, el inicio, la pausa y el modal miden al menos 44×44 px.
- [ ] En vista compacta, PAUSA y REANUDAR del HUD responden en una zona de al menos 44×44 px, en vertical y en horizontal.
- [ ] En los 5 tamaños táctiles, ningún texto de la ficha, el inicio, la partida, la pausa o el modal de Turno Nocturno mide menos de 12 px, sin contar lo que dibuja el canvas.
- [ ] En el modal hay 12 px entre los botones y el aviso de invitado.

**Partida**

- [ ] En los 5 tamaños táctiles el canvas se ve completo y en 4:3, y ningún control queda tapado o fuera de la ventana.
- [ ] En vista compacta el HUD mide 44 px en vertical y 36 px en horizontal, en una sola fila, también con 100.000 puntos y REANUDAR a 320 px.
- [ ] En 844×390 el modal de Turno Nocturno se ve completo sin desplazarlo, y en 568×250 se llega a todos sus botones.
- [ ] Girar el dispositivo durante la partida la pausa y REANUDAR la continúa, sin perder el progreso.
- [ ] En Arkanoid, arrastrar en la columna derecha mueve la paleta y tocar PAUSA pausa sin lanzar la pelota.
- [ ] Asteroids, Tetris, Arkanoid y Snake cumplen los criterios de canvas, HUD y botones del modal.

**Plataforma**

- [ ] En 1280×800 sin puntero táctil, la ficha, el inicio, la partida, la pausa y el fin se ven igual que en las capturas previas.
- [ ] En los 6 tamaños, la ficha y la partida no tienen scroll horizontal.
- [ ] No cambia ningún archivo de `games/` y no hay migraciones nuevas.
- [ ] No hay errores de consola ni de hidratación.
- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] El usuario probó la ficha, el menú y una partida de Turno Nocturno en un teléfono real, en vertical y en horizontal.

## Decisiones

- **Sí:** corregir los estilos compartidos y no crear reglas solo para Turno Nocturno. La causa es común a todos los juegos.
- **Sí:** limitar los cambios de `.btn`, `.tag`, `.pnl` y `.lb` a la barra, la ficha, el reproductor y el modal. Las demás páginas no se revisaron.
- **Sí:** mover el margen superior de `body` a `.nav`. La barra está en todas las páginas y su fondo cubre la zona reservada al desplazar.
- **Sí:** ampliar la zona táctil de PAUSA sin agrandar el HUD. La SPEC 11 fija 36 px en horizontal y un HUD más alto achicaría el canvas.
- **No:** achicar el monitor de inicio en horizontal. En 568×250 y 844×390 hay que desplazar la página para llegar a JUGAR, pero se alcanza, y la SPEC 11 mantiene la página normal fuera de la partida.
- **No:** corregir en escritorio la alineación de VOLVER AL VAULT ni el espacio del modal. Escritorio debe quedar igual.
- **Supuesto:** el tamaño de los textos depende de `(pointer: coarse)` y no del ancho. Una tablet de 768 px tiene el mismo problema y una ventana angosta de escritorio no debe cambiar.
- **Supuesto:** las etiquetas del HUD y el botón PAUSA de la vista compacta pasan a `--font-mono`. A 12 px, `--font-pixel` ocupa 12 px por letra y la fila no entra en 320 px. Los valores conservan la fuente pixelada.
- **Supuesto:** el ranking usa 13 px hasta 600 px de ancho, también en una ventana angosta de escritorio. Evita ocultar columnas o agregar scroll a la tabla.

## Riesgos

| Riesgo                                                                         | Mitigación                                                                                                                 |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Los estilos son compartidos y pueden afectar a otros juegos o páginas          | Selectores limitados a la barra, la ficha, el reproductor y el modal. El paso 8 repite la partida en los otros 4 juegos.   |
| Quitar el margen superior de `body` deja contenido bajo la muesca              | `.nav` lo absorbe y está en `app/layout.tsx`, para todas las páginas. Hay un criterio con márgenes simulados.              |
| El nombre de un usuario con sesión ensancha la barra en tablet                 | Se simuló un nombre de 12 caracteres en 768×1024 y 844×390: la barra no desborda.                                          |
| La zona táctil de PAUSA se superpone 8 px con la columna derecha en horizontal | Los botones de acción están centrados en esa columna, lejos de la esquina. Hay criterios para Arkanoid y los demás juegos. |
| Los márgenes reales difieren de los simulados                                  | Se usa `env()`, no valores fijos, y se prueba en un teléfono real en el paso 9.                                            |
| La SPEC 12 agrega el selector de skins al inicio, al HUD y a la pausa          | No se comprobó. Volver a ejecutar `mobile-porter` sobre Turno Nocturno cuando las dos specs estén implementadas.           |

## Qué **no** entra en esta spec

- Revisión de las demás páginas.
- Selector de skins.
- Cambios de motores, reglas, puntos o ranking.
- Tamaño del monitor de inicio en horizontal.
- Cambios de distribución de la vista compacta.
- Tests automatizados.

Cada uno, si llega, va en su propia spec.
