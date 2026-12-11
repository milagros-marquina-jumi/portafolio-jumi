import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconoCerrar, IconoExpandir, IconoMenos } from "./Iconos";

const ALTO_BARRA = 28;
const BORDE_VISIBLE = 120;

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

function Ventana({
  id,
  titulo,
  clase,
  activa,
  z,
  minimizada,
  maximizada,
  inicial,
  barra,
  alEnfocar,
  alCerrar,
  alMinimizar,
  alMaximizar,
  children,
}) {
  const [t] = useTranslation("global");
  const [posicion, setPosicion] = useState(() => ({ x: inicial.x, y: inicial.y }));
  const posicionActual = useRef(posicion);
  const elemento = useRef(null);
  const cabecera = useRef(null);
  posicionActual.current = posicion;

  useEffect(() => {
    const nodo = elemento.current;
    if (!nodo) return undefined;
    const enfocar = () => alEnfocar(id);
    nodo.addEventListener("pointerdown", enfocar, true);
    return () => nodo.removeEventListener("pointerdown", enfocar, true);
  }, [alEnfocar, id]);

  useEffect(() => {
    const nodo = cabecera.current;
    if (!nodo) return undefined;
    let arrastre = null;
    const bajar = (evento) => {
      if (evento.button !== 0 || maximizada) return;
      if (evento.target.closest("button, a, input, label")) return;
      const { x, y } = posicionActual.current;
      arrastre = { x: evento.clientX - x, y: evento.clientY - y };
      nodo.setPointerCapture(evento.pointerId);
    };
    const mover = (evento) => {
      if (!arrastre) return;
      setPosicion({
        x: limitar(
          evento.clientX - arrastre.x,
          BORDE_VISIBLE - inicial.ancho,
          window.innerWidth - BORDE_VISIBLE
        ),
        y: limitar(evento.clientY - arrastre.y, ALTO_BARRA, window.innerHeight - 60),
      });
    };
    const soltar = () => {
      arrastre = null;
    };
    const ampliar = (evento) => {
      if (!evento.target.closest("button")) alMaximizar(id);
    };
    nodo.addEventListener("pointerdown", bajar);
    nodo.addEventListener("pointermove", mover);
    nodo.addEventListener("pointerup", soltar);
    nodo.addEventListener("pointercancel", soltar);
    nodo.addEventListener("dblclick", ampliar);
    return () => {
      nodo.removeEventListener("pointerdown", bajar);
      nodo.removeEventListener("pointermove", mover);
      nodo.removeEventListener("pointerup", soltar);
      nodo.removeEventListener("pointercancel", soltar);
      nodo.removeEventListener("dblclick", ampliar);
    };
  }, [maximizada, inicial.ancho, alMaximizar, id]);

  const clases = [
    "ventana",
    clase,
    activa ? "activa" : "",
    minimizada ? "minimizada" : "",
    maximizada ? "maximizada" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      ref={elemento}
      className={clases}
      aria-label={titulo}
      inert={minimizada || undefined}
      style={{
        "--x": `${posicion.x}px`,
        "--y": `${posicion.y}px`,
        "--ancho": `${inicial.ancho}px`,
        "--alto": `${inicial.alto}px`,
        zIndex: 10 + z,
      }}
    >
      <header ref={cabecera} className="ventana-titulo">
        <div className="semaforo">
          <button
            type="button"
            className="semaforo-cerrar"
            onClick={() => alCerrar(id)}
            aria-label={t("escritorio.cerrar")}
          >
            <IconoCerrar tamano={9} />
          </button>
          <button
            type="button"
            className="semaforo-minimizar"
            onClick={() => alMinimizar(id)}
            aria-label={t("escritorio.minimizar")}
          >
            <IconoMenos tamano={9} />
          </button>
          <button
            type="button"
            className="semaforo-maximizar"
            onClick={() => alMaximizar(id)}
            aria-label={t("escritorio.maximizar")}
          >
            <IconoExpandir tamano={9} />
          </button>
        </div>
        <span className="ventana-nombre">{titulo}</span>
        {barra ? <div className="ventana-barra">{barra}</div> : null}
      </header>
      <div className="ventana-contenido">{children}</div>
    </section>
  );
}

export default Ventana;
