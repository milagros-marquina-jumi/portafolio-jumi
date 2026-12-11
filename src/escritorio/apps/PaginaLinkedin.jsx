import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Avatar from "/assets/img/bienvenida-mila.webp";
import { getHabilidades } from "../../data/habilidades";
import { getAllProjects } from "../../data/projects";
import { getTrayectoria } from "../../data/trayectoria";
import { duracionEnPartes, formatearMes } from "../../utils/fechas";
import { IconoUbicacion } from "../Iconos";
import { useAbrirProyecto } from "./useAbrirProyecto";

function textoDuracion(t, inicio, fin) {
  const { anios, meses } = duracionEnPartes(inicio, fin);
  return [
    anios ? t("trayectoria.anios", { count: anios }) : null,
    meses ? t("trayectoria.meses", { count: meses }) : null,
  ]
    .filter(Boolean)
    .join(" ");
}

function lineaDeEmpresa(t, puesto) {
  const { clientes } = puesto;
  return [
    puesto.empresa,
    puesto.porProyectos ? t("trayectoria.por-proyectos") : null,
    clientes.length
      ? t("trayectoria.clientes", { count: clientes.length, lista: clientes.join(", ") })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function Puesto({ puesto }) {
  const [t, i18n] = useTranslation("global");
  const idioma = i18n.resolvedLanguage || i18n.language;
  const marca = (puesto.empresa ?? puesto.clientes[0]).charAt(0);

  return (
    <li className="li-elemento">
      <span className="li-logo" aria-hidden="true">
        {marca}
      </span>
      <div className="li-elemento-texto">
        <h4>{t(`trayectoria.puesto.${puesto.id}.cargo`)}</h4>
        <p className="li-empresa">{lineaDeEmpresa(t, puesto)}</p>
        <p className="li-fechas">
          {formatearMes(puesto.inicio, idioma)} – {formatearMes(puesto.fin, idioma)} ·{" "}
          {textoDuracion(t, puesto.inicio, puesto.fin)}
        </p>
        <p className="li-resumen">{t(`trayectoria.puesto.${puesto.id}.resumen`)}</p>
        <p className="li-tecnologias">
          {t("trayectoria.aptitudes", { lista: puesto.tecnologias.join(" · ") })}
        </p>
      </div>
    </li>
  );
}

function Estudio({ estudio }) {
  const [t] = useTranslation("global");

  return (
    <li className="li-elemento">
      <span className="li-logo" aria-hidden="true">
        {estudio.institucion.charAt(0)}
      </span>
      <div className="li-elemento-texto">
        <h4>{estudio.institucion}</h4>
        <p className="li-empresa">{t(`trayectoria.estudio.${estudio.id}.grado`)}</p>
        <p className="li-fechas">
          {estudio.inicio} – {estudio.fin}
        </p>
        {estudio.conNota ? (
          <p className="li-resumen">{t(`trayectoria.estudio.${estudio.id}.nota`)}</p>
        ) : null}
      </div>
    </li>
  );
}

function PaginaLinkedin() {
  const [t] = useTranslation("global");
  const abrirProyecto = useAbrirProyecto();
  const { experiencia, educacion, certificaciones, idiomas } = getTrayectoria();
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
        <div className="li-columna">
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
            <h3>{t("trayectoria.experiencia")}</h3>
            <ul className="li-lista">
              {experiencia.map((puesto) => (
                <Puesto key={puesto.id} puesto={puesto} />
              ))}
            </ul>
          </section>
          <section className="li-tarjeta">
            <h3>{t("trayectoria.educacion")}</h3>
            <ul className="li-lista">
              {educacion.map((estudio) => (
                <Estudio key={estudio.id} estudio={estudio} />
              ))}
            </ul>
          </section>
        </div>
        <div className="li-columna">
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
          <section className="li-tarjeta">
            <h3>{t("trayectoria.certificaciones")}</h3>
            <ul className="li-pares">
              {certificaciones.map(({ id, emisor }) => (
                <li key={id}>
                  <strong>{t(`trayectoria.certificado.${id}`)}</strong>
                  <span>{emisor}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="li-tarjeta">
            <h3>{t("trayectoria.idiomas")}</h3>
            <ul className="li-pares">
              {idiomas.map((id) => (
                <li key={id}>
                  <strong>{t(`trayectoria.idioma.${id}.nombre`)}</strong>
                  <span>{t(`trayectoria.idioma.${id}.nivel`)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export default PaginaLinkedin;
