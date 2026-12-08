import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import Logo from "/assets/img/logo.png";

const FORMATO_HORA = new Intl.DateTimeFormat("es-PE", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "America/Lima",
});
const INTERVALO_HORA = 30000;

function horaLima() {
  return FORMATO_HORA.format(new Date());
}

function TarjetaEscena() {
  const [t] = useTranslation("global");
  const [hora, setHora] = useState(horaLima);

  useEffect(() => {
    const reloj = setInterval(() => setHora(horaLima()), INTERVALO_HORA);
    return () => clearInterval(reloj);
  }, []);

  return (
    <aside className="tarjeta-escena" aria-label={t("escena.menu")}>
      <div className="tarjeta-escena-marca">
        <img src={Logo} alt="" />
        <span>{t("escena.portafolio")}</span>
      </div>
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
      <footer className="tarjeta-escena-pie">
        <span>Lima {hora}</span>
        <span>{t("escena.estado")}</span>
      </footer>
    </aside>
  );
}

export default TarjetaEscena;
