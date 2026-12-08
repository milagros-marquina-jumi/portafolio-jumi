import { lazy, Suspense, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { EscenaContexto } from "../escena/EscenaContexto";
import EtiquetaPuntero from "../escena/EtiquetaPuntero";
import { rutaDeSeccion, seccionDeRuta } from "../escena/rutasEscena";
import TarjetaEscena from "../escena/TarjetaEscena";
import { puedeMostrar3D } from "../utils/soporte3D";
import LimiteDeError from "./LimiteDeError";
import Navbar from "./Navbar";
import "../escena/escena.css";

const EscenaRincon = lazy(() => import("../escena/EscenaRincon"));

function Layout({ children, alCambiarTema }) {
  const [t] = useTranslation("global");
  const [escenaActiva, setEscenaActiva] = useState(puedeMostrar3D);
  const [seccionBajoPuntero, setSeccionBajoPuntero] = useState(null);
  const { pathname: ruta } = useLocation();
  const navegar = useNavigate();
  const seccion = seccionDeRuta(ruta);
  const enInicio = ruta === "/";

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
      <EscenaContexto.Provider value={false}>
        <Navbar />
        {children}
      </EscenaContexto.Provider>
    );
  }

  return (
    <EscenaContexto.Provider value={true}>
      <LimiteDeError nombre="EscenaRincon" alternativa={null} alFallar={desactivarEscena}>
        <Suspense fallback={null}>
          <EscenaRincon
            seccion={seccion}
            alElegir={elegir}
            alPasarSeccion={setSeccionBajoPuntero}
          />
        </Suspense>
      </LimiteDeError>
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
    </EscenaContexto.Provider>
  );
}

export default Layout;
