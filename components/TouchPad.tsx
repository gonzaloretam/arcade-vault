"use client";

import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import type { TouchButton, TouchSlot } from "@/games/types";

type Props = {
  buttons: readonly TouchButton[];
  disabled: boolean;
  onPress: (action: string) => void;
  onRelease: (action: string) => void;
};

type Group = "dpad" | "actions";

const GROUPS: { name: Group; slots: readonly TouchSlot[] }[] = [
  { name: "dpad", slots: ["up", "left", "right", "down"] },
  { name: "actions", slots: ["secondary", "primary"] },
];

/** Acción del botón que está bajo el dedo, si pertenece al grupo. */
function actionAt(e: PointerEvent<HTMLElement>): string | null {
  const button = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest<HTMLElement>("[data-action]");
  return button && e.currentTarget.contains(button)
    ? (button.dataset.action ?? null)
    : null;
}

export default function TouchPad({
  buttons,
  disabled,
  onPress,
  onRelease,
}: Props) {
  /** Dedos apoyados y la acción que pulsa cada uno; null si está fuera de los botones. */
  const pointers = useRef(new Map<number, string | null>());
  const [pressed, setPressed] = useState<readonly string[]>([]);

  const isHeld = (action: string) =>
    [...pointers.current.values()].includes(action);

  /** Con varios dedos en un botón, cuenta como una sola pulsación. */
  const move = (pointerId: number, next: string | null) => {
    const previous = pointers.current.get(pointerId) ?? null;
    if (previous === next) return;
    const alreadyHeld = next !== null && isHeld(next);
    pointers.current.set(pointerId, next);
    if (previous !== null && !isHeld(previous)) onRelease(previous);
    if (next !== null && !alreadyHeld) onPress(next);
    setPressed(buttons.map((b) => b.action).filter(isHeld));
  };

  const lift = (pointerId: number) => {
    if (!pointers.current.has(pointerId)) return;
    move(pointerId, null);
    pointers.current.delete(pointerId);
  };

  const liftAll = useEffectEvent(() => {
    for (const pointerId of [...pointers.current.keys()]) lift(pointerId);
  });

  // El cleanup corre al deshabilitar, al desmontar y cuando Next oculta la página
  useLayoutEffect(() => {
    if (disabled) return;
    return () => liftAll();
  }, [disabled]);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    // El foco queda en el canvas
    e.preventDefault();
    if (disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, null);
    move(e.pointerId, actionAt(e));
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (pointers.current.has(e.pointerId)) move(e.pointerId, actionAt(e));
  };

  const onPointerEnd = (e: PointerEvent<HTMLElement>) => lift(e.pointerId);

  return GROUPS.map(({ name, slots }) => {
    const members = slots.flatMap((slot) =>
      buttons.filter((button) => button.slot === slot),
    );
    if (members.length === 0) return null;

    return (
      <div
        key={name}
        className={`touch-group touch-${name}`}
        onPointerDown={onPointerDown}
        // Solo la cruceta permite deslizar: en las acciones provocaría caídas en Tetris
        onPointerMove={name === "dpad" ? onPointerMove : undefined}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={(e) => {
          if (e.target === e.currentTarget) onPointerEnd(e);
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="touch-keys">
          {members.map(({ slot, action, text, label }) => (
            <button
              key={slot}
              type="button"
              tabIndex={-1}
              className="touch-key"
              aria-label={label}
              disabled={disabled}
              data-slot={slot}
              data-action={action}
              data-symbol={text.length === 1 || undefined}
              data-pressed={pressed.includes(action) || undefined}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
    );
  });
}
