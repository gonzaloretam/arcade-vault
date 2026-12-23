# Plantilla de la spec

Mismos encabezados que `specs/05-asteroids-jugable.md`. Reemplazar cada `<marcador>`, quitar las líneas que no apliquen y agregar lo propio del juego. Las citas "Guía:" no se copian.

---

```markdown
# SPEC <NN> — <Título>: juego jugable con ranking

> **Estado:** Draft
> **Depende de:** SPEC 05, SPEC 06
> **Fecha:** <AAAA-MM-DD>
> **Objetivo:** Hacer jugable <Título> en `/juegos/<id>/jugar`, <portando `references/templates/started-games/<carpeta>` a TypeScript | con un motor propio en TypeScript>, con su ranking global.

## Por qué existe esta spec

## Alcance

**Dentro:**

- Motor de <Título> en `games/<id>/`, sin React ni dependencias nuevas.
- <Mecánicas del juego, una por línea.>
- Controles táctiles: <botonera o arrastre>, declarados en `touch`.
- Fila de <Título> en la tabla `games`, que habilita su ranking.
- Registro en `games/registry.ts`: el juego deja de mostrarse como PRÓXIMAMENTE.
- <Cambios al contrato o al catálogo.>
- Eliminación de la escena de `components/previews/`, que queda sin uso.

**Fuera de alcance (para futuras specs):**

- Gamepad.
- Sonido.
- Verificación de partidas en el servidor.
- Tests automatizados.
- <Lo descartado durante las preguntas.>

## Modelo de datos

### Base de datos

Sin cambios de esquema. Una fila nueva en `games`:

| `id`   | `title`    | `max_score` |
| ------ | ---------- | ----------- |
| `<id>` | `<Título>` | <máximo>    |

<Cálculo o justificación de `max_score`.>

### Archivos

### Contrato

### Reglas y constantes

### Puntuación

| Evento | Puntos |
| ------ | ------ |

### Controles

| Tecla | Acción            |
| ----- | ----------------- |
| `P`   | Pausar y reanudar |

### Controles táctiles

| `slot` | `action` | `text` | `label` | Al mantener |
| ------ | -------- | ------ | ------- | ----------- |

`hints` de la pantalla de inicio:

| Teclas | Acción |
| ------ | ------ |

### Colores

| Elemento | Color | Origen |
| -------- | ----- | ------ |

### Convenciones

- Área lógica fija de 800×600; el CSS la escala dentro de `.crt-screen` (4:3).
- `dt` se limita a 50 ms.
- Todo el estado vive dentro de `create`.

## Plan de implementación

## Criterios de aceptación

## Decisiones

## Riesgos

## Qué **no** entra en esta spec

Cada uno, si llega, va en su propia spec.
```

---

## Guía por sección

**Archivos.** Árbol de `games/<id>/`: `index.ts`, `engine.ts`, `constants.ts` y los que el juego necesite (`entities.ts`, `levels.ts`). No crear archivos vacíos por simetría.

**Contrato.** "Sin cambios en `games/types.ts`" o los tipos exactos que cambian.

**Reglas y constantes.** Valores concretos con unidad. Con referencia, indicar cuáles difieren del original y por qué.

**Controles táctiles.** Según `TouchControls` en `games/types.ts`. Con `type: "buttons"`, completar la tabla: `up`, `down`, `left` y `right` forman la cruceta; `primary` y `secondary`, las acciones. Con `type: "drag"`, reemplazar la tabla por `tapAction`. Las acciones son las mismas que usa el teclado.

**HUD.** Aclarar qué significan nivel y vidas en este juego.

## Plan base

Cada paso deja la app funcional. Mantener este orden:

1. Leer en `node_modules/next/dist/docs/app/guides/`: `lazy-loading.md` y `preserving-ui-state.md`. Repasar `games/types.ts` y `games/asteroids/`.
2. _Solo si aplica:_ cambios al contrato (`games/types.ts`, `components/Player.tsx`, `games/asteroids/index.ts`) o al catálogo (`lib/games.ts`). Asteroids sigue funcionando igual. Un juego nuevo se agrega aquí al catálogo y aparece como PRÓXIMAMENTE.
3. Crear `games/<id>/constants.ts` y los módulos de entidades o niveles.
4. Crear `games/<id>/engine.ts`. Detallar en subpuntos las reglas, la entrada, el dibujo y el ciclo de vida:
   - `onHud` solo cuando cambia un valor; `onGameOver` una vez por partida.
   - `pause` detiene el bucle, quita los listeners y vacía las teclas. `resume` reinicia la marca de tiempo.
   - `press` y `release` comparten la lógica del teclado y se ignoran sin una partida en curso. Con `type: "drag"`, también `drag`.
   - `destroy` es idempotente.
5. Crear `games/<id>/index.ts` con el `GameModule`, incluido `touch`. Todavía sin registrar.
6. Migración. Mostrar este SQL al usuario y **esperar su confirmación**, porque se aplica en la base remota:

   ```sql
   insert into public.games (id, title, max_score)
   values ('<id>', '<Título>', <máximo>);
   ```

   Aplicarla con `apply_migration` del MCP de Supabase, nombre `add_<id>` (guiones como `_`). Consultar la versión con `list_migrations` y guardar el mismo SQL en `supabase/migrations/<versión>_add_<id>.sql`. No cambia el esquema: no se regeneran los tipos. Si el usuario no confirma, detenerse: sin la fila, guardar puntuaciones falla.
7. Registrar el juego en `games/registry.ts`. Catálogo, detalle, `/jugar`, ranking y Salón de la Fama se activan solos por `isPlayable`.
8. _Solo si tiene escena:_ borrar `components/previews/<Escena>.tsx`, su entrada en `SCENES` y sus reglas `pv-*` en `app/globals.css`. Verificar antes con una búsqueda que ninguna otra escena las use.
9. `npm run lint`, `npm run build` y prueba de los criterios en el navegador, con sesión y como invitado, y con emulación táctil en vertical y en horizontal.

Las interfaces nuevas (no el canvas del juego) se diseñan con `/frontend-design`. Si un paso es muy grande, dividirlo.

## Criterios fijos

Incluir todos, agrupados, más uno o varios por cada regla propia del juego.

**Partida**

- [ ] `/juegos/<id>/jugar` muestra título, controles y JUGAR; la partida no comienza sola.
- [ ] JUGAR inicia con el HUD en <valores iniciales>.
- [ ] Las teclas del juego no desplazan la página.
- [ ] El canvas no muestra puntuación, vidas, nivel ni GAME OVER.
- [ ] El botón PAUSA y la tecla P congelan y reanudan la partida.
- [ ] Cambiar de pestaña o de ventana pausa la partida y no se reanuda sola.
- [ ] Una tecla mantenida al pausar no sigue activa al reanudar.
- [ ] El fin de partida abre el modal con la misma puntuación del HUD.
- [ ] JUGAR DE NUEVO inicia otra partida con el HUD reiniciado.
- [ ] Salir a mitad de partida y volver muestra la pantalla de inicio.
- [ ] Después de salir, las teclas del juego funcionan con normalidad en las demás páginas.

**Controles táctiles**

- [ ] En un dispositivo táctil, la pantalla de inicio muestra las instrucciones táctiles y no aparece "ESTE JUEGO REQUIERE TECLADO".
- [ ] Todas las acciones del juego se pueden hacer con los controles táctiles, en vertical y en horizontal.
- [ ] Un control pulsado al pausar no sigue activo al reanudar.
- [ ] Girar el dispositivo durante la partida la pausa sin perder el progreso.

**Ranking**

- [ ] `games` tiene la fila `<id>` con `max_score` <máximo>.
- [ ] El archivo en `supabase/migrations/` coincide con la migración aplicada.
- [ ] Con sesión, GUARDAR PUNTUACIÓN crea una fila en `scores` con `game_id` `<id>`.
- [ ] Como invitado, la marca queda en `av:v1:scores:<id>` y no se crea ninguna fila.
- [ ] La marca aparece en `/juegos/<id>` y en `/salon-de-la-fama?juego=<id>`.
- [ ] Una puntuación mayor que <máximo> es rechazada por la base.

**Plataforma**

- [ ] `/games` muestra <Título> con JUGAR y sin PRÓXIMAMENTE.
- [ ] Asteroids se sigue jugando y guardando igual que antes.
- [ ] A ≤760px el juego conserva la proporción 4:3 sin scroll horizontal.
- [ ] No hay errores de consola ni de hidratación, y en desarrollo no corren dos bucles a la vez.
- [ ] `npm run build` y `npm run lint` terminan sin errores.

## Decisiones y riesgos

Decisiones con formato `- **Sí:** / - **No:** … motivo`. Registrar siempre: fidelidad a la referencia, `max_score`, aspecto, sonido, vidas o final, y cada rareza conservada o corregida.

Riesgos habituales, si aplican: puntuaciones falsas desde la consola (aceptado en SPEC 06), nombre comercial del juego (SPEC 01), licencia de assets, escala de puntos distinta en `top_players`.
