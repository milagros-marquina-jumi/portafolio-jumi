import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Saludando from "/assets/img/jumi-saludando.webp";
import { getHabilidades } from "../../data/habilidades";

const RUTA_CV = `${import.meta.env.BASE_URL}docs/Milagros_Julisa_Marquina_Mora_CV.pdf`;

function AppSobreMi() {
  const [t] = useTranslation("global");

  return (
    <article className="app-sobre-mi">
      <div className="markdown">
        <p className="markdown-marca"># Milagros Marquina</p>
        <h1>{t("about-me-page.title")}</h1>
        <p>{t("about-me-page.description")}</p>
        <p className="markdown-marca">## {t("about-me-page.my-skills")}</p>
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
        <div className="markdown-acciones">
          <Link to="/projects" className="boton-escritorio boton-principal">
            {t("about-me-page.see-projects")}
          </Link>
          <a href={RUTA_CV} className="boton-escritorio" target="_blank" rel="noopener noreferrer">
            {t("about-me-page.download-cv")}
          </a>
        </div>
      </div>
      <figure className="sobre-mi-ilustracion">
        <img src={Saludando} alt="Milagros Marquina" />
      </figure>
    </article>
  );
}

export default AppSobreMi;
