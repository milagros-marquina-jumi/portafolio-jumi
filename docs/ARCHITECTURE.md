# Arquitectura

Cómo está hecho el portafolio: rutas, idiomas, tema, de dónde salen los
proyectos y cómo funciona el formulario de contacto sin backend.

## Forma general

Una SPA de React construida con Vite. No hay servidor propio ni base de datos:
`pnpm build` produce `dist/` y GitHub Pages lo sirve tal cual bajo
`/portafolio-jumi/`.

```mermaid
flowchart TD
  index[src/index.jsx<br/>i18next, idioma inicial es] --> App[components/App.jsx]
  App --> Tema[ThemeProvider claro u oscuro]
  App --> Intro[IntroAnimada, GSAP]
  App --> Router[BrowserRouter basename = BASE_URL]
  Router --> Layout[Layout + Navbar]
  Layout --> Paginas[pages/*]
  Paginas --> Datos[data/projects.js]
  Paginas --> Textos[translations/es y en]
```

## Rutas

| Ruta | Página |
|---|---|
| `/` | `HomePage` |
| `/about-me` | `AboutMePage` |
| `/projects` | `ProjectsPage` |
| `/projects/:projectType` | `ProjectTypePage`, proyectos de un tipo |
| `/projects/:projectType/:projectName` | `ProjectDetailsPage` |
| `/contact` | `ContactPage` |
| cualquier otra | `NotFoundPage` |

`BrowserRouter` usa `import.meta.env.BASE_URL` como `basename`, que Vite toma de
`base` en `vite.config.ts`. GitHub Pages no sabe de rutas de una SPA: una URL
profunda como `/portafolio-jumi/contact` no existe como fichero y devolvería un
404. Por eso `public/404.html` reescribe la ruta a `/portafolio-jumi/?/contact` y
`index.html` la restaura antes de que arranque el router.

## Idiomas y tema

- i18next se inicializa en `src/index.jsx` con español como idioma inicial; el
  selector ES/EN de `App.jsx` cambia el idioma sin recargar.
- Los textos viven en `src/translations/es/global.json` y
  `src/translations/en/global.json`. `src/__tests__/translations.test.js` exige
  que los dos tengan exactamente las mismas claves.
- El tema claro u oscuro es estado de `App.jsx` y llega a los componentes por el
  `ThemeProvider` de styled-components (`src/assets/styles/theme`).
- El punto de corte principal es 1024 px, donde la navegación pasa a menú
  hamburguesa.
- Todas las animaciones, la de entrada con GSAP y el humo en CSS, respetan
  `prefers-reduced-motion`.

## Proyectos

Cada proyecto es una entrada de `src/data/projects.js` con `id`, `name`,
`description`, `technologies`, `type`, imágenes (`img`, `img_details`) y
enlaces (`link`, `app_store`, `github_link`). Las rutas de imagen se construyen
con `import.meta.env.BASE_URL` para que funcionen bajo la ruta base. Añadir un
proyecto es añadir una entrada y sus imágenes en `public/assets/img/projects/`.

## Formulario de contacto

`ContactPage` valida en vivo, exige resolver un reCAPTCHA v2 (cargado en modo
explícito desde `index.html`) y envía con `emailjs.sendForm` directamente desde
el navegador. Los avisos de éxito o error salen con SweetAlert2.

La *site key* de reCAPTCHA y los identificadores de EmailJS están en el código
**a propósito**: son públicos por diseño y viajan al navegador de cualquier
forma. Ponerlos en un `.env` no los ocultaría, porque Vite mete las variables
`VITE_*` en el bundle igual.

La *secret key* de reCAPTCHA **no está aquí** y no debe estarlo: vive solo en el
panel de EmailJS.
