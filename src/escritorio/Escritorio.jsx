import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import Avatar from "/assets/img/bienvenida-mila.webp";
import IconoGithub from "/assets/svg/github.svg";
import IconoLinkedin from "/assets/svg/linkedin.svg";
import IconoWhatsapp from "/assets/svg/whatsapp.svg";
import FondoEscritorio from "../assets/img/fondo-escritorio.webp";
import { useTema } from "../components/TemaContexto";
import { getAllProjects } from "../data/projects";
import { useEscenaActiva } from "../escena/EscenaContexto";
import { useHoraLima } from "../utils/horaLima";
import AppTerminal from "./apps/AppTerminal";
import {
  IconoBateria,
  IconoCarpeta,
  IconoCerrar,
  IconoCorreo,
  IconoCuadricula,
  IconoEditor,
  IconoLuna,
  IconoMaximizar,
  IconoMinimizar,
  IconoPdf,
  IconoSol,
  IconoTerminal,
  IconoVolumen,
  IconoWifi,
} from "./Iconos";
import "./escritorio.css";

const RUTA_CV = `${import.meta.env.BASE_URL}docs/Milagros_Julisa_Marquina_Mora_CV.pdf`;

const APLICACIONES = [
  { id: "proyectos", ruta: "/projects", Icono: IconoCarpeta, color: "#e7a83b" },
  { id: "sobre-mi", ruta: "/about-me", Icono: IconoEditor, color: "#8bb83f" },
  { id: "correo", ruta: "/contact", Icono: IconoCorreo, color: "#3d8bd9" },
];

const REDES = [
  {
    nombre: "GitHub",
    href: "https://github.com/milagros-marquina-jumi",
    icono: IconoGithub,
    color: "#24292f",
  },
  {
    nombre: "LinkedIn",
    href: "https://www.linkedin.com/in/milagros-marquina-jumi/",
    icono: IconoLinkedin,
    color: "#0a66c2",
  },
  {
    nombre: "WhatsApp",
    href: "https://api.whatsapp.com/send?phone=51950135713&text=Hola%20Milagros!",
    icono: IconoWhatsapp,
    color: "#1fae55",
  },
];

function aplicacionDeRuta(ruta) {
  if (ruta.startsWith("/projects")) return "proyectos";
  if (ruta.startsWith("/about-me")) return "sobre-mi";
  if (ruta.startsWith("/contact")) return "correo";
  return null;
}

function fechaLima(idioma) {
  return new Intl.DateTimeFormat(idioma === "en" ? "en-US" : "es-PE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "America/Lima",
  }).format(new Date());
}

function BotonesVentana({ t, alMinimizar, alMaximizar, alCerrar }) {
  return (
    <div className="ventana-botones">
      {alMinimizar ? (
        <button type="button" onClick={alMinimizar} aria-label={t("escritorio.minimizar")}>
          <IconoMinimizar tamano={14} />
        </button>
      ) : null}
      {alMaximizar ? (
        <button type="button" onClick={alMaximizar} aria-label={t("escritorio.maximizar")}>
          <IconoMaximizar tamano={14} />
        </button>
      ) : null}
      <button
        type="button"
        className="cerrar"
        onClick={alCerrar}
        aria-label={t("escritorio.cerrar")}
      >
        <IconoCerrar tamano={14} />
      </button>
    </div>
  );
}

function Escritorio() {
  const [t, i18n] = useTranslation("global");
  const { pathname: ruta } = useLocation();
  const navegar = useNavigate();
  const escenaActiva = useEscenaActiva();
  const { tema, cambiarTema } = useTema();
  const hora = useHoraLima();
  const [terminalAbierta, setTerminalAbierta] = useState(false);
  const [minimizada, setMinimizada] = useState(false);
  const [maximizada, setMaximizada] = useState(false);
  const [actividades, setActividades] = useState(false);
  const activa = aplicacionDeRuta(ruta);
  const idioma = i18n.resolvedLanguage || i18n.language;
  const proyectos = useMemo(() => getAllProjects(), []);
  const fecha = fechaLima(idioma);

  useEffect(() => {
    if (!ruta) return;
    setMinimizada(false);
    setActividades(false);
  }, [ruta]);

  const abrirApp = (destino) => {
    if (aplicacionDeRuta(destino) === activa) setMinimizada(false);
    setActividades(false);
  };

  const claseVentana = ["ventana", "ventana-principal", maximizada ? "maximizada" : ""]
    .join(" ")
    .trim();

  return (
    <div
      className={`escritorio tema-${tema}`}
      style={{ backgroundImage: `url(${FondoEscritorio})` }}
    >
      <header className="barra-gnome">
        <div className="barra-izquierda">
          <button
            type="button"
            className={actividades ? "actividades activo" : "actividades"}
            onClick={() => setActividades((abierto) => !abierto)}
          >
            {t("escritorio.actividades")}
          </button>
          {activa ? <span className="barra-app">{t(`escritorio.app-${activa}`)}</span> : null}
        </div>
        <time className="barra-fecha">
          {fecha} {hora}
        </time>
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
          <button
            type="button"
            className="barra-icono"
            onClick={cambiarTema}
            aria-label={tema === "dark" ? t("escritorio.tema-claro") : t("escritorio.tema-oscuro")}
          >
            {tema === "dark" ? <IconoSol tamano={16} /> : <IconoLuna tamano={16} />}
          </button>
          <span className="barra-sistema" aria-hidden="true">
            <IconoWifi tamano={16} />
            <IconoVolumen tamano={16} />
            <IconoBateria tamano={18} />
          </span>
          <Link to="/" className="barra-volver">
            {escenaActiva ? t("escena.volver") : t("escritorio.inicio")}
          </Link>
        </div>
      </header>

      <nav className="dock-lateral" aria-label={t("escritorio.dock")}>
        <Link to="/" className="dock-app dock-avatar" title={t("escena.volver")}>
          <img src={Avatar} alt="" />
        </Link>
        {APLICACIONES.map(({ id, ruta: destino, Icono, color }) => (
          <NavLink
            key={id}
            to={destino}
            className="dock-app"
            title={t(`escritorio.app-${id}`)}
            style={{ "--color-app": color }}
            onClick={() => abrirApp(destino)}
          >
            <Icono tamano={24} />
          </NavLink>
        ))}
        <button
          type="button"
          className={terminalAbierta ? "dock-app active" : "dock-app"}
          title={t("escritorio.app-terminal")}
          style={{ "--color-app": "#2d2b29" }}
          onClick={() => setTerminalAbierta((abierta) => !abierta)}
        >
          <IconoTerminal tamano={24} />
        </button>
        <a
          className="dock-app"
          href={RUTA_CV}
          target="_blank"
          rel="noopener noreferrer"
          title={t("escritorio.icono-cv")}
          style={{ "--color-app": "#c9503e" }}
        >
          <IconoPdf tamano={24} />
        </a>
        <span className="dock-separador" />
        {REDES.map(({ nombre, href, icono, color }) => (
          <a
            key={nombre}
            className="dock-app dock-red"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={nombre}
            style={{ "--color-app": color }}
          >
            <img src={icono} alt={nombre} />
          </a>
        ))}
        <button
          type="button"
          className="dock-app dock-cuadricula"
          title={t("escritorio.mostrar-aplicaciones")}
          onClick={() => setActividades((abierto) => !abierto)}
        >
          <IconoCuadricula tamano={22} />
        </button>
      </nav>

      <ul className="archivos-escritorio" aria-label={t("escritorio.iconos")}>
        {proyectos.map((p) => (
          <li key={p.id}>
            <Link to={`/projects/${p.type}/${p.id}`} className="archivo-escritorio">
              <img src={p.img} alt="" loading="lazy" />
              <span>{p.id}</span>
            </Link>
          </li>
        ))}
        <li>
          <a
            className="archivo-escritorio archivo-pdf"
            href={RUTA_CV}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconoPdf tamano={40} />
            <span>cv.pdf</span>
          </a>
        </li>
      </ul>

      {activa && !minimizada ? (
        <section className={claseVentana} aria-label={t(`escritorio.app-${activa}`)}>
          <header className="ventana-titulo">
            <span className="ventana-nombre">{t(`escritorio.titulo-${activa}`)}</span>
            <BotonesVentana
              t={t}
              alMinimizar={() => setMinimizada(true)}
              alMaximizar={() => setMaximizada((valor) => !valor)}
              alCerrar={() => navegar("/")}
            />
          </header>
          <div className="ventana-contenido">
            <Outlet />
          </div>
        </section>
      ) : null}

      {terminalAbierta ? (
        <section className="ventana ventana-terminal" aria-label={t("escritorio.app-terminal")}>
          <header className="ventana-titulo">
            <span className="ventana-nombre">mila@rincon: ~</span>
            <BotonesVentana t={t} alCerrar={() => setTerminalAbierta(false)} />
          </header>
          <AppTerminal alCerrar={() => setTerminalAbierta(false)} rutaCv={RUTA_CV} />
        </section>
      ) : null}

      {actividades ? (
        <div className="vista-actividades">
          <ul>
            {APLICACIONES.map(({ id, ruta: destino, Icono, color }) => (
              <li key={id}>
                <Link
                  to={destino}
                  onClick={() => abrirApp(destino)}
                  style={{ "--color-app": color }}
                >
                  <span className="actividad-icono">
                    <Icono tamano={34} />
                  </span>
                  {t(`escritorio.app-${id}`)}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => {
                  setTerminalAbierta(true);
                  setActividades(false);
                }}
                style={{ "--color-app": "#2d2b29" }}
              >
                <span className="actividad-icono">
                  <IconoTerminal tamano={34} />
                </span>
                {t("escritorio.app-terminal")}
              </button>
            </li>
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default Escritorio;
