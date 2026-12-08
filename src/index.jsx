import { StrictMode } from "react";
import ReactDOM from "react-dom/client"; // Asegúrate de importar desde 'react-dom/client'
import "./index.css";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import GlobalStyle from "./assets/styles/globalStyles"; // Ruta correcta
import App from "./components/App";
import globalEn from "./translations/en/global.json";
import globalEs from "./translations/es/global.json";

// Configuración de i18next para la internacionalización
i18next.init({
  interpolation: { escapeValue: false },
  lng: "es",
  resources: {
    es: { global: globalEs },
    en: { global: globalEn },
  },
});

// Usamos createRoot en lugar de render para React 18
const root = ReactDOM.createRoot(document.getElementById("root"));

// Renderizado de la aplicación con i18next y GlobalStyles
root.render(
  <StrictMode>
    <I18nextProvider i18n={i18next}>
      <GlobalStyle />
      <App />
    </I18nextProvider>
  </StrictMode>
);
