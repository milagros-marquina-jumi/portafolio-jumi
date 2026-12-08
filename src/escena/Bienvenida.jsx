import { useTranslation } from "react-i18next";
import Cohete from "/assets/img/cohete-carga.webp";
import Logo from "/assets/img/logo.png";
import Saludando from "/assets/img/mila-saludando.webp";
import { IconoSilencio, IconoVolumen } from "../escritorio/Iconos";
import { useHoraLima } from "../utils/horaLima";
import { useMusica } from "./MusicaContexto";

const PASOS = 5;
const ESTRELLAS = Array.from({ length: 22 }, (_, indice) => ({
  id: indice,
  estilo: {
    "--x": `${(indice * 37 + 11) % 100}%`,
    "--y": `${(indice * 61 + 7) % 100}%`,
    "--t": `${2 + (indice % 3) * 1.5}px`,
    "--retraso": `${(indice % 7) * 0.45}s`,
  },
}));

function Bienvenida({ progreso, saliendo, alEntrar }) {
  const [t] = useTranslation("global");
  const hora = useHoraLima();
  const { activa, alternar } = useMusica();
  const listo = progreso >= 1;
  const porcentaje = Math.round(progreso * 100);
  const paso = Math.min(PASOS, Math.floor(progreso * PASOS) + 1);
  const clases = ["bienvenida", listo ? "lista" : "", saliendo ? "saliendo" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={clases}>
      <div className="bienvenida-cielo" aria-hidden="true">
        {ESTRELLAS.map(({ id, estilo }) => (
          <span key={id} style={estilo} />
        ))}
      </div>
      <header className="bienvenida-arriba">
        <span className="bienvenida-marca">
          <img src={Logo} alt="" />
          {t("escena.portafolio")}
        </span>
        <span>Lima {hora}</span>
      </header>
      <main className="bienvenida-centro">
        <img src={Saludando} alt="" className="bienvenida-retrato" />
        <div className="bienvenida-texto">
          <h1>{t("bienvenida.titulo")}</h1>
          <p key={listo ? "lista" : paso} className="bienvenida-estado" aria-live="polite">
            {listo ? t("bienvenida.lista") : t(`bienvenida.paso-${paso}`)}
          </p>
          <div
            className="bienvenida-pista"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentaje}
            aria-label={t("bienvenida.cargando")}
          >
            <span className="bienvenida-estela" style={{ width: `${porcentaje}%` }} />
            <img
              src={Cohete}
              alt=""
              className="bienvenida-cohete"
              style={{ left: `${porcentaje}%` }}
            />
          </div>
          <div className="bienvenida-acciones">
            <button
              type="button"
              className="bienvenida-entrar"
              onClick={alEntrar}
              disabled={!listo}
            >
              {t("bienvenida.entrar")}
            </button>
            {alternar ? (
              <button
                type="button"
                className={activa ? "bienvenida-sonido activo" : "bienvenida-sonido"}
                onClick={alternar}
                aria-pressed={activa}
              >
                {activa ? <IconoVolumen tamano={16} /> : <IconoSilencio tamano={16} />}
                <span>{activa ? t("bienvenida.con-musica") : t("bienvenida.sin-musica")}</span>
              </button>
            ) : null}
          </div>
        </div>
      </main>
      <footer className="bienvenida-abajo">
        <span>
          <strong>Milagros Marquina</strong>
          <small>{t("escena.rol")}</small>
        </span>
        <span className="bienvenida-porcentaje">{porcentaje} %</span>
      </footer>
    </div>
  );
}

export default Bienvenida;
