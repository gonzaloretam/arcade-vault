import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { getDisplayName, type User } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

/** Usuario actual, compartido por todos los componentes. */
let current: User | null = null;
const listeners = new Set<() => void>();
let stop: (() => void) | null = null;

function update(session: Session | null) {
  const name = session ? getDisplayName(session.user.user_metadata) : undefined;
  const id = session?.user.id;
  // Mismos datos → misma referencia (requisito de useSyncExternalStore).
  if (id === current?.id && name === current?.name) return;
  current = id && name ? { id, name } : null;
  listeners.forEach((notify) => notify());
}

/** Una sola suscripción a Supabase mientras haya componentes escuchando. */
function subscribe(onChange: () => void) {
  listeners.add(onChange);
  if (!stop) {
    const auth = createClient()?.auth.onAuthStateChange((_event, session) =>
      update(session),
    );
    stop = () => auth?.data.subscription.unsubscribe();
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) {
      stop?.();
      stop = null;
    }
  };
}

/** Usuario con sesión; null para invitados, en servidor y durante la hidratación. */
export function useUser(): User | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
