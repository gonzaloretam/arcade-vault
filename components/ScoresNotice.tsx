import type { Remote } from "@/lib/use-remote";

type Props = {
  state: Exclude<Remote<unknown>, { status: "ready" }> | { status: "empty" };
};

/** Lo que ocupa el lugar de una lista de puntuaciones cuando no hay filas que mostrar. */
export default function ScoresNotice({ state }: Props) {
  if (state.status === "loading") {
    return (
      <div
        className="loader"
        role="status"
        aria-label="Cargando puntuaciones"
      />
    );
  }
  if (state.status === "empty") {
    return <p className="scores-notice">AÚN NO HAY MARCAS. ¡SÉ EL PRIMERO!</p>;
  }
  return (
    <div className="scores-notice" role="alert">
      <p>NO PUDIMOS CARGAR LAS PUNTUACIONES.</p>
      <button type="button" className="btn" onClick={state.retry}>
        REINTENTAR
      </button>
    </div>
  );
}
