import { useSyncExternalStore } from "react";

/** Sin `(hover: none)`: algunos teléfonos informan mal ese dato. */
const QUERY = "(pointer: coarse)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** true si el puntero principal es táctil; false en servidor y durante la hidratación. */
export function useTouchDevice(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
