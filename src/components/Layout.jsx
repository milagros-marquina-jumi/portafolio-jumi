import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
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
const ESPERA_PAUSA_ESCENA = 1600;

function Layout({ children, tema, alCambiarTema }) {
  const [t] = useTranslation("global");
  const [escenaActiva, setEscenaActiva] = useState(puedeMostrar3D);
  const [seccionBajoPuntero, setSeccionBajoPuntero] = useState(null);
  const [escenaPausada, setEscenaPausada] = useState(false);
  const { pathname: ruta } = useLocation();
  const navegar = useNavigate();
  const rutaAnterior = useRef(null);
  const seccion = seccionDeRuta(ruta);
  const enInicio = ruta === "/";
  const desdeRincon = escenaActiva && rutaAnterior.current === "/";
  const valorTema = useMemo(() => ({ tema, cambiarTema: alCambiarTema }), [tema, alCambiarTema]);

  useEffect(() => {
    rutaAnterior.current = ruta;
  }, [ruta]);

  useEffect(() => {
    if (!seccion) {
      setEscenaPausada(false);
      return undefined;
    }
    const temporizador = setTimeout(() => setEscenaPausada(true), ESPERA_PAUSA_ESCENA);
    return () => clearTimeout(temporizador);
  }, [seccion]);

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

  const desactivarEscena = useCallback(() => setEscenaActiva(false), []);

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
              alElegir={elegir}
              alPasarSeccion={setSeccionBajoPuntero}
            />
          </Suspense>
        </LimiteDeError>
        {seccion ? (
          <div className={desdeRincon ? "entrada-con-vuelo" : undefined}>{children}</div>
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
