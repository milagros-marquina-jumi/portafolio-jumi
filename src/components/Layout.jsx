import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Bienvenida from "../escena/Bienvenida";
import { EscenaContexto } from "../escena/EscenaContexto";
import EtiquetaPuntero from "../escena/EtiquetaPuntero";
import { rutaDeSeccion, seccionDeRuta } from "../escena/rutasEscena";
import TarjetaEscena from "../escena/TarjetaEscena";
import { puedeMostrar3D } from "../utils/soporte3D";
import LimiteDeError from "./LimiteDeError";
import Navbar from "./Navbar";
import { TemaContexto } from "./TemaContexto";
import "../escena/escena.css";

const EscenaRincon = lazy(() => import("../escena/EscenaRincon"));
const ESPERA_PAUSA_ESCENA = 3200;
const DURACION_SALIDA_BIENVENIDA = 700;
const ESPERA_MAXIMA_VUELO = 2600;

function Layout({ children, tema, alCambiarTema }) {
  const [t] = useTranslation("global");
  const { pathname: ruta } = useLocation();
  const navegar = useNavigate();
  const [escenaActiva, setEscenaActiva] = useState(puedeMostrar3D);
  const [seccionBajoPuntero, setSeccionBajoPuntero] = useState(null);
  const [escenaPausada, setEscenaPausada] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [bienvenida, setBienvenida] = useState(() => (ruta === "/" ? "visible" : "oculta"));
  const [rect, setRect] = useState(null);
  const [rutaRevelada, setRutaRevelada] = useState(null);
  const rutaAnterior = useRef(null);
  const rutaActual = useRef(ruta);
  const entrada = useRef({ ruta: null, desdeRincon: false });
  const seccion = seccionDeRuta(ruta);
  const enInicio = ruta === "/";
  if (entrada.current.ruta !== ruta) {
    entrada.current = { ruta, desdeRincon: escenaActiva && rutaAnterior.current === "/" };
  }
  const desdeRincon = entrada.current.desdeRincon;
  const revelado = !desdeRincon || rutaRevelada === ruta;
  const valorTema = useMemo(() => ({ tema, cambiarTema: alCambiarTema }), [tema, alCambiarTema]);

  useEffect(() => {
    rutaAnterior.current = ruta;
    rutaActual.current = ruta;
    if (ruta === "/") setRutaRevelada(null);
  }, [ruta]);

  useEffect(() => {
    if (revelado) return undefined;
    const temporizador = setTimeout(() => setRutaRevelada(ruta), ESPERA_MAXIMA_VUELO);
    return () => clearTimeout(temporizador);
  }, [revelado, ruta]);

  const alTerminarVuelo = useCallback((destino) => {
    if (destino === "pantalla") setRutaRevelada(rutaActual.current);
  }, []);

  useEffect(() => {
    if (!seccion) {
      setEscenaPausada(false);
      return undefined;
    }
    const temporizador = setTimeout(() => setEscenaPausada(true), ESPERA_PAUSA_ESCENA);
    return () => clearTimeout(temporizador);
  }, [seccion]);

  useEffect(() => {
    if (bienvenida !== "saliendo") return undefined;
    const temporizador = setTimeout(() => setBienvenida("oculta"), DURACION_SALIDA_BIENVENIDA);
    return () => clearTimeout(temporizador);
  }, [bienvenida]);

  const elegir = useCallback(
    (elegida) => {
      if (elegida === "tema") {
        alCambiarTema?.();
        return;
      }
      const destino = rutaDeSeccion(elegida);
      if (destino) navegar(destino);
    },
    [alCambiarTema, navegar]
  );

  const desactivarEscena = useCallback(() => {
    setEscenaActiva(false);
    setBienvenida("oculta");
  }, []);

  const estiloEntrada = rect
    ? {
        "--pantalla-arriba": `${rect.arriba}px`,
        "--pantalla-derecha": `${rect.derecha}px`,
        "--pantalla-abajo": `${rect.abajo}px`,
        "--pantalla-izquierda": `${rect.izquierda}px`,
      }
    : undefined;

  if (!escenaActiva) {
    return (
      <TemaContexto.Provider value={valorTema}>
        <EscenaContexto.Provider value={false}>
          {seccion ? null : <Navbar />}
          {children}
        </EscenaContexto.Provider>
      </TemaContexto.Provider>
    );
  }

  return (
    <TemaContexto.Provider value={valorTema}>
      <EscenaContexto.Provider value={true}>
        <LimiteDeError nombre="EscenaRincon" alternativa={null} alFallar={desactivarEscena}>
          <Suspense fallback={null}>
            <EscenaRincon
              seccion={seccion}
              pausada={escenaPausada}
              noche={tema === "dark"}
              saludando={seccionBajoPuntero === "personaje"}
              alElegir={elegir}
              alPasarSeccion={setSeccionBajoPuntero}
              alProgreso={setProgreso}
              alRectPantalla={setRect}
              alTerminarVuelo={alTerminarVuelo}
            />
          </Suspense>
        </LimiteDeError>
        {bienvenida === "oculta" ? null : (
          <Bienvenida
            progreso={progreso}
            saliendo={bienvenida === "saliendo"}
            alEntrar={() => setBienvenida("saliendo")}
          />
        )}
        {seccion ? (
          <div
            className={
              desdeRincon ? `entrada-con-vuelo ${revelado ? "revelar" : "esperando"}` : undefined
            }
            style={estiloEntrada}
          >
            {children}
          </div>
        ) : (
          <>
            <EtiquetaPuntero seccion={seccionBajoPuntero} />
            <div className={`capa-escena ${enInicio ? "en-inicio" : "con-panel"}`}>
              {enInicio ? (
                <>
                  <TarjetaEscena />
                  <p className="pista-escena">{t("escena.pista")}</p>
                </>
              ) : (
                <Link to="/" className="volver-rincon">
                  {t("escena.volver")}
                </Link>
              )}
              {children}
            </div>
          </>
        )}
      </EscenaContexto.Provider>
    </TemaContexto.Provider>
  );
}

export default Layout;
