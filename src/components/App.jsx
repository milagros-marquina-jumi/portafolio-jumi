import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import styled, { ThemeProvider } from "styled-components";
import lightMode from "/assets/img/light-mode.png";
import { darkTheme, GlobalTheme, lightTheme } from "../assets/styles/theme";
import AppCorreo from "../escritorio/apps/AppCorreo";
import AppProyectos from "../escritorio/apps/AppProyectos";
import AppSobreMi from "../escritorio/apps/AppSobreMi";
import Escritorio from "../escritorio/Escritorio";
import HomePage from "../pages/Home/HomePage";
import NotFoundPage from "../pages/NotFound/NotFoundPage";
import { puedeMostrar3D } from "../utils/soporte3D";
import IntroAnimada from "./IntroAnimada";
import Layout from "./Layout";

const StyledApp = styled.div``;

function App() {
  const [theme, setTheme] = useState("dark");
  const [modo3D] = useState(puedeMostrar3D);
  const [, i18n] = useTranslation("global");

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
            onClick={() => toggleTheme()}
            aria-label={theme === "dark" ? "Modo claro" : "Modo oscuro"}
          >
            <img src={lightMode} alt="" />
          </button>
          <div className="selector-idioma noSelect" role="group" aria-label="Idioma">
            <button
              type="button"
              className={`btn-idioma cursor-pointer ${idioma === "es" ? "activo" : ""}`}
              onClick={() => i18n.changeLanguage("es")}
              aria-pressed={idioma === "es"}
            >
              ES
            </button>
            <button
              type="button"
              className={`btn-idioma cursor-pointer ${idioma === "en" ? "activo" : ""}`}
              onClick={() => i18n.changeLanguage("en")}
              aria-pressed={idioma === "en"}
            >
              EN
            </button>
          </div>
        </div>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Layout tema={theme} alCambiarTema={toggleTheme}>
            <Routes>
              <Route path="*" element={<NotFoundPage />} />
              <Route path="/" element={<HomePage />} />
              <Route element={<Escritorio />}>
                <Route path="/about-me" element={<AppSobreMi />} />
                <Route path="/contact" element={<AppCorreo />} />
                <Route path="/projects" element={<AppProyectos />} />
                <Route path="/projects/:projectType" element={<AppProyectos />} />
                <Route path="/projects/:projectType/:projectName" element={<AppProyectos />} />
              </Route>
            </Routes>
          </Layout>
        </BrowserRouter>
      </StyledApp>
    </ThemeProvider>
  );
}

export default App;
