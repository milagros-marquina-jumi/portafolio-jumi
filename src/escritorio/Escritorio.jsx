import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import Logo from "/assets/img/logo.png";
import { useTema } from "../components/TemaContexto";
import { useEscenaActiva } from "../escena/EscenaContexto";
import { useHoraLima } from "../utils/horaLima";
import AppTerminal from "./apps/AppTerminal";
import {
  IconoArchivo,
  IconoCarpeta,
  IconoCerrar,
  IconoCorreo,
  IconoPdf,
  IconoRincon,
  IconoTerminal,
} from "./Iconos";
import "./escritorio.css";

const RUTA_CV = `${import.meta.env.BASE_URL}docs/Milagros_Julisa_Marquina_Mora_CV.pdf`;

const APLICACIONES = [
  { id: "proyectos", ruta: "/projects", Icono: IconoCarpeta },
  { id: "sobre-mi", ruta: "/about-me", Icono: IconoArchivo },
  { id: "correo", ruta: "/contact", Icono: IconoCorreo },
];

function aplicacionDeRuta(ruta) {
  if (ruta.startsWith("/projects")) return "proyectos";
  if (ruta.startsWith("/about-me")) return "sobre-mi";
  if (ruta.startsWith("/contact")) return "correo";
  return null;
}

function Escritorio() {
  const [t, i18n] = useTranslation("global");
  const { pathname: ruta } = useLocation();
  const navegar = useNavigate();
  const escenaActiva = useEscenaActiva();
  const { tema, cambiarTema } = useTema();
  const hora = useHoraLima();
  const [terminalAbierta, setTerminalAbierta] = useState(false);
  const activa = aplicacionDeRuta(ruta);
  const idioma = i18n.resolvedLanguage || i18n.language;
  const volver = () => navegar("/");

  return (
    <div className={`escritorio tema-${tema}`}>
      <header className="barra-escritorio">
        <div className="barra-izquierda">
          <img src={Logo} alt="" className="barra-logo" />
          <strong>Milagros Marquina</strong>
          {activa ? <span className="barra-app">{t(`escritorio.app-${activa}`)}</span> : null}
        </div>
        <div className="barra-derecha">
          <fieldset className="barra-idioma">
            <legend className="sr-only">{t("escritorio.idioma")}</legend>
            {["es", "en"].map((codigo) => (
              <button
                key={codigo}
                type="button"
                className={idioma === codigo ? "activo" : undefined}
                aria-pressed={idioma === codigo}
                onClick={() => i18n.changeLanguage(codigo)}
              >
                {codigo.toUpperCase()}
              </button>
            ))}
          </fieldset>
          {cambiarTema ? (
            <button type="button" className="barra-boton" onClick={cambiarTema}>
              {tema === "dark" ? t("escritorio.tema-claro") : t("escritorio.tema-oscuro")}
            </button>
          ) : null}
          <span className="barra-hora">Lima {hora}</span>
          <Link to="/" className="barra-volver">
            <IconoRincon tamano={16} />
            {escenaActiva ? t("escena.volver") : t("escritorio.inicio")}
          </Link>
        </div>
      </header>

      <nav className="iconos-escritorio" aria-label={t("escritorio.iconos")}>
        {APLICACIONES.map(({ id, ruta: destino, Icono }) => (
          <NavLink key={id} to={destino} className="icono-escritorio">
            <Icono tamano={34} />
            <span>{t(`escritorio.icono-${id}`)}</span>
          </NavLink>
        ))}
        <button type="button" className="icono-escritorio" onClick={() => setTerminalAbierta(true)}>
          <IconoTerminal tamano={34} />
          <span>{t("escritorio.icono-terminal")}</span>
        </button>
        <a className="icono-escritorio" href={RUTA_CV} target="_blank" rel="noopener noreferrer">
          <IconoPdf tamano={34} />
          <span>{t("escritorio.icono-cv")}</span>
        </a>
      </nav>

      {activa ? (
        <section className="ventana ventana-principal" aria-label={t(`escritorio.app-${activa}`)}>
          <header className="ventana-titulo">
            <span>{t(`escritorio.titulo-${activa}`)}</span>
            <button
              type="button"
              className="ventana-cerrar"
              onClick={volver}
              aria-label={t("escritorio.cerrar")}
            >
              <IconoCerrar tamano={16} />
            </button>
          </header>
          <div className="ventana-contenido">
            <Outlet />
          </div>
        </section>
      ) : null}

      {terminalAbierta ? (
        <section className="ventana ventana-terminal" aria-label={t("escritorio.app-terminal")}>
          <header className="ventana-titulo">
            <span>mila@rincon: ~</span>
            <button
              type="button"
              className="ventana-cerrar"
              onClick={() => setTerminalAbierta(false)}
              aria-label={t("escritorio.cerrar")}
            >
              <IconoCerrar tamano={16} />
            </button>
          </header>
          <AppTerminal alCerrar={() => setTerminalAbierta(false)} rutaCv={RUTA_CV} />
        </section>
      ) : null}

      <nav className="dock" aria-label={t("escritorio.dock")}>
        <Link to="/" className="dock-elemento" title={t("escena.volver")}>
          <IconoRincon />
        </Link>
        {APLICACIONES.map(({ id, ruta: destino, Icono }) => (
          <NavLink
            key={id}
            to={destino}
            className="dock-elemento"
            title={t(`escritorio.app-${id}`)}
          >
            <Icono />
          </NavLink>
        ))}
        <button
          type="button"
          className={terminalAbierta ? "dock-elemento active" : "dock-elemento"}
          title={t("escritorio.app-terminal")}
          onClick={() => setTerminalAbierta((abierta) => !abierta)}
        >
          <IconoTerminal />
        </button>
        <a
          className="dock-elemento"
          href={RUTA_CV}
          target="_blank"
          rel="noopener noreferrer"
          title={t("escritorio.icono-cv")}
        >
          <IconoPdf />
        </a>
      </nav>
    </div>
  );
}

export default Escritorio;
