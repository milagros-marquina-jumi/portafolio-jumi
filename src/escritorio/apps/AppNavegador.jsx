import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Avatar from "/assets/img/bienvenida-mila.webp";
import {
  direccionVisible,
  PERFIL_GITHUB,
  PERFIL_LINKEDIN,
  repositoriosDestacados,
} from "../../data/contacto";
import { getHabilidades } from "../../data/habilidades";
import { getAllProjects } from "../../data/projects";
import { IconoCandado, IconoCodigo, IconoEnlace, IconoUbicacion } from "../Iconos";

const SITIOS = {
  github: { url: PERFIL_GITHUB, accion: "escritorio.navegador-abrir-github" },
  linkedin: { url: PERFIL_LINKEDIN, accion: "escritorio.navegador-abrir-linkedin" },
};

function useAbrirProyecto() {
  const navegar = useNavigate();
  return (proyecto) => navegar(`/projects/${proyecto.type}/${proyecto.id}`);
}

function PaginaGithub({ t }) {
  const abrirProyecto = useAbrirProyecto();
  const repositorios = useMemo(() => repositoriosDestacados(getAllProjects()), []);

  return (
    <div className="gh-perfil">
      <aside className="gh-lateral">
        <img className="gh-avatar" src={Avatar} alt={t("escritorio.alt-avatar")} />
        <h2>Milagros Marquina</h2>
        <p className="gh-usuario">milagros-marquina-jumi</p>
        <p className="gh-bio">{t("escena.rol")}</p>
        <p className="gh-lugar">
          <IconoUbicacion tamano={14} />
          Lima, Perú
        </p>
      </aside>
      <section className="gh-repos">
        <h3>{t("escritorio.navegador-repos")}</h3>
        <ul>
          {repositorios.map(({ nombre, proyecto, lenguaje }) => (
            <li key={nombre}>
              <button type="button" className="gh-repo" onClick={() => abrirProyecto(proyecto)}>
                <span className="gh-repo-nombre">
                  <IconoCodigo tamano={14} />
                  {nombre}
                </span>
                <span className="gh-repo-descripcion">{proyecto.description}</span>
                {lenguaje ? (
                  <span className="gh-repo-lenguaje">
                    <span className="gh-punto" aria-hidden="true" />
                    {lenguaje}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function PaginaLinkedin({ t }) {
  const abrirProyecto = useAbrirProyecto();
  const destacados = useMemo(() => getAllProjects().slice(0, 3), []);
  const aptitudes = useMemo(() => getHabilidades().flatMap(({ items }) => items.slice(0, 3)), []);

  return (
    <div className="li-perfil">
      <div className="li-cabecera">
        <div className="li-portada" aria-hidden="true" />
        <img className="li-avatar" src={Avatar} alt={t("escritorio.alt-avatar")} />
        <div className="li-datos">
          <h2>Milagros Marquina</h2>
          <p className="li-titular">{t("escena.rol")}</p>
          <p className="li-lugar">
            <IconoUbicacion tamano={13} />
            Lima, Perú
          </p>
        </div>
      </div>
      <div className="li-columnas">
        <section className="li-tarjeta">
          <h3>{t("escritorio.navegador-acerca")}</h3>
          <p className="li-acerca">{t("about-me-page.description")}</p>
          <h3>{t("escritorio.navegador-aptitudes")}</h3>
          <ul className="lista-chips">
            {aptitudes.map((aptitud) => (
              <li key={aptitud}>{aptitud}</li>
            ))}
          </ul>
        </section>
        <section className="li-tarjeta">
          <h3>{t("escritorio.navegador-destacado")}</h3>
          <ul className="li-destacados">
            {destacados.map((proyecto) => (
              <li key={proyecto.id}>
                <button type="button" onClick={() => abrirProyecto(proyecto)}>
                  <img src={proyecto.img} alt="" loading="lazy" />
                  <span>
                    <strong>{proyecto.name}</strong>
                    <small>{proyecto.technologies.slice(0, 3).join(" · ")}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function AppNavegador({ sitio }) {
  const [t] = useTranslation("global");
  const { url, accion } = SITIOS[sitio];

  return (
    <div className={`navegador navegador-${sitio}`}>
      <div className="navegador-barra">
        <div className="vista-direccion navegador-direccion">
          <IconoCandado tamano={12} />
          <span>{direccionVisible(url)}</span>
        </div>
        <a
          className="boton-mac boton-principal"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconoEnlace tamano={14} />
          {t(accion)}
        </a>
      </div>
      <div className="navegador-pagina">
        {sitio === "github" ? <PaginaGithub t={t} /> : <PaginaLinkedin t={t} />}
      </div>
      <p className="navegador-nota">{t("escritorio.navegador-nota")}</p>
    </div>
  );
}

export default AppNavegador;
