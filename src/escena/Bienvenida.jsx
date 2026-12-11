import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Logo from "/assets/img/logo.png";
import Saludando from "/assets/img/mila-saludando.webp";
import LimiteDeError from "../components/LimiteDeError";
import { IconoSilencio, IconoVolumen } from "../escritorio/Iconos";
import { useHoraLima } from "../utils/horaLima";
import { useMusica } from "./MusicaContexto";
import { DURACION_DESPEGUE, fotogramasMitades, llegada, medirDiagonal } from "./vueloCohete";
import "./bienvenida.css";

const DespegueCohete = lazy(() => import("./DespegueCohete"));

const PASOS = [1, 2, 3, 4, 5];
const ESTRELLAS = Array.from({ length: 26 }, (_, indice) => ({
  id: indice,
  estilo: {
    "--x": `${(indice * 37 + 11) % 100}%`,
    "--y": `${(indice * 61 + 7) % 100}%`,
    "--t": `${2 + (indice % 3) * 1.5}px`,
    "--retraso": `${(indice % 7) * 0.45}s`,
  },
}));

function medirPantalla() {
  return medirDiagonal(window.innerWidth, window.innerHeight);
}

function useDiagonal() {
  const [diagonal, setDiagonal] = useState(medirPantalla);
  useEffect(() => {
    function actualizar() {
      setDiagonal(medirPantalla());
    }
    window.addEventListener("resize", actualizar);
    return () => window.removeEventListener("resize", actualizar);
  }, []);
  return diagonal;
}

function Bienvenida({ progreso, saliendo, alEntrar }) {
  const [t] = useTranslation("global");
  const hora = useHoraLima();
  const { activa, alternar } = useMusica();
  const diagonal = useDiagonal();
  const [inicioLlegada, setInicioLlegada] = useState(null);
  const [lanzamiento, setLanzamiento] = useState(null);
  const montaje = useRef(performance.now());
  const mitadOriginal = useRef(null);
  const mitadCopia = useRef(null);
  const listo = progreso >= 1;
  const porcentaje = Math.round(progreso * 100);
  const pasoActual = listo
    ? PASOS.length + 1
    : Math.min(PASOS.length, Math.floor(progreso * PASOS.length) + 1);
  const abriendo = saliendo && lanzamiento !== null;
  const clases = ["bienvenida", listo ? "lista" : "", saliendo ? "saliendo" : ""]
    .filter(Boolean)
    .join(" ");

  const marcarLlegada = useCallback(() => setInicioLlegada(performance.now()), []);

  useLayoutEffect(() => {
    if (!abriendo) return undefined;
    const [original, copia] = fotogramasMitades(diagonal, lanzamiento.distancia);
    const opciones = { duration: DURACION_DESPEGUE * 1000, fill: "forwards", easing: "linear" };
    const animaciones = [
      mitadOriginal.current?.animate(original, opciones),
      mitadCopia.current?.animate(copia, opciones),
    ];
    return () => {
      for (const animacion of animaciones) animacion?.cancel();
    };
  }, [abriendo, diagonal, lanzamiento]);

  function entrar() {
    if (saliendo) return;
    const ahora = performance.now();
    const distancia =
      inicioLlegada === null
        ? -diagonal.largoCohete
        : llegada((ahora - inicioLlegada) / 1000, diagonal).distancia;
    setLanzamiento({ inicio: ahora, distancia, desfase: -(ahora - montaje.current) / 1000 });
    alEntrar();
  }

  function estadoPaso(numero) {
    if (numero < pasoActual) return "hecho";
    if (numero === pasoActual) return "actual";
    return "pendiente";
  }

  function mitad(copia) {
    return (
      <div
        ref={copia ? mitadCopia : mitadOriginal}
        className={copia ? "bienvenida-mitad copia" : "bienvenida-mitad"}
        style={copia ? { "--desfase": `${lanzamiento.desfase}s` } : undefined}
        aria-hidden={copia || undefined}
        inert={copia || undefined}
      >
        <div className="bienvenida-cielo" aria-hidden="true">
          {ESTRELLAS.map(({ id, estilo }) => (
            <span key={id} style={estilo} />
          ))}
        </div>
        <svg className="bienvenida-ruta" aria-hidden="true">
          <line className="ruta-base" x1="0" y1="100%" x2="100%" y2="0" />
          <line
            className="ruta-carga"
            x1="0"
            y1="100%"
            x2="100%"
            y2="0"
            pathLength="100"
            style={{ strokeDasharray: `${porcentaje} 100` }}
          />
        </svg>
        <span
          className="bienvenida-cabeza"
          style={{ left: `${porcentaje}%`, top: `${100 - porcentaje}%` }}
          aria-hidden="true"
        />
        <span className="bienvenida-destino" aria-hidden="true">
          {t("bienvenida.destino")}
        </span>

        <div className="bienvenida-arriba">
          <span className="bienvenida-sello">
            <img src={Logo} alt="" />
          </span>
          <span className="bienvenida-marca">{t("escena.portafolio")}</span>
          <span className="bienvenida-hora">Lima {hora}</span>
        </div>

        <div className="bienvenida-encabezado">
          <h1 className="bienvenida-titulo">
            <span className="bienvenida-saludo">{t("bienvenida.saludo")}</span>
            <span className="bienvenida-nombre">{t("bienvenida.nombre")}</span>
          </h1>
          <p className="bienvenida-rol">
            <strong>Milagros Marquina</strong>
            <span>{t("escena.rol")}</span>
          </p>
        </div>

        <img src={Saludando} alt="" className="bienvenida-retrato" />

        <section className="bienvenida-panel" aria-label={t("bienvenida.secuencia")}>
          <p className="bienvenida-etiqueta">{t("bienvenida.secuencia")}</p>
          <ol className="bienvenida-pasos">
            {PASOS.map((numero) => (
              <li key={numero} className={estadoPaso(numero)}>
                {t(`bienvenida.paso-${numero}`)}
              </li>
            ))}
          </ol>
          <div
            className="bienvenida-cifra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentaje}
            aria-label={t("bienvenida.cargando")}
          >
            {String(porcentaje).padStart(3, "0")}
            <small>%</small>
          </div>
          <p className="bienvenida-estado" aria-live={copia ? undefined : "polite"}>
            {listo ? t("bienvenida.lista") : t(`bienvenida.paso-${pasoActual}`)}
          </p>
          <div className="bienvenida-acciones">
            <button type="button" className="bienvenida-entrar" onClick={entrar} disabled={!listo}>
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
        </section>
      </div>
    );
  }

  return (
    <div className={clases}>
      {mitad(false)}
      {abriendo ? mitad(true) : null}
      {listo ? (
        <LimiteDeError nombre="DespegueCohete" alternativa={null}>
          <Suspense fallback={null}>
            <DespegueCohete
              diagonal={diagonal}
              inicioLlegada={inicioLlegada}
              lanzamiento={abriendo ? lanzamiento : null}
              alPreparar={marcarLlegada}
            />
          </Suspense>
        </LimiteDeError>
      ) : null}
    </div>
  );
}

export default Bienvenida;
