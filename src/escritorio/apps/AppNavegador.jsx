import { useTranslation } from "react-i18next";
import { direccionVisible, PERFIL_GITHUB, PERFIL_LINKEDIN } from "../../data/contacto";
import { IconoCandado, IconoEnlace } from "../Iconos";
import PaginaGithub from "./PaginaGithub";
import PaginaLinkedin from "./PaginaLinkedin";

const SITIOS = {
  github: { url: PERFIL_GITHUB, accion: "escritorio.navegador-abrir-github" },
  linkedin: { url: PERFIL_LINKEDIN, accion: "escritorio.navegador-abrir-linkedin" },
};

function AppNavegador({ sitio }) {
  const [t] = useTranslation("global");
  const { url, accion } = SITIOS[sitio];

  return (
    <div className={`navegador navegador-${sitio}`}>
      <div className="navegador-barra">
        <div className="vista-direccion navegador-direccion">
          <IconoCandado tamano={12} />
          <span>{direccionVisible(url)}</span>
        </div>
        <a
          className="boton-mac boton-principal"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <IconoEnlace tamano={14} />
          {t(accion)}
        </a>
      </div>
      <div className="navegador-pagina">
        {sitio === "github" ? <PaginaGithub /> : <PaginaLinkedin />}
      </div>
      <p className="navegador-nota">{t("escritorio.navegador-nota")}</p>
    </div>
  );
}

export default AppNavegador;
