const ANCHO_MINIMO_3D = "(min-width: 1025px)";
const MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";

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
  if (!window.matchMedia(ANCHO_MINIMO_3D).matches) return false;
  if (window.matchMedia(MOVIMIENTO_REDUCIDO).matches) return false;
  if (navigator.connection?.saveData) return false;
  return tieneWebGL();
}
