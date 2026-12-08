import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Saludando from "/assets/img/mila-saludando.webp";
import { getHabilidades } from "../../data/habilidades";
import { IconoDescargar, IconoUbicacion } from "../Iconos";

function AppSobreMi({ rutaCv }) {
  const [t] = useTranslation("global");

  return (
    <article className="perfil">
      <aside className="perfil-lateral">
        <figure className="perfil-figura">
          <img src={Saludando} alt={t("escritorio.alt-saludando")} />
        </figure>
        <h1>Milagros Marquina</h1>
        <p className="perfil-rol">{t("escena.rol")}</p>
        <p className="perfil-lugar">
          <IconoUbicacion tamano={14} />
          Lima, Perú
        </p>
      </aside>
      <div className="perfil-contenido">
        <section className="perfil-bloque">
          <h2>{t("about-me-page.title")}</h2>
          <p>{t("about-me-page.description")}</p>
        </section>
        <section className="perfil-bloque">
          <h2>{t("about-me-page.my-skills")}</h2>
          <div className="grupos-habilidades">
            {getHabilidades().map(({ grupo, items }) => (
              <section key={grupo}>
                <h3>{t(`escritorio.habilidades-${grupo}`)}</h3>
                <ul className="lista-chips">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
        <div className="perfil-acciones">
          <Link to="/projects" className="boton-mac boton-principal">
            {t("about-me-page.see-projects")}
          </Link>
          <a href={rutaCv} className="boton-mac" target="_blank" rel="noopener noreferrer">
            <IconoDescargar tamano={15} />
            {t("about-me-page.download-cv")}
          </a>
        </div>
      </div>
    </article>
  );
}

export default AppSobreMi;
