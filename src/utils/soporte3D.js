const MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";
const PANTALLA_PEQUENA = "(max-width: 820px)";

function tieneWebGL() {
  try {
    const lienzo = document.createElement("canvas");
    const contexto = lienzo.getContext("webgl2") ?? lienzo.getContext("webgl");
    contexto?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(contexto);
  } catch {
    return false;
  }
}

export function puedeMostrar3D() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia(MOVIMIENTO_REDUCIDO).matches) return false;
  if (navigator.connection?.saveData) return false;
  return tieneWebGL();
}

export function esPantallaPequena() {
  return typeof window !== "undefined" && window.matchMedia(PANTALLA_PEQUENA).matches;
}
