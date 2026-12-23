"use client";

import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type PointerEvent,
} from "react";

const TAP_MAX_MS = 250;
const TAP_MAX_PX = 10;

type Props = {
  disabled: boolean;
  /** Desplazamiento horizontal desde el último aviso, en píxeles CSS. */
  onDrag: (dx: number) => void;
  onTap: () => void;
};

type Finger = {
  startX: number;
  startY: number;
  startTime: number;
  lastX: number;
  /** Se alejó demasiado del inicio para ser un toque. */
  moved: boolean;
};

export default function TouchDragArea({ disabled, onDrag, onTap }: Props) {
  const fingers = useRef(new Map<number, Finger>());
  /** El único dedo que arrastra: el primero en apoyarse. */
  const dragger = useRef<number | null>(null);

  const lift = (pointerId: number) => {
    fingers.current.delete(pointerId);
    if (dragger.current === pointerId) dragger.current = null;
  };

  const liftAll = useEffectEvent(() => {
    fingers.current.clear();
    dragger.current = null;
  });

  useLayoutEffect(() => {
    if (disabled) return;
    return () => liftAll();
  }, [disabled]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // El foco queda en el canvas
    e.preventDefault();
    if (disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, {
      startX: e.clientX,
      startY: e.clientY,
      startTime: e.timeStamp,
      lastX: e.clientX,
      moved: false,
    });
    dragger.current ??= e.pointerId;
  };

  const track = (e: PointerEvent<HTMLDivElement>) => {
    const finger = fingers.current.get(e.pointerId);
    if (!finger) return;
    const dx = e.clientX - finger.lastX;
    finger.lastX = e.clientX;
    finger.moved ||=
      Math.hypot(e.clientX - finger.startX, e.clientY - finger.startY) >=
      TAP_MAX_PX;
    if (dx !== 0 && dragger.current === e.pointerId) onDrag(dx);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    track(e);
    const finger = fingers.current.get(e.pointerId);
    lift(e.pointerId);
    if (finger && !finger.moved && e.timeStamp - finger.startTime < TAP_MAX_MS)
      onTap();
  };

  return (
    <div
      className="touch-drag"
      data-disabled={disabled || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={track}
      onPointerUp={onPointerUp}
      onPointerCancel={(e) => lift(e.pointerId)}
      onLostPointerCapture={(e) => lift(e.pointerId)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <p aria-hidden="true">← DESLIZA →</p>
    </div>
  );
}
