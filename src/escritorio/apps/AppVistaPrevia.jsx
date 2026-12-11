import { useTranslation } from "react-i18next";
import { getProjecById } from "../../data/projects";
import { IconoCandado, IconoCodigo, IconoEnlace, IconoMovil } from "../Iconos";

function dominioDe(proyecto) {
  const direccion = proyecto.link || proyecto.github_link || proyecto.app_store || "";
  return direccion.replace(/^https?:\/\//, "").replace(/\/$/, "") || proyecto.id;
}

function AppVistaPrevia({ nombre }) {
  const [t] = useTranslation("global");
  const proyecto = getProjecById(nombre);

  if (!proyecto) {
    return <p className="vista-vacia">{t("project-type-page.no-results")}</p>;
  }

  const enlaces = [
    { href: proyecto.link, texto: t("escritorio.sitio-web"), Icono: IconoEnlace },
    { href: proyecto.github_link, texto: "GitHub", Icono: IconoCodigo },
    { href: proyecto.app_store, texto: "App Store", Icono: IconoMovil },
  ].filter((enlace) => enlace.href);

  return (
    <div className="vista-previa">
      <div className="vista-direccion">
        <IconoCandado tamano={12} />
        <span>{dominioDe(proyecto)}</span>
      </div>
      <article className="vista-cuerpo">
        <img className="vista-imagen" src={proyecto.img_details} alt={proyecto.name} />
        <div className="vista-info">
          <p className="vista-tipo">{t(`escritorio.carpeta-${proyecto.type}`)}</p>
          <h2>{proyecto.name}</h2>
          <p>{proyecto.description}</p>
          <ul className="lista-chips">
            {proyecto.technologies.map((tecnologia) => (
              <li key={tecnologia}>{tecnologia}</li>
            ))}
          </ul>
          <div className="vista-enlaces">
            {enlaces.map(({ href, texto, Icono }, indice) => (
              <a
                key={texto}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={indice === 0 ? "boton-mac boton-principal" : "boton-mac"}
              >
                <Icono tamano={15} />
                {texto}
              </a>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}

export default AppVistaPrevia;
