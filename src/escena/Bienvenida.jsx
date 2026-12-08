import { useTranslation } from "react-i18next";
import Retrato from "/assets/img/bienvenida-mila.webp";
import Logo from "/assets/img/logo.png";
import { useHoraLima } from "../utils/horaLima";

function Bienvenida({ progreso, saliendo, alEntrar }) {
  const [t] = useTranslation("global");
  const hora = useHoraLima();
  const listo = progreso >= 1;
  const porcentaje = Math.round(progreso * 100);

  return (
    <div className={saliendo ? "bienvenida saliendo" : "bienvenida"}>
      <header className="bienvenida-arriba">
        <span className="bienvenida-marca">
          <img src={Logo} alt="" />
          {t("escena.portafolio")}
        </span>
        <span>Lima {hora}</span>
      </header>
      <main className="bienvenida-centro">
        <img src={Retrato} alt="" className="bienvenida-retrato" />
        <div className="bienvenida-texto">
          <h1>{t("bienvenida.titulo")}</h1>
          <p>{listo ? t("bienvenida.lista") : t("bienvenida.preparando")}</p>
          <button type="button" className="bienvenida-entrar" onClick={alEntrar} disabled={!listo}>
            {t("bienvenida.entrar")}
          </button>
        </div>
      </main>
      <footer className="bienvenida-abajo">
        <span>
          <strong>Milagros Marquina</strong>
          <small>{t("escena.rol")}</small>
        </span>
        <span className="bienvenida-porcentaje" aria-live="polite">
          {porcentaje} %
        </span>
      </footer>
    </div>
  );
}

export default Bienvenida;
