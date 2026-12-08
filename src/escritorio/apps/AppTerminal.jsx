import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useTema } from "../../components/TemaContexto";
import { horaLima } from "../../utils/horaLima";

const PROMPT = "mila@rincon:~$";

const RUTAS = {
  proyectos: "/projects",
  projects: "/projects",
  "sobre-mi": "/about-me",
  about: "/about-me",
  contacto: "/contact",
  contact: "/contact",
  rincon: "/",
  salir: "/",
  exit: "/",
};

function AppTerminal({ alCerrar, rutaCv }) {
  const [t, i18n] = useTranslation("global");
  const navegar = useNavigate();
  const { cambiarTema } = useTema();
  const [lineas, setLineas] = useState(() => [{ tipo: "salida", texto: t("terminal.bienvenida") }]);
  const [entrada, setEntrada] = useState("");
  const [historial, setHistorial] = useState([]);
  const [posicion, setPosicion] = useState(-1);
  const campo = useRef(null);
  const final = useRef(null);

  useEffect(() => {
    campo.current?.focus();
  }, []);

  useEffect(() => {
    if (lineas.length > 0) final.current?.scrollIntoView({ block: "end" });
  }, [lineas.length]);

  const cambiarIdioma = (argumentos) => {
    const codigo = argumentos[0]?.toLowerCase();
    if (codigo !== "es" && codigo !== "en") return [t("terminal.idioma-uso")];
    i18n.changeLanguage(codigo);
    return [`ok: ${codigo}`];
  };

  const abrirCv = () => {
    window.open(rutaCv, "_blank", "noopener,noreferrer");
    return [t("terminal.abriendo", { destino: "cv.pdf" })];
  };

  const alternarTema = () => {
    cambiarTema?.();
    return [t("terminal.tema")];
  };

  const ayuda = () => t("terminal.ayuda").split("\n");
  const fecha = () => [`Lima ${horaLima()}`];

  const comandos = {
    clear: () => null,
    limpiar: () => null,
    help: ayuda,
    ayuda,
    whoami: () => [t("terminal.whoami")],
    ls: () => ["proyectos/  sobre-mi.md  correo/  cv.pdf"],
    fecha,
    date: fecha,
    cv: abrirCv,
    tema: alternarTema,
    theme: alternarTema,
    idioma: cambiarIdioma,
    lang: cambiarIdioma,
  };

  const abrirRuta = (nombre) => {
    navegar(RUTAS[nombre]);
    if (RUTAS[nombre] === "/") alCerrar();
    return [t("terminal.abriendo", { destino: nombre })];
  };

  const ejecutar = (texto) => {
    const [comando = "", ...argumentos] = texto.trim().split(/\s+/);
    const nombre = comando.toLowerCase();
    if (!nombre) return [];
    if (Object.hasOwn(comandos, nombre)) return comandos[nombre](argumentos);
    if (Object.hasOwn(RUTAS, nombre)) return abrirRuta(nombre);
    return [t("terminal.desconocido", { comando: nombre })];
  };

  const alEnviar = (evento) => {
    evento.preventDefault();
    const texto = entrada;
    const salida = ejecutar(texto);
    setEntrada("");
    setPosicion(-1);
    if (texto.trim()) setHistorial((previo) => [texto, ...previo].slice(0, 30));
    if (salida === null) {
      setLineas([]);
      return;
    }
    setLineas((previas) => [
      ...previas,
      { tipo: "entrada", texto },
      ...salida.map((linea) => ({ tipo: "salida", texto: linea })),
    ]);
  };

  const alTeclear = (evento) => {
    if (evento.key === "ArrowUp" && historial.length > 0) {
      evento.preventDefault();
      const siguiente = Math.min(posicion + 1, historial.length - 1);
      setPosicion(siguiente);
      setEntrada(historial[siguiente]);
    }
    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      const siguiente = Math.max(posicion - 1, -1);
      setPosicion(siguiente);
      setEntrada(siguiente === -1 ? "" : historial[siguiente]);
    }
  };

  return (
    <div className="app-terminal">
      <div className="terminal-lineas" aria-live="polite">
        {lineas.map((linea, indice) => (
          <p key={`${indice}-${linea.texto}`} className={`terminal-${linea.tipo}`}>
            {linea.tipo === "entrada" ? <span className="terminal-prompt">{PROMPT}</span> : null}
            {linea.texto}
          </p>
        ))}
        <div ref={final} />
      </div>
      <form className="terminal-formulario" onSubmit={alEnviar}>
        <label className="terminal-prompt" htmlFor="terminal-entrada">
          {PROMPT}
        </label>
        <input
          id="terminal-entrada"
          ref={campo}
          value={entrada}
          onChange={(evento) => setEntrada(evento.target.value)}
          onKeyDown={alTeclear}
          autoComplete="off"
          spellCheck="false"
          aria-label={t("terminal.entrada")}
        />
      </form>
    </div>
  );
}

export default AppTerminal;
