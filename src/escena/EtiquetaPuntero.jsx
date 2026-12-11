import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

const SEPARACION_X = 18;
const SEPARACION_Y = 14;

function EtiquetaPuntero({ seccion }) {
  const [t] = useTranslation("global");
  const etiqueta = useRef(null);

  useEffect(() => {
    const mover = (evento) => {
      if (!etiqueta.current) return;
      const x = evento.clientX + SEPARACION_X;
      const y = evento.clientY + SEPARACION_Y;
      etiqueta.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    window.addEventListener("pointermove", mover);
    return () => window.removeEventListener("pointermove", mover);
  }, []);

  return (
    <div
      ref={etiqueta}
      className={seccion ? "etiqueta-puntero visible" : "etiqueta-puntero"}
      aria-hidden="true"
    >
      {seccion ? t(`escena.etiqueta-${seccion}`) : ""}
    </div>
  );
}

export default EtiquetaPuntero;
