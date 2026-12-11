import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Avatar from "/assets/img/bienvenida-mila.webp";
import { repositoriosDestacados, USUARIO } from "../../data/contacto";
import { cargarGithub, colorDeLenguaje } from "../../data/github";
import { getAllProjects } from "../../data/projects";
import { tiempoRelativo } from "../../utils/fechas";
import logger from "../../utils/logger";
import { IconoCodigo, IconoEstrella, IconoPersona, IconoUbicacion } from "../Iconos";
import { useAbrirProyecto } from "./useAbrirProyecto";

const ESQUELETOS = ["primero", "segundo"];

function useGithub() {
  const [estado, setEstado] = useState({ fase: "cargando", datos: null });

  useEffect(() => {
    const control = new AbortController();
    cargarGithub({ signal: control.signal })
      .then((datos) => setEstado({ fase: "listo", datos }))
      .catch((error) => {
        if (control.signal.aborted) return;
        logger.warn("No se pudo consultar la API pública de GitHub", error);
        setEstado({ fase: "error", datos: null });
      });
    return () => control.abort();
  }, []);

  return estado;
}

function Lenguaje({ nombre }) {
  if (!nombre) return null;
  const color = colorDeLenguaje(nombre);
  return (
    <span className="gh-repo-dato">
      <span
        className="gh-punto"
        style={color ? { backgroundColor: color } : undefined}
        aria-hidden="true"
      />
      {nombre}
    </span>
  );
}

function RepoEnVivo({ repo }) {
  const [t, i18n] = useTranslation("global");
  const idioma = i18n.resolvedLanguage || i18n.language;

  return (
    <a className="gh-repo" href={repo.url} target="_blank" rel="noopener noreferrer">
      <span className="gh-repo-cabecera">
        <span className="gh-repo-nombre">
          <IconoCodigo tamano={14} />
          {repo.nombre}
        </span>
        <span className="gh-etiqueta">{t("escritorio.github-publico")}</span>
      </span>
      <span className="gh-repo-descripcion">{repo.descripcion}</span>
      <span className="gh-repo-pie">
        <Lenguaje nombre={repo.lenguaje} />
        {repo.estrellas > 0 ? (
          <span className="gh-repo-dato">
            <IconoEstrella tamano={13} />
            <span aria-hidden="true">{repo.estrellas}</span>
            <span className="sr-only">
              {t("escritorio.github-estrellas", { count: repo.estrellas })}
            </span>
          </span>
        ) : null}
        <span className="gh-repo-dato">
          {t("escritorio.github-actualizado", { cuando: tiempoRelativo(repo.actualizado, idioma) })}
        </span>
      </span>
    </a>
  );
}

function ReposEnVivo({ estado }) {
  const [t] = useTranslation("global");

  if (estado.fase === "cargando") {
    return (
      <>
        <p className="sr-only" role="status">
          {t("escritorio.github-cargando")}
        </p>
        <ul aria-hidden="true">
          {ESQUELETOS.map((clave) => (
            <li key={clave}>
              <span className="gh-repo gh-repo-esqueleto" />
            </li>
          ))}
        </ul>
      </>
    );
  }

  if (estado.fase === "error") {
    return <p className="gh-aviso">{t("escritorio.github-sin-conexion")}</p>;
  }

  if (estado.datos.repos.length === 0) {
    return <p className="gh-aviso">{t("escritorio.github-sin-repos")}</p>;
  }

  return (
    <ul>
      {estado.datos.repos.map((repo) => (
        <li key={repo.url}>
          <RepoEnVivo repo={repo} />
        </li>
      ))}
    </ul>
  );
}

function PaginaGithub() {
  const [t] = useTranslation("global");
  const abrirProyecto = useAbrirProyecto();
  const estado = useGithub();
  const { datos } = estado;
  const destacados = useMemo(() => repositoriosDestacados(getAllProjects()), []);
  const proyectos = useMemo(() => {
    const enVivo = new Set((datos?.repos ?? []).map(({ url }) => url.toLowerCase()));
    return destacados.filter(({ url }) => !enVivo.has(url.toLowerCase()));
  }, [datos, destacados]);

  return (
    <div className="gh-perfil">
      <aside className="gh-lateral">
        <img className="gh-avatar" src={Avatar} alt={t("escritorio.alt-avatar")} />
        <h2>Milagros Marquina</h2>
        <p className="gh-usuario">{USUARIO}</p>
        <p className="gh-bio">{t("escena.rol")}</p>
        {datos ? (
          <p className="gh-red">
            <IconoPersona tamano={14} />
            <span>
              <strong>{datos.seguidores}</strong>{" "}
              {t("escritorio.github-seguidores", { count: datos.seguidores })}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong>{datos.siguiendo}</strong> {t("escritorio.github-siguiendo")}
            </span>
          </p>
        ) : null}
        <p className="gh-lugar">
          <IconoUbicacion tamano={14} />
          Lima, Perú
        </p>
      </aside>
      <div className="gh-principal">
        <section className="gh-repos" aria-busy={estado.fase === "cargando"}>
          <h3 className="gh-titulo">
            {t("escritorio.github-repos")}
            {datos ? <span className="gh-contador">{datos.totalRepos}</span> : null}
            {estado.fase === "listo" ? (
              <span className="gh-en-vivo">{t("escritorio.github-en-vivo")}</span>
            ) : null}
          </h3>
          <ReposEnVivo estado={estado} />
        </section>
        {proyectos.length ? (
          <section className="gh-repos">
            <h3 className="gh-titulo">{t("escritorio.github-proyectos")}</h3>
            <ul>
              {proyectos.map(({ url, proyecto, lenguaje }) => (
                <li key={url}>
                  <button type="button" className="gh-repo" onClick={() => abrirProyecto(proyecto)}>
                    <span className="gh-repo-nombre">
                      <IconoCodigo tamano={14} />
                      {proyecto.name}
                    </span>
                    <span className="gh-repo-descripcion">{proyecto.description}</span>
                    <span className="gh-repo-pie">
                      <Lenguaje nombre={lenguaje} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

export default PaginaGithub;
