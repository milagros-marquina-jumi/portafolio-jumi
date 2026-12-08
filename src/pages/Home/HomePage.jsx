import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import DevJumi from "/assets/img/milagrosmarquina.webp";
import DevRocket from "/assets/img/rocket.webp";
import "./home.css";
import { useTranslation } from "react-i18next";
import LimiteDeError from "../../components/LimiteDeError";
import { useEscenaActiva } from "../../escena/EscenaContexto";
import { puedeMostrar3D } from "../../utils/soporte3D";

const Cohete3D = lazy(() => import("./Cohete3D"));

function Home() {
  const [t] = useTranslation("global");
  const escenaActiva = useEscenaActiva();
  const [mostrar3D] = useState(() => !escenaActiva && puedeMostrar3D());
  const coheteImagen = <img src={DevRocket} alt="Rocket" />;

  if (escenaActiva) return null;

  return (
    <main className="hero section-page">
      <div className="info-hero">
        <div className="description">
          <h1 className="uppercase">
            {" "}
            {t("home-page.title")} <br /> <strong> MILAGROS JULISA MARQUINA MORA </strong>{" "}
          </h1>
          <p> {t("home-page.description")} </p>
          <br className="noSelect" />
          <br />
          <div className="container-bot">
            <Link to="/about-me" className="noSelect">
              <button type="button" className="btn-primary noSelect cursor-pointer">
                {t("home-page.btn-see-more")}
              </button>
            </Link>
            <div className="social-media">
              <a
                className="icon-social icon-linkedin noSelect"
                href="https://www.linkedin.com/in/milagros-marquina-jumi/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
              >
                <span className="sr-only">LinkedIn</span>
              </a>
              <a
                className="icon-social icon-github noSelect"
                href="https://github.com/milagros-marquina-jumi"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <span className="sr-only">GitHub</span>
              </a>
              <a
                className="icon-social icon-whatsapp noSelect"
                href="https://api.whatsapp.com/send?phone=51950135713&text=Hola%20Milagros!%20(◕‿◕)"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
              >
                <span className="sr-only">WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
      <figure className="img-hero noSelect">
        {mostrar3D ? (
          <LimiteDeError nombre="Cohete3D" alternativa={coheteImagen}>
            <Suspense fallback={coheteImagen}>
              <Cohete3D />
            </Suspense>
          </LimiteDeError>
        ) : (
          coheteImagen
        )}
      </figure>
      <div></div>
      <figure className="dev-jumi-photo noSelect">
        <span className="foto-taza">
          <img src={DevJumi} alt="Milagros Marquina" />
          <span className="humo" aria-hidden="true">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </span>
        </span>
      </figure>
    </main>
  );
}

export default Home;
