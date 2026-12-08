import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import styled, { ThemeProvider } from "styled-components";
import { darkTheme, GlobalTheme, lightTheme } from "../assets/styles/theme";
import Escritorio from "../escritorio/Escritorio";
import { IconoLuna, IconoSol } from "../escritorio/Iconos";
import HomePage from "../pages/Home/HomePage";
import NotFoundPage from "../pages/NotFound/NotFoundPage";
import logger from "../utils/logger";
import { puedeMostrar3D } from "../utils/soporte3D";
import IntroAnimada from "./IntroAnimada";
import Layout from "./Layout";

const StyledApp = styled.div``;
const CLAVE_TEMA = "portafolio-tema";
const RUTAS_ESCRITORIO = [
  "/desktop",
  "/about-me",
  "/contact",
  "/projects",
  "/projects/:projectType",
  "/projects/:projectType/:projectName",
];

function leerTemaGuardado() {
  try {
    return window.localStorage.getItem(CLAVE_TEMA);
  } catch {
    return null;
  }
}

function temaInicial() {
  const guardado = leerTemaGuardado();
  if (guardado === "dark" || guardado === "light") return guardado;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function guardarTema(tema) {
  try {
    window.localStorage.setItem(CLAVE_TEMA, tema);
  } catch (error) {
    logger.warn("No se pudo guardar el tema", error);
  }
}

function App() {
  const [theme, setTheme] = useState(temaInicial);
  const [modo3D] = useState(puedeMostrar3D);
  const [t, i18n] = useTranslation("global");

  useEffect(() => {
    document.documentElement.dataset.tema = theme;
    guardarTema(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((actual) => (actual === "dark" ? "light" : "dark"));
  }, []);
  const idioma = i18n.resolvedLanguage || i18n.language;

  return (
    <ThemeProvider theme={theme === "dark" ? darkTheme : lightTheme}>
      <GlobalTheme />
      <StyledApp>
        {modo3D ? null : <IntroAnimada />}
        <div className="mode-language">
          <button
            type="button"
            className="btn-tema noSelect cursor-pointer"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t("escritorio.tema-claro") : t("escritorio.tema-oscuro")}
          >
            {theme === "dark" ? <IconoSol tamano={20} /> : <IconoLuna tamano={20} />}
          </button>
          <div
            className="selector-idioma noSelect"
            role="group"
            aria-label={t("escritorio.idioma")}
          >
            {["es", "en"].map((codigo) => (
              <button
                key={codigo}
                type="button"
                className={`btn-idioma cursor-pointer ${idioma === codigo ? "activo" : ""}`}
                onClick={() => i18n.changeLanguage(codigo)}
                aria-pressed={idioma === codigo}
              >
                {codigo.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Layout tema={theme} alCambiarTema={toggleTheme}>
            <Routes>
              <Route path="*" element={<NotFoundPage />} />
              <Route path="/" element={<HomePage />} />
              <Route element={<Escritorio />}>
                {RUTAS_ESCRITORIO.map((ruta) => (
                  <Route key={ruta} path={ruta} element={null} />
                ))}
              </Route>
            </Routes>
          </Layout>
        </BrowserRouter>
      </StyledApp>
    </ThemeProvider>
  );
}

export default App;
