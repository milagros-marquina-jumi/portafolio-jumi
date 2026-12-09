import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Cohete from "/assets/img/cohete-carga.webp";
import Logo from "/assets/img/logo.png";
import Saludando from "/assets/img/mila-saludando.webp";
import LimiteDeError from "../components/LimiteDeError";
import { IconoSilencio, IconoVolumen } from "../escritorio/Iconos";
import { useHoraLima } from "../utils/horaLima";
import { poligonoCss, trazarCorte } from "./corteDiagonal";
import { useMusica } from "./MusicaContexto";

const DespegueCohete = lazy(() => import("./DespegueCohete"));

const PASOS = 5;
const ESTRELLAS = Array.from({ length: 22 }, (_, indice) => ({
  id: indice,
  estilo: {
    "--x": `${(indice * 37 + 11) % 100}%`,
    "--y": `${(indice * 61 + 7) % 100}%`,
    "--t": `${2 + (indice % 3) * 1.5}px`,
    "--retraso": `${(indice % 7) * 0.45}s`,
  },
}));

function medirCorte(imagen) {
  const ancho = window.innerWidth;
  const alto = window.innerHeight;
  if (!imagen)
    return { ...trazarCorte({ x: ancho / 2, y: alto / 2 }, ancho, alto), altoCohete: 46 };
  const caja = imagen.getBoundingClientRect();
  const centro = { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 };
  return { ...trazarCorte(centro, ancho, alto), altoCohete: imagen.offsetHeight };
}

function estiloMitad(corte, indice, desfase) {
  const signo = indice === 0 ? -1 : 1;
  const distancia = Math.hypot(window.innerWidth, window.innerHeight) * 0.7;
  return {
    "--recorte": poligonoCss(corte.mitades[indice]),
    "--mover-x": `${(corte.normal.x * distancia * signo).toFixed(1)}px`,
    "--mover-y": `${(corte.normal.y * distancia * signo).toFixed(1)}px`,
    "--desfase": `${desfase}s`,
  };
}

function Bienvenida({ progreso, saliendo, alEntrar }) {
  const [t] = useTranslation("global");
  const hora = useHoraLima();
  const { activa, alternar } = useMusica();
  const [corte, setCorte] = useState(null);
  const [cohete3D, setCohete3D] = useState(false);
  const imagenCohete = useRef(null);
  const montaje = useRef(performance.now());
  const listo = progreso >= 1;
  const porcentaje = Math.round(progreso * 100);
  const paso = Math.min(PASOS, Math.floor(progreso * PASOS) + 1);
  const abriendo = saliendo && corte !== null;
  const clases = [
    "bienvenida",
    listo ? "lista" : "",
    saliendo ? "saliendo" : "",
    cohete3D ? "con-cohete-3d" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const marcarCohete3D = useCallback(() => setCohete3D(true), []);

  function entrar() {
    if (saliendo) return;
    setCorte({
      ...medirCorte(imagenCohete.current),
      desfase: -(performance.now() - montaje.current) / 1000,
    });
    alEntrar();
  }

  function mitad(indice) {
    const copia = indice === 1;
    return (
      <div
        key={indice}
        className={copia ? "bienvenida-mitad copia" : "bienvenida-mitad"}
        style={abriendo ? estiloMitad(corte, indice, corte.desfase) : undefined}
        aria-hidden={copia || undefined}
        inert={copia || undefined}
      >
        <div className="bienvenida-cielo" aria-hidden="true">
          {ESTRELLAS.map(({ id, estilo }) => (
            <span key={id} style={estilo} />
          ))}
        </div>
        <header className="bienvenida-arriba">
          <span className="bienvenida-marca">
            <img src={Logo} alt="" />
            {t("escena.portafolio")}
          </span>
          <span>Lima {hora}</span>
        </header>
        <main className="bienvenida-centro">
          <img src={Saludando} alt="" className="bienvenida-retrato" />
          <div className="bienvenida-texto">
            <h1>{t("bienvenida.titulo")}</h1>
            <p
              key={listo ? "lista" : paso}
              className="bienvenida-estado"
              aria-live={copia ? undefined : "polite"}
            >
              {listo ? t("bienvenida.lista") : t(`bienvenida.paso-${paso}`)}
            </p>
            <div
              className="bienvenida-pista"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={porcentaje}
              aria-label={t("bienvenida.cargando")}
            >
              <span className="bienvenida-estela" style={{ width: `${porcentaje}%` }} />
              <img
                ref={copia ? undefined : imagenCohete}
                src={Cohete}
                alt=""
                className="bienvenida-cohete"
                style={{ left: `${porcentaje}%` }}
              />
            </div>
            <div className="bienvenida-acciones">
              <button
                type="button"
                className="bienvenida-entrar"
                onClick={entrar}
                disabled={!listo}
              >
                {t("bienvenida.entrar")}
              </button>
              {alternar ? (
                <button
                  type="button"
                  className={activa ? "bienvenida-sonido activo" : "bienvenida-sonido"}
                  onClick={alternar}
                  aria-pressed={activa}
                >
                  {activa ? <IconoVolumen tamano={16} /> : <IconoSilencio tamano={16} />}
                  <span>{activa ? t("bienvenida.con-musica") : t("bienvenida.sin-musica")}</span>
                </button>
              ) : null}
            </div>
          </div>
        </main>
        <footer className="bienvenida-abajo">
          <span>
            <strong>Milagros Marquina</strong>
            <small>{t("escena.rol")}</small>
          </span>
          <span className="bienvenida-porcentaje">{porcentaje} %</span>
        </footer>
      </div>
    );
  }

  return (
    <div className={clases}>
      {mitad(0)}
      {abriendo ? mitad(1) : null}
      {listo ? (
        <LimiteDeError nombre="DespegueCohete" alternativa={null}>
          <Suspense fallback={null}>
            <DespegueCohete corte={corte} activo={abriendo} alPreparar={marcarCohete3D} />
          </Suspense>
        </LimiteDeError>
      ) : null}
    </div>
  );
}

export default Bienvenida;
