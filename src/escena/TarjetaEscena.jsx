import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { IconoSilencio, IconoVolumen } from "../escritorio/Iconos";
import { useHoraLima } from "../utils/horaLima";
import { useMusica } from "./MusicaContexto";

function TarjetaEscena() {
  const [t] = useTranslation("global");
  const hora = useHoraLima();
  const { activa, alternar } = useMusica();

  return (
    <aside className="tarjeta-escena" aria-label={t("escena.menu")}>
      <header className="tarjeta-escena-titulo">
        <span className="tarjeta-semaforo" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span>{t("escena.portafolio")}</span>
        {alternar ? (
          <button
            type="button"
            className={activa ? "tarjeta-sonido activo" : "tarjeta-sonido"}
            onClick={alternar}
            aria-pressed={activa}
            aria-label={activa ? t("escena.musica-apagar") : t("escena.musica-encender")}
            title={activa ? t("escena.musica-apagar") : t("escena.musica-encender")}
          >
            {activa ? <IconoVolumen tamano={17} /> : <IconoSilencio tamano={17} />}
          </button>
        ) : null}
      </header>
      <div className="tarjeta-escena-cuerpo">
        <h1>Milagros Marquina</h1>
        <p className="tarjeta-escena-rol">{t("escena.rol")}</p>
        <p className="tarjeta-escena-texto">{t("escena.texto")}</p>
        <nav className="tarjeta-escena-botones">
          <NavLink to="/projects" className="pastilla-escena pastilla-principal">
            {t("navbar-page.projects")}
          </NavLink>
          <NavLink to="/about-me" className="pastilla-escena">
            {t("navbar-page.about-me")}
          </NavLink>
          <NavLink to="/contact" className="pastilla-escena">
            {t("navbar-page.contact")}
          </NavLink>
        </nav>
      </div>
      <footer className="tarjeta-escena-pie">
        <span>Lima {hora}</span>
        <span>{activa ? t("escena.estado-musica") : t("escena.estado")}</span>
      </footer>
    </aside>
  );
}

export default TarjetaEscena;
