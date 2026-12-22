import { useEffect, useState } from "react";

export type Remote<T> =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; data: T };

type Result<T> = { ok: true; data: T } | { ok: false };

/**
 * Carga datos al mostrarse la página. Next la oculta en vez de desmontarla, así que
 * el efecto se repite al volver; mientras tanto se conservan los datos anteriores.
 *
 * `load` debe ser estable (función de módulo o `useCallback`): si cambia, se
 * descartan los datos y se vuelve a cargar.
 */
export function useRemote<T>(load: () => Promise<T>): Remote<T> {
  const [settled, setSettled] = useState<{
    load: () => Promise<T>;
    result: Result<T>;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const settle = (result: Result<T>) => {
      if (active) setSettled({ load, result });
    };
    load().then(
      (data) => settle({ ok: true, data }),
      () => settle({ ok: false }),
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);

  if (settled?.load !== load) return { status: "loading" };
  if (settled.result.ok) return { status: "ready", data: settled.result.data };
  return {
    status: "error",
    retry: () => {
      setSettled(null);
      setAttempt((n) => n + 1);
    },
  };
}
