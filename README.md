# Milagros Marquina, portafolio

Portafolio personal de Milagros Marquina, Software Architect y Full-Stack
Engineer: un sitio estático en React que muestra proyectos, experiencia y un
formulario de contacto, en español e inglés, publicado en GitHub Pages. Sin
backend ni base de datos.

En vivo: [milagros-marquina-jumi.github.io/portafolio-jumi](https://milagros-marquina-jumi.github.io/portafolio-jumi).
Contacto: [LinkedIn](https://www.linkedin.com/in/milagros-marquina-jumi/) y
[GitHub](https://github.com/milagros-marquina-jumi).

## Stack

| Tecnología | Versión | Propósito |
|---|---|---|
| Node.js | 24 (`.nvmrc`) | Runtime de build |
| React | ^19.3.0 | UI |
| Vite | ^8.3.0 | Servidor de desarrollo y build |
| React Router | ^7.18.4 | Rutas del sitio |
| styled-components | ^6.5.3 | Tema claro y oscuro, junto a CSS por página |
| i18next + react-i18next | ^26.4.2 / ^17.0.13 | Español e inglés sin recargar |
| GSAP | ^3.15.0 | Animación de entrada |
| three + @react-three/fiber | 0.187.0 / 9.8.2 | Cohete 3D del hero (modelo de Blender), carga diferida solo en escritorio |
| emailjs-com | ^3.2.0 | Envío del formulario de contacto |
| SweetAlert2 | ^11.4.4 | Avisos del formulario |
| TypeScript | ~5.7.2 | `tsc -b` antes de compilar |
| Biome | 2.5.14 | Reglas y formato |
| Vitest | ^4.1.11 | Pruebas |

## Arquitectura

Una SPA de Vite servida bajo la ruta base `/portafolio-jumi/`, que tiene que
coincidir con el nombre del repositorio o todos los assets dan 404. Los
proyectos viven en `src/data/projects.js` y los textos en
`src/translations/{es,en}/`. El formulario de contacto envía directamente desde
el navegador a EmailJS, con reCAPTCHA v2. Detalle en
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```mermaid
flowchart LR
  Push[push a master] --> Pages[GitHub Pages]
  Visita[Navegador] --> Pages
  Visita -->|formulario + reCAPTCHA| EmailJS[EmailJS]
```

## Requisitos previos

| Herramienta | Versión | Notas |
|---|---|---|
| Node.js | 24 | `engines` exige `>=24 <25` |
| pnpm | 10.34.5 | Fijado en `packageManager`; `corepack enable` |

## Configuración inicial

1. Clonar e instalar sin scripts de instalación:

   ```bash
   git clone git@github.com:milagros-marquina-jumi/portafolio-jumi.git
   cd portafolio-jumi
   pnpm install --frozen-lockfile --ignore-scripts
   ```

   **`--ignore-scripts` no es opcional.** Un `preinstall` o un `postinstall` de
   una dependencia comprometida se ejecutaría al instalar, con acceso a la red y
   sin que nadie lo lea; ese fue el vector del incidente del 2026-09-01 que
   obligó a reiniciar este repositorio. `CI=true` **no** lo reemplaza.

2. Activar el hook local, una vez por clon:

   ```bash
   git config core.hooksPath .githooks
   git config --local user.name  "Tu Nombre"
   git config --local user.email "tu@correo"
   git config --local --add security.allowedEmail "tu@correo"
   ```

   Ese mismo correo tiene que estar en `.github/autores-permitidos.txt`, que es
   lo que valida el CI.

## Levantar en desarrollo

```bash
pnpm dev
```

El sitio queda en `http://localhost:5173/portafolio-jumi/`: la ruta base viene de
`base` en `vite.config.ts`.

## Scripts

| Script | Qué hace |
|---|---|
| `dev` | Servidor de desarrollo de Vite |
| `build` | `tsc -b` y compilación de producción en `dist/` |
| `preview` | Sirve `dist/` en local |
| `typecheck` | `tsc -b` |
| `lint` | `biome check .`, solo revisa |
| `lint:fix` / `fix` / `format` | Biome escribiendo |
| `test` / `test:watch` | Vitest |

**No hay `deploy`.** Publicar es automático al llegar a `master` (ver
[docs/DEPLOY.md](docs/DEPLOY.md)).

## Estructura

```
src/
├── components/     App (tema, idioma y rutas), Layout, Navbar, IntroAnimada
├── pages/          Home, AboutMe, Projects (tipo y detalle), Contact, NotFound
├── data/           projects.js
├── translations/   es/ y en/
├── assets/styles/  tema de styled-components
└── __tests__/      pruebas de las traducciones
public/
├── assets/         imágenes y svg
├── docs/           CV en PDF
└── 404.html        redirección de rutas para GitHub Pages
```

## Convenciones

- pnpm como único gestor, siempre con `--ignore-scripts`.
- Todas las animaciones respetan `prefers-reduced-motion`.
- Las claves públicas de EmailJS y reCAPTCHA van en el código a propósito; la *secret key* de reCAPTCHA nunca (ver [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- Conventional Commits.

## Ramas, CI/CD y seguridad

```
feature/mila  ->  develop  ->  master  ->  se publica solo
```

`master` está protegida por un ruleset: commits firmados, revisión obligatoria
sobre los archivos de control, y los dos checks de abajo en verde. Los pull
requests hacia `master` solo se aceptan desde `develop`, y eso lo impone
`check-origen.sh`, porque los rulesets de GitHub no saben restringir la rama de
origen.

| Workflow | Cuándo | Qué exige |
|---|---|---|
| `build.yml`, check `Compilar y revisar el codigo` | PR a `master` o `develop` | Instalar, `build`, `lint` y `test` |
| `security-integrity.yml`, check `Escanear configuraciones y assets` | PR a `master` o `develop`, push a `master` | Malware, archivos prohibidos, identidades, bits de ejecución y higiene de dependencias |
| `deploy.yml` | Push a `master`, o a mano | Lint, build y publicación en Pages |

Los controles de `mimotech-security` están **vendorizados** en `.github/`, porque
el repositorio vive en una cuenta personal y no puede invocar la Action privada
de la organización. El hook `pre-commit` repite las mismas comprobaciones antes
de cada commit; se salta con `--no-verify`, y por eso las mismas verificaciones
corren en CI. Detalle en [docs/DEPLOY.md](docs/DEPLOY.md).

## Documentación

| Documento | Contenido |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Rutas, idiomas, tema, datos de proyectos y formulario de contacto |
| [docs/DEPLOY.md](docs/DEPLOY.md) | GitHub Pages, ruta base, workflows y controles vendorizados |
