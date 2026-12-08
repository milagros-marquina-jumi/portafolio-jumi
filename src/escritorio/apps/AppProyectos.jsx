import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useParams } from "react-router-dom";
import { getAllProjects, getProjecById } from "../../data/projects";
import {
  IconoAtras,
  IconoBuscar,
  IconoCarpeta,
  IconoCodigo,
  IconoEnlace,
  IconoMovil,
} from "../Iconos";

const CARPETAS = [
  { id: "todos", ruta: "/projects", Icono: IconoCarpeta },
  { id: "web", ruta: "/projects/web", Icono: IconoCodigo },
  { id: "movil", ruta: "/projects/movil", Icono: IconoMovil },
];

function DetalleProyecto({ proyecto, t }) {
  const enlaces = [
    { href: proyecto.github_link, texto: "GitHub", Icono: IconoCodigo },
    { href: proyecto.link, texto: t("escritorio.sitio-web"), Icono: IconoEnlace },
    { href: proyecto.app_store, texto: "App Store", Icono: IconoMovil },
  ].filter((enlace) => enlace.href);

  return (
    <article className="detalle-proyecto">
      <Link to={`/projects/${proyecto.type}`} className="detalle-volver">
        <IconoAtras tamano={16} />
        {t("escritorio.volver-carpeta")}
      </Link>
      <img src={proyecto.img_details} alt={proyecto.name} className="detalle-imagen" />
      <div className="detalle-info">
        <p className="detalle-tipo">{t(`escritorio.carpeta-${proyecto.type}`)}</p>
        <h2>{proyecto.name}</h2>
        <p>{proyecto.description}</p>
        <ul className="lista-chips">
          {proyecto.technologies.map((tecnologia) => (
            <li key={tecnologia}>{tecnologia}</li>
          ))}
        </ul>
        <div className="detalle-enlaces">
          {enlaces.map(({ href, texto, Icono }) => (
            <a key={texto} href={href} target="_blank" rel="noopener noreferrer">
              <Icono tamano={16} />
              {texto}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}

function AppProyectos() {
  const [t] = useTranslation("global");
  const { projectType: tipo, projectName: nombre } = useParams();
  const [busqueda, setBusqueda] = useState("");
  const proyectos = getAllProjects();
  const proyecto = nombre ? getProjecById(nombre) : null;
  const carpeta = tipo ?? "todos";

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return proyectos.filter((p) => {
      if (carpeta !== "todos" && p.type !== carpeta) return false;
      if (!texto) return true;
      return (
        p.name.toLowerCase().includes(texto) ||
        p.technologies.some((tecnologia) => tecnologia.toLowerCase().includes(texto))
      );
    });
  }, [proyectos, carpeta, busqueda]);

  const cuenta = (id) =>
    id === "todos" ? proyectos.length : proyectos.filter((p) => p.type === id).length;

  const ruta = ["~", "proyectos", tipo, nombre].filter(Boolean).join("/");

  return (
    <div className="app-proyectos">
      <aside className="explorador-lateral">
        <p className="explorador-titulo">{t("escritorio.carpetas")}</p>
        {CARPETAS.map(({ id, ruta: destino, Icono }) => (
          <NavLink
            key={id}
            to={destino}
            end
            className={carpeta === id && !proyecto ? "carpeta active" : "carpeta"}
          >
            <Icono tamano={18} />
            <span>{t(`escritorio.carpeta-${id}`)}</span>
            <small>{cuenta(id)}</small>
          </NavLink>
        ))}
      </aside>
      <div className="explorador-principal">
        <div className="explorador-barra">
          <code className="explorador-ruta">{ruta}</code>
          {proyecto ? null : (
            <label className="explorador-buscar">
              <IconoBuscar tamano={16} />
              <input
                type="search"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder={t("project-type-page.search")}
              />
            </label>
          )}
        </div>
        {proyecto ? (
          <DetalleProyecto proyecto={proyecto} t={t} />
        ) : (
          <ul className="rejilla-proyectos">
            {visibles.map((p) => (
              <li key={p.id}>
                <Link to={`/projects/${p.type}/${p.id}`} className="tarjeta-proyecto">
                  <img src={p.img} alt="" loading="lazy" />
                  <strong>{p.name}</strong>
                  <span>{p.technologies.slice(0, 3).join(" · ")}</span>
                </Link>
              </li>
            ))}
            {visibles.length === 0 ? (
              <li className="sin-resultados">{t("project-type-page.no-results")}</li>
            ) : null}
          </ul>
        )}
      </div>
    </div>
  );
}

export default AppProyectos;
