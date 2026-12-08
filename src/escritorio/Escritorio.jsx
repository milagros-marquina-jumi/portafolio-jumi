import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import IconoGithub from "/assets/svg/github.svg";
import IconoLinkedin from "/assets/svg/linkedin.svg";
import IconoWhatsapp from "/assets/svg/whatsapp.svg";
import FondoDia from "../assets/img/fondo-escritorio.webp";
import FondoNoche from "../assets/img/fondo-escritorio-noche.webp";
import { useTema } from "../components/TemaContexto";
import { getAllProjects } from "../data/projects";
import { useEscenaActiva } from "../escena/EscenaContexto";
import { useHoraLima } from "../utils/horaLima";
import AppCorreo from "./apps/AppCorreo";
import AppProyectos from "./apps/AppProyectos";
import AppSobreMi from "./apps/AppSobreMi";
import AppTerminal from "./apps/AppTerminal";
import AppVistaPrevia from "./apps/AppVistaPrevia";
import {
  IconoBateria,
  IconoCarpeta,
  IconoCorreo,
  IconoCuadricula,
  IconoLuna,
  IconoPdf,
  IconoPersona,
  IconoRincon,
  IconoSol,
  IconoTerminal,
  IconoWifi,
} from "./Iconos";
import Ventana from "./Ventana";
import {
  carpetaDeRuta,
  datosVentanaProyecto,
  esVentanaProyecto,
  geometriaInicial,
  rutaDeVentana,
  ventanaDeRuta,
  ventanaSuperior,
} from "./ventanasEscritorio";
import "./escritorio.css";

const RUTA_CV = `${import.meta.env.BASE_URL}docs/Milagros_Julisa_Marquina_Mora_CV.pdf`;

const APLICACIONES = [
  { id: "proyectos", Icono: IconoCarpeta, color: "#e7a83b" },
  { id: "sobre-mi", Icono: IconoPersona, color: "#8bb83f" },
  { id: "correo", Icono: IconoCorreo, color: "#3d8bd9" },
  { id: "terminal", Icono: IconoTerminal, color: "#2d2b29" },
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

function fechaLima(idioma) {
  return new Intl.DateTimeFormat(idioma === "en" ? "en-US" : "es-PE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "America/Lima",
  }).format(new Date());
}

function prefiereMenosMovimiento() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function appDeVentana(id) {
  return esVentanaProyecto(id) ? "proyectos" : id;
}

function useVentanas(carpeta) {
  const [ventanas, setVentanas] = useState([]);
  const contadorZ = useRef(1);
  const navegar = useNavigate();

  const abrir = useCallback((id) => {
    setVentanas((lista) => {
      const existente = lista.find((ventana) => ventana.id === id);
      contadorZ.current += 1;
      if (existente) {
        const superior = ventanaSuperior(lista);
        if (superior?.id === id) return lista;
        return lista.map((ventana) =>
          ventana.id === id ? { ...ventana, z: contadorZ.current, minimizada: false } : ventana
        );
      }
      return [
        ...lista,
        {
          id,
          z: contadorZ.current,
          minimizada: false,
          maximizada: false,
          inicial: geometriaInicial(id, lista.length),
        },
      ];
    });
  }, []);

  const irALaSuperior = useCallback(
    (lista) => {
      const conRuta = lista.filter((ventana) => rutaDeVentana(ventana.id, carpeta));
      const superior = ventanaSuperior(conRuta);
      navegar(superior ? rutaDeVentana(superior.id, carpeta) : "/desktop", { replace: true });
    },
    [carpeta, navegar]
  );

  const cerrar = useCallback(
    (id) => {
      const restantes = ventanas.filter((ventana) => ventana.id !== id);
      setVentanas(restantes);
      if (rutaDeVentana(id, carpeta)) irALaSuperior(restantes);
    },
    [ventanas, carpeta, irALaSuperior]
  );

  const minimizar = useCallback(
    (id) => {
      const nuevas = ventanas.map((ventana) =>
        ventana.id === id ? { ...ventana, minimizada: true } : ventana
      );
      setVentanas(nuevas);
      if (rutaDeVentana(id, carpeta)) irALaSuperior(nuevas);
    },
    [ventanas, carpeta, irALaSuperior]
  );

  const alternarMaximizada = useCallback((id) => {
    setVentanas((lista) =>
      lista.map((ventana) =>
        ventana.id === id ? { ...ventana, maximizada: !ventana.maximizada } : ventana
      )
    );
  }, []);

  return { ventanas, abrir, cerrar, minimizar, alternarMaximizada };
}

function MenuMarca({ t, tema, alCambiarTema, alSalir }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="menu-marca">
      <button
        type="button"
        className={abierto ? "barra-boton barra-logo activo" : "barra-boton barra-logo"}
        onClick={() => setAbierto((valor) => !valor)}
        aria-expanded={abierto}
        aria-label={t("escritorio.menu-marca")}
      >
        M
      </button>
      {abierto ? (
        <>
          <button
            type="button"
            className="menu-fondo"
            aria-label={t("escritorio.cerrar-menu")}
            onClick={() => setAbierto(false)}
          />
          <div className="menu-desplegable">
            <Link to="/about-me" onClick={() => setAbierto(false)}>
              {t("escritorio.acerca-de")}
            </Link>
            <button
              type="button"
              onClick={() => {
                alCambiarTema?.();
                setAbierto(false);
              }}
            >
              {tema === "dark" ? t("escritorio.tema-claro") : t("escritorio.tema-oscuro")}
            </button>
            <hr />
            <button
              type="button"
              onClick={() => {
                setAbierto(false);
                alSalir();
              }}
            >
              {t("escena.volver")}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

function contenidoVentana(id, { carpeta, alCerrarTerminal }) {
  if (id === "proyectos") return <AppProyectos carpeta={carpeta} rutaCv={RUTA_CV} />;
  if (id === "sobre-mi") return <AppSobreMi rutaCv={RUTA_CV} />;
  if (id === "correo") return <AppCorreo />;
  if (id === "terminal") return <AppTerminal alCerrar={alCerrarTerminal} rutaCv={RUTA_CV} />;
  return <AppVistaPrevia nombre={datosVentanaProyecto(id).nombre} />;
}

function tituloVentana(id, t, proyectos) {
  if (esVentanaProyecto(id)) {
    const { nombre } = datosVentanaProyecto(id);
    return proyectos.find((p) => p.id === nombre)?.name ?? nombre;
  }
  return t(`escritorio.titulo-${id}`);
}

function Escritorio() {
  const [t, i18n] = useTranslation("global");
  const { pathname: ruta } = useLocation();
  const navegar = useNavigate();
  const escenaActiva = useEscenaActiva();
  const { tema, cambiarTema } = useTema();
  const hora = useHoraLima();
  const [carpeta, setCarpeta] = useState(() => carpetaDeRuta(ruta) ?? "todos");
  const [launchpad, setLaunchpad] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const { ventanas, abrir, cerrar, minimizar, alternarMaximizada } = useVentanas(carpeta);
  const idioma = i18n.resolvedLanguage || i18n.language;
  const proyectos = useMemo(() => getAllProjects(), []);
  const superior = ventanaSuperior(ventanas);
  const appActiva = superior ? appDeVentana(superior.id) : null;

  useEffect(() => {
    const carpetaRuta = carpetaDeRuta(ruta);
    if (carpetaRuta) setCarpeta(carpetaRuta);
    const id = ventanaDeRuta(ruta);
    if (id) abrir(id);
    setLaunchpad(false);
  }, [ruta, abrir]);

  const enfocar = useCallback(
    (id) => {
      if (superior?.id === id) return;
      abrir(id);
      const destino = rutaDeVentana(id, carpeta);
      if (destino && destino !== ruta) navegar(destino, { replace: true });
    },
    [superior, abrir, carpeta, ruta, navegar]
  );

  const abrirApp = (id) => {
    setLaunchpad(false);
    const destino = rutaDeVentana(id, carpeta);
    if (destino) navegar(destino);
    else abrir(id);
  };

  const salir = () => {
    if (!escenaActiva || prefiereMenosMovimiento()) {
      navegar("/");
      return;
    }
    setSaliendo(true);
  };

  const alTerminarAnimacion = (evento) => {
    if (saliendo && evento.target === evento.currentTarget) navegar("/");
  };

  const abierta = (id) => ventanas.some((ventana) => appDeVentana(ventana.id) === id);

  return (
    <div
      className={saliendo ? "escritorio saliendo" : "escritorio"}
      style={{ backgroundImage: `url(${tema === "dark" ? FondoNoche : FondoDia})` }}
      onAnimationEnd={alTerminarAnimacion}
    >
      <header className="barra-mac">
        <div className="barra-izquierda">
          <MenuMarca t={t} tema={tema} alCambiarTema={cambiarTema} alSalir={salir} />
          <strong className="barra-app">
            {appActiva ? t(`escritorio.app-${appActiva}`) : t("escritorio.app-escritorio")}
          </strong>
          <nav className="barra-menus" aria-label={t("escritorio.menus")}>
            <Link to="/projects">{t("navbar-page.projects")}</Link>
            <Link to="/about-me">{t("navbar-page.about-me")}</Link>
            <Link to="/contact">{t("navbar-page.contact")}</Link>
          </nav>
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
          <button
            type="button"
            className="barra-boton"
            onClick={cambiarTema}
            aria-label={tema === "dark" ? t("escritorio.tema-claro") : t("escritorio.tema-oscuro")}
          >
            {tema === "dark" ? <IconoSol tamano={15} /> : <IconoLuna tamano={15} />}
          </button>
          <span className="barra-sistema" aria-hidden="true">
            <IconoWifi tamano={15} />
            <IconoBateria tamano={17} />
          </span>
          <time className="barra-fecha">
            {fechaLima(idioma)} {hora}
          </time>
          <button type="button" className="barra-volver" onClick={salir}>
            <IconoRincon tamano={14} />
            <span>{escenaActiva ? t("escena.volver") : t("escritorio.inicio")}</span>
          </button>
        </div>
      </header>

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

      {ventanas.map((ventana) => (
        <Ventana
          key={ventana.id}
          id={ventana.id}
          titulo={tituloVentana(ventana.id, t, proyectos)}
          clase={`ventana-${appDeVentana(ventana.id)}${esVentanaProyecto(ventana.id) ? " ventana-vista" : ""}`}
          activa={superior?.id === ventana.id}
          z={ventana.z}
          minimizada={ventana.minimizada}
          maximizada={ventana.maximizada}
          inicial={ventana.inicial}
          alEnfocar={enfocar}
          alCerrar={cerrar}
          alMinimizar={minimizar}
          alMaximizar={alternarMaximizada}
        >
          {contenidoVentana(ventana.id, {
            carpeta,
            alCerrarTerminal: () => cerrar("terminal"),
          })}
        </Ventana>
      ))}

      <nav className="dock" aria-label={t("escritorio.dock")}>
        <ul>
          {APLICACIONES.map(({ id, Icono, color }) => (
            <li key={id}>
              <button
                type="button"
                className={abierta(id) ? "dock-app abierta" : "dock-app"}
                style={{ "--color-app": color }}
                onClick={() => abrirApp(id)}
                aria-label={t(`escritorio.app-${id}`)}
              >
                <Icono tamano={26} />
                <span className="dock-etiqueta">{t(`escritorio.app-${id}`)}</span>
              </button>
            </li>
          ))}
          <li>
            <a
              className="dock-app"
              href={RUTA_CV}
              target="_blank"
              rel="noopener noreferrer"
              style={{ "--color-app": "#c9503e" }}
              aria-label={t("escritorio.icono-cv")}
            >
              <IconoPdf tamano={26} />
              <span className="dock-etiqueta">{t("escritorio.icono-cv")}</span>
            </a>
          </li>
          <li className="dock-separador" aria-hidden="true" />
          {REDES.map(({ nombre, href, icono, color }) => (
            <li key={nombre}>
              <a
                className="dock-app dock-red"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                style={{ "--color-app": color }}
                aria-label={nombre}
              >
                <img src={icono} alt="" />
                <span className="dock-etiqueta">{nombre}</span>
              </a>
            </li>
          ))}
          <li className="dock-separador" aria-hidden="true" />
          <li>
            <button
              type="button"
              className="dock-app dock-launchpad"
              onClick={() => setLaunchpad((valor) => !valor)}
              aria-label={t("escritorio.mostrar-aplicaciones")}
              aria-expanded={launchpad}
            >
              <IconoCuadricula tamano={24} />
              <span className="dock-etiqueta">{t("escritorio.mostrar-aplicaciones")}</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className="dock-app dock-rincon"
              onClick={salir}
              aria-label={t("escena.volver")}
            >
              <IconoRincon tamano={24} />
              <span className="dock-etiqueta">{t("escena.volver")}</span>
            </button>
          </li>
        </ul>
      </nav>

      {launchpad ? (
        <div className="launchpad">
          <button
            type="button"
            className="launchpad-fondo"
            aria-label={t("escritorio.cerrar-menu")}
            onClick={() => setLaunchpad(false)}
          />
          <ul>
            {APLICACIONES.map(({ id, Icono, color }) => (
              <li key={id}>
                <button type="button" onClick={() => abrirApp(id)} style={{ "--color-app": color }}>
                  <span className="launchpad-icono">
                    <Icono tamano={38} />
                  </span>
                  {t(`escritorio.app-${id}`)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default Escritorio;
