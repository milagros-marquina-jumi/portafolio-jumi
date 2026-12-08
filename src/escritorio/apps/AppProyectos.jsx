import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { getAllProjects } from "../../data/projects";
import {
  IconoAdelante,
  IconoAtras,
  IconoBuscar,
  IconoCarpeta,
  IconoCodigo,
  IconoCuadricula,
  IconoEditor,
  IconoMovil,
  IconoPdf,
} from "../Iconos";

const CARPETAS = [
  { id: "todos", ruta: "/projects", Icono: IconoCarpeta },
  { id: "web", ruta: "/projects/web", Icono: IconoCodigo },
  { id: "movil", ruta: "/projects/movil", Icono: IconoMovil },
];
const COLORES_ETIQUETA = ["#ff5f57", "#febc2e", "#28c840", "#3d8bd9", "#a46ad6"];

function etiquetasFrecuentes(proyectos) {
  const conteo = new Map();
  for (const proyecto of proyectos) {
    for (const tecnologia of proyecto.technologies) {
      conteo.set(tecnologia, (conteo.get(tecnologia) ?? 0) + 1);
    }
  }
  return [...conteo.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, COLORES_ETIQUETA.length)
    .map(([nombre]) => nombre);
}

function AppProyectos({ carpeta, rutaCv }) {
  const [t] = useTranslation("global");
  const navegar = useNavigate();
  const [busqueda, setBusqueda] = useState("");
  const [vista, setVista] = useState("iconos");
  const proyectos = useMemo(() => getAllProjects(), []);
  const etiquetas = useMemo(() => etiquetasFrecuentes(proyectos), [proyectos]);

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

  return (
    <div className="finder">
      <aside className="finder-lateral">
        <p className="finder-seccion">{t("escritorio.favoritos")}</p>
        {CARPETAS.map(({ id, ruta, Icono }) => (
          <Link
            key={id}
            to={ruta}
            className={carpeta === id ? "finder-item activo" : "finder-item"}
          >
            <Icono tamano={16} />
            <span>{t(`escritorio.carpeta-${id}`)}</span>
          </Link>
        ))}
        <p className="finder-seccion">{t("escritorio.documentos")}</p>
        <a className="finder-item" href={rutaCv} target="_blank" rel="noopener noreferrer">
          <IconoPdf tamano={16} />
          <span>cv.pdf</span>
        </a>
        <p className="finder-seccion">{t("escritorio.etiquetas")}</p>
        {etiquetas.map((etiqueta, indice) => (
          <button
            key={etiqueta}
            type="button"
            className="finder-item finder-etiqueta"
            style={{ "--color-etiqueta": COLORES_ETIQUETA[indice] }}
            onClick={() => setBusqueda(etiqueta)}
          >
            <span className="finder-punto" />
            <span>{etiqueta}</span>
          </button>
        ))}
      </aside>
      <div className="finder-principal">
        <div className="finder-herramientas">
          <div className="finder-grupo">
            <button type="button" onClick={() => navegar(-1)} aria-label={t("escritorio.atras")}>
              <IconoAtras tamano={18} />
            </button>
            <button type="button" onClick={() => navegar(1)} aria-label={t("escritorio.adelante")}>
              <IconoAdelante tamano={18} />
            </button>
          </div>
          <strong className="finder-titulo">{t(`escritorio.carpeta-${carpeta}`)}</strong>
          <fieldset className="finder-grupo finder-vistas">
            <legend className="sr-only">{t("escritorio.vista")}</legend>
            <button
              type="button"
              className={vista === "iconos" ? "activo" : undefined}
              aria-pressed={vista === "iconos"}
              onClick={() => setVista("iconos")}
              aria-label={t("escritorio.vista-iconos")}
            >
              <IconoCuadricula tamano={16} />
            </button>
            <button
              type="button"
              className={vista === "lista" ? "activo" : undefined}
              aria-pressed={vista === "lista"}
              onClick={() => setVista("lista")}
              aria-label={t("escritorio.vista-lista")}
            >
              <IconoEditor tamano={16} />
            </button>
          </fieldset>
          <label className="finder-buscar">
            <IconoBuscar tamano={14} />
            <input
              type="search"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder={t("project-type-page.search")}
            />
          </label>
        </div>
        {vista === "iconos" ? (
          <ul className="finder-iconos">
            {visibles.map((p) => (
              <li key={p.id}>
                <Link to={`/projects/${p.type}/${p.id}`} className="finder-archivo">
                  <img src={p.img} alt="" loading="lazy" />
                  <strong>{p.name}</strong>
                  <span>{p.technologies.slice(0, 2).join(" · ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="finder-lista">
            <li className="finder-lista-cabecera" aria-hidden="true">
              <span>{t("escritorio.columna-nombre")}</span>
              <span>{t("escritorio.columna-tipo")}</span>
              <span>{t("escritorio.columna-tecnologias")}</span>
            </li>
            {visibles.map((p) => (
              <li key={p.id}>
                <Link to={`/projects/${p.type}/${p.id}`} className="finder-fila">
                  <span className="finder-fila-nombre">
                    <img src={p.img} alt="" loading="lazy" />
                    {p.name}
                  </span>
                  <span>{t(`escritorio.carpeta-${p.type}`)}</span>
                  <span>{p.technologies.join(", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {visibles.length === 0 ? (
          <p className="finder-vacio">{t("project-type-page.no-results")}</p>
        ) : null}
        <footer className="finder-estado">
          {t("escritorio.elementos", { n: visibles.length })}
        </footer>
      </div>
    </div>
  );
}

export default AppProyectos;
