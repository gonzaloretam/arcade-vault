---
name: spec-impl-game
description: Implementa la spec aprobada de un juego con el mismo flujo de /spec-impl y, al terminar, lanza los agentes skin-designer y mobile-porter, uno después del otro.
disable-model-invocation: true
argument-hint: <NN-spec-name | ruta>
allowed-tools: Read, Glob, Grep, Edit, Write, AskUserQuestion, Agent, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(git add:*), Bash(git commit:*), Bash(git show:*), Bash(cat:*), Bash(ls:*), Bash(npm run lint:*), Bash(npm run build:*), Bash(npm run dev:*), Bash(curl:*)
---

# /spec-impl-game — Implementar la spec de un juego

## Contexto de la sesión

Estado del repositorio:
!`git status --short`

Rama actual:
!`git branch --show-current`

Specs disponibles:
!`ls specs/ specs/game-jam/*/ 2>/dev/null || echo "No hay specs"`

Configuración del flujo:
!`cat specs/.spec-config.yml 2>/dev/null || echo "Sin archivo: AutoCreateBranch: true, AutoCommitSteps: false"`

Argumento recibido: `$ARGUMENTS`

---

## Parte A — Implementar

Lee completo `.claude/skills/spec-impl/SKILL.md` y sigue sus cuatro fases en orden, como si el usuario hubiera ejecutado `/spec-impl` con el argumento recibido. No uses la herramienta Skill: `spec-impl` no permite que la invoque el modelo. Si el archivo no existe, detente e infórmalo.

Todas sus reglas se aplican sin excepción: solo specs aprobadas, cambios pendientes, rama, pausas entre pasos, commits y ambigüedades. Solo cambia esto:

- Donde ese archivo dice `$ARGUMENTS` o "session context", usa los valores de arriba.
- El argumento también puede ser una ruta completa, como `specs/game-jam/<id>/01-<id>-base.md`. Si un número o nombre coincide con varias specs, muestra las opciones y pregunta.
- Tras el último paso, espera la confirmación del usuario igual que en los anteriores y continúa con la Parte B.

Si el flujo se detiene, este comando también. No lances agentes.

---

## Parte B — Agentes

Lanzarlos es parte de este comando: no pidas permiso otra vez.

**Uno después del otro.** Nunca en paralelo ni en el mismo mensaje: los dos toman el siguiente número libre de `specs/` y podrían usar el mismo.

### 1. Comprobar

- Todos los pasos del plan están implementados y el usuario confirmó el último.
- `npm run lint` y `npm run build` terminan sin errores. Si fallan, corrige y repite. Si la corrección sale del alcance de la spec, detente y pregunta.
- El `<id>` del juego, tomado de la spec, está en `GAME_LOADERS` (`games/registry.ts`). Si no está, avisa que la spec no dejó un juego jugable, no lances agentes y pasa al cierre.

### 2. `skin-designer`

Lánzalo con la herramienta Agent. El prompt indica:

- Auditar solo el juego `<id>` y escribir la spec de las skins que falten.
- La ruta de la spec recién implementada.

**Espera su informe final antes de seguir**, aunque se ejecute en segundo plano. Mientras tanto no lances nada ni supongas su resultado. Si falla, regístralo y sigue con el paso 3; no reintentes sin preguntar.

### 3. Servidor dev

`mobile-porter` necesita `http://localhost:3000`. Compruébalo con `curl`. Si no responde, inicia `npm run dev` en segundo plano y espera a que responda. Si no arranca, no lances `mobile-porter` e informa el motivo.

### 4. `mobile-porter`

Lánzalo con la herramienta Agent. El prompt indica:

- Revisar solo `/juegos/<id>` y `/juegos/<id>/jugar`.
- La ruta de la spec recién implementada.
- Las rutas de las specs que escribió `skin-designer`, si hay: están pendientes, no son problemas que deba informar.

Espera su informe final. Si falla, regístralo; no reintentes sin preguntar.

Después, detén el servidor dev solo si lo iniciaste tú.

---

## Cierre

Los informes de los agentes no los ve el usuario: resúmelos.

1. **Implementación:** spec, rama y resultado de lint y build.
2. **Skins:** estado del juego y specs escritas.
3. **Móvil:** problemas por gravedad, lo que quedó sin revisar y specs escritas.
4. **Supuestos** de los agentes que conviene revisar primero.
5. **Siguiente paso:** verificar los criterios de aceptación de la spec y, si se cumplen, cambiar su estado a `Implemented`. Luego revisar las specs nuevas, aprobarlas y ejecutar `/spec-impl` con cada una.

No implementes las specs que escribieron los agentes ni cambies su estado.
